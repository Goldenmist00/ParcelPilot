"""
ParcelPilot AI Document Tool — Ingestion Pipeline

Parses PDF policies & agreements, splits text into semantic chunks, generates Gemini embeddings
(models/text-embedding-004), and stores per-chunk authority metadata into persistent ChromaDB.
"""

import sys
import os
import site
import glob

# Ensure user site packages & backend path are in sys.path
user_site = site.getusersitepackages()
if user_site not in sys.path:
    sys.path.insert(0, user_site)

backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from pypdf import PdfReader
try:
    from langchain_text_splitters import RecursiveCharacterTextSplitter
except ImportError:
    class RecursiveCharacterTextSplitter:  # type: ignore
        def __init__(self, chunk_size=800, chunk_overlap=120, separators=None):
            self.chunk_size = chunk_size
            self.chunk_overlap = chunk_overlap
        def split_text(self, text: str) -> list:
            chunks = []
            start = 0
            while start < len(text):
                end = min(start + self.chunk_size, len(text))
                chunks.append(text[start:end])
                start += self.chunk_size - self.chunk_overlap
                if start >= len(text):
                    break
            return chunks

from tools.document_tool.source_registry import SOURCE_REGISTRY, SourceMeta

def get_chroma_client():
    try:
        import chromadb
    except ImportError:
        return None
    chroma_host = os.getenv("CHROMA_SERVER_HOST") or os.getenv("CHROMA_HOST")
    if chroma_host:
        port = int(os.getenv("CHROMA_SERVER_PORT", "8000"))
        ssl = os.getenv("CHROMA_SERVER_SSL", "false").lower() == "true"
        return chromadb.HttpClient(host=chroma_host, port=port, ssl=ssl)

    base_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../.."))
    chroma_path = os.getenv("CHROMA_DB_PATH", "data/chroma")
    if not os.path.isabs(chroma_path):
        chroma_dir = os.path.join(base_dir, chroma_path)
    else:
        chroma_dir = chroma_path
    os.makedirs(chroma_dir, exist_ok=True)
    return chromadb.PersistentClient(path=chroma_dir)

def get_embedding_function():
    api_key = os.getenv("GOOGLE_API_KEY")
    if api_key:
        try:
            from langchain_google_genai import GoogleGenerativeAIEmbeddings
            embeddings_model = GoogleGenerativeAIEmbeddings(
                model="models/gemini-embedding-001",
                google_api_key=api_key
            )
            # Custom wrapper class for Chroma embedding interface
            class GeminiChromaEmbedder(embedding_functions.EmbeddingFunction):
                def __call__(self, input_texts: list[str]) -> list[list[float]]:
                    return embeddings_model.embed_documents(input_texts)
            return GeminiChromaEmbedder()
        except Exception as e:
            print(f"Note: Gemini embedding wrapper fallback: {e}")
    # Default fallback embedding function
    return embedding_functions.DefaultEmbeddingFunction()

# PDF filename matching dict -> doc_id
PDF_DOC_MAP = {
    "01_Support_Policy_v3_CURRENT.pdf": "DOC-POLICY-V3",
    "02_Support_Policy_v2_DEPRECATED.pdf": "DOC-POLICY-V2",
    "03_Cancellation_and_Service_Credit_SOP_v4.pdf": "DOC-SOP-CREDIT-V4",
    "04_Product_Operations_Guide_and_Known_Issues.pdf": "DOC-PRODUCT-GUIDE",
    "05_Northstar_Logistics_Enterprise_Agreement.pdf": "DOC-AGREEMENT-NORTHSTAR",
    "06_LumenWorks_Service_Agreement.pdf": "DOC-AGREEMENT-LUMENWORKS"
}

from tools.data_tool.db import get_db
from tools.document_tool.models import DocumentChunk

def get_raw_embeddings_model():
    api_key = os.getenv("GOOGLE_API_KEY")
    if not api_key:
        return None
    try:
        from langchain_google_genai import GoogleGenerativeAIEmbeddings
        return GoogleGenerativeAIEmbeddings(
            model="models/gemini-embedding-001",
            google_api_key=api_key
        )
    except Exception as e:
        print(f"Note: Error initializing Gemini embeddings: {e}")
        return None

def run_ingestion():
    base_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../.."))
    pdf_dir = os.path.join(base_dir, "data", "documents")

    embed_model = get_raw_embeddings_model()
    if not embed_model:
        print("Warning: Google API key not found for embeddings.")
        return

    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=800,
        chunk_overlap=120,
        separators=["\n\n", "\n", ". ", "; ", " ", ""]
    )

    pdf_files = glob.glob(os.path.join(pdf_dir, "*.pdf"))
    if not pdf_files:
        print(f"Warning: No PDF files found in {pdf_dir}")
        return

    chunks_to_insert = []

    for pdf_path in pdf_files:
        filename = os.path.basename(pdf_path)
        doc_id = None
        for key, val in PDF_DOC_MAP.items():
            if key in filename or filename in key:
                doc_id = val
                break

        if not doc_id:
            continue

        meta: SourceMeta = SOURCE_REGISTRY.get(doc_id)
        if not meta:
            continue

        reader = PdfReader(pdf_path)
        full_text = "\n".join([page.extract_text() or "" for page in reader.pages])

        chunks = text_splitter.split_text(full_text)
        print(f"Embedding {len(chunks)} chunks for '{filename}' -> {meta.title}...")

        # Batch embed all chunks for this PDF
        vectors = embed_model.embed_documents(chunks)

        for idx, (chunk_text, vector) in enumerate(zip(chunks, vectors)):
            chunk_id = f"{doc_id}-CHK-{idx+1:03d}"
            chunks_to_insert.append({
                "id": chunk_id,
                "doc_id": meta.doc_id,
                "title": meta.title,
                "source_type": meta.source_type.value,
                "status": meta.status.value,
                "version": meta.version,
                "customer_scope": meta.customer_scope or "universal",
                "authority_rank": meta.authority_rank,
                "deprecated": meta.status.value == "deprecated",
                "text": chunk_text,
                "embedding": vector
            })

    # Save into Supabase pgvector table
    with get_db() as db:
        for item in chunks_to_insert:
            chunk_obj = DocumentChunk(
                id=item["id"],
                doc_id=item["doc_id"],
                title=item["title"],
                source_type=item["source_type"],
                status=item["status"],
                version=item["version"],
                customer_scope=item["customer_scope"],
                authority_rank=item["authority_rank"],
                deprecated=item["deprecated"],
                text=item["text"],
                embedding=item["embedding"]
            )
            db.merge(chunk_obj)
        db.commit()

    print(f"Supabase pgvector Ingestion complete! Total chunks in Supabase document_chunks: {len(chunks_to_insert)}")

if __name__ == "__main__":
    run_ingestion()
