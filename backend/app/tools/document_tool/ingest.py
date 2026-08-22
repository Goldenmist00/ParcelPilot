"""
ParcelPilot AI Document Tool — Ingestion Pipeline

Parses PDF, Markdown, and TXT documents from data/documents/, splits into paragraph-aware chunks,
embeds text, and attaches per-chunk metadata to persistent ChromaDB collection.
"""

import sys
import os
import site
import glob
import chromadb

# Ensure user site packages & backend path are in sys.path
user_site = site.getusersitepackages()
if user_site not in sys.path:
    sys.path.insert(0, user_site)

backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from langchain_text_splitters import RecursiveCharacterTextSplitter
from tools.document_tool.source_registry import source_registry, SourceMeta, SourceType, SourceStatus

# Exact filename stem mapping to doc_ids in source_registry.json
EXACT_FILE_MAP = {
    # Markdown & TXT filenames
    "northstar_enterprise_agreement": "DOC-AGREEMENT-NORTHSTAR",
    "lumenworks_service_agreement": "DOC-AGREEMENT-LUMENWORKS",
    "cancellation_service_credit_sop_v4": "DOC-SOP-CREDIT-V4",
    "cancellation_service_credit_sop_v3": "DOC-SOP-CREDIT-V3",
    "cancellation_service_credit_sop": "DOC-SOP-CREDIT-V4",
    "support_policy_v3": "DOC-POLICY-V3",
    "support_policy_v2": "DOC-POLICY-V2",
    "product_operations_guide": "DOC-PRODUCT-GUIDE",
    
    # PDF filenames
    "01_support_policy_v3_current": "DOC-POLICY-V3",
    "02_support_policy_v2_deprecated": "DOC-POLICY-V2",
    "03_cancellation_and_service_credit_sop_v4": "DOC-SOP-CREDIT-V4",
    "04_product_operations_guide_and_known_issues": "DOC-PRODUCT-GUIDE",
    "05_northstar_logistics_enterprise_agreement": "DOC-AGREEMENT-NORTHSTAR",
    "06_lumenworks_service_agreement": "DOC-AGREEMENT-LUMENWORKS"
}

def get_chroma_client():
    base_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../.."))
    db_path = os.path.join(base_dir, "data", "chroma_db")
    os.makedirs(db_path, exist_ok=True)
    return chromadb.PersistentClient(path=db_path)

def get_embeddings_function():
    api_key = os.environ.get("OPENAI_API_KEY")
    if api_key:
        try:
            from langchain_openai import OpenAIEmbeddings
            embeddings = OpenAIEmbeddings(model="text-embedding-3-small")
            
            # Wrap LangChain embeddings for Chroma API interface
            class ChromaOpenAIEmbeddingFunction:
                def __init__(self, lc_embeddings):
                    self.lc_embeddings = lc_embeddings
                def __call__(self, input: List[str]) -> List[List[float]]:
                    return self.lc_embeddings.embed_documents(input)
            
            return ChromaOpenAIEmbeddingFunction(embeddings)
        except Exception as e:
            print(f"Warning: Failed to initialize OpenAIEmbeddings ({e}). Falling back to default Chroma embeddings.")
    
    # Fallback default sentence transformer embedding function
    from chromadb.utils import embedding_functions
    return embedding_functions.DefaultEmbeddingFunction()

def extract_text_from_file(file_path: str) -> str:
    """Extracts raw text content from PDF, MD, or TXT files."""
    ext = os.path.splitext(file_path)[1].lower()
    
    if ext == ".pdf":
        try:
            import pypdf
            reader = pypdf.PdfReader(file_path)
            pages_text = []
            for i, page in enumerate(reader.pages):
                txt = page.extract_text()
                if txt:
                    pages_text.append(txt)
            return "\n\n".join(pages_text)
        except Exception as e:
            print(f"Error reading PDF {file_path}: {e}")
            return ""
    else:
        # Markdown or TXT
        with open(file_path, "r", encoding="utf-8", errors="ignore") as f:
            return f.read()

def run_ingestion():
    base_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../.."))
    docs_dir = os.path.join(base_dir, "data", "documents")

    if not os.path.exists(docs_dir):
        raise FileNotFoundError(f"Documents directory not found at: {docs_dir}")

    client = get_chroma_client()
    embedding_fn = get_embeddings_function()
    
    # Reset collection for clean re-indexing
    try:
        client.delete_collection("parcelpilot_docs")
    except Exception:
        pass

    collection = client.get_or_create_collection(
        name="parcelpilot_docs",
        embedding_function=embedding_fn
    )

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=800,
        chunk_overlap=120,
        separators=["\n\n", "\n", ". ", " "]
    )

    total_chunks = 0
    all_files = glob.glob(os.path.join(docs_dir, "*"))

    for file_path in all_files:
        filename = os.path.basename(file_path)
        stem, ext = os.path.splitext(filename)
        
        if ext.lower() not in [".pdf", ".md", ".txt"]:
            continue

        # Check exact file map first
        meta: Optional[SourceMeta] = None
        target_doc_id = EXACT_FILE_MAP.get(stem.lower())
        
        if target_doc_id:
            meta = source_registry.get(target_doc_id)

        if not meta:
            # Fallback search by doc_id or stem in registry
            for m in source_registry.list_all():
                if m.doc_id.lower() in filename.lower() or stem.lower() in m.doc_id.lower():
                    meta = m
                    break
        
        if not meta:
            # Create a dynamic metadata entry if file is newly added without registry entry
            doc_id = f"DOC-{stem.upper().replace(' ', '_').replace('-', '_')}"
            meta = SourceMeta(
                doc_id=doc_id,
                title=stem.replace("_", " ").replace("-", " ").title(),
                source_type=SourceType.GENERAL_POLICY,
                status=SourceStatus.CURRENT,
                version="v1.0",
                customer_scope=None,
                authority_rank=2
            )

        text_content = extract_text_from_file(file_path)
        if not text_content.strip():
            print(f"Skipping empty or unreadable file: {filename}")
            continue

        raw_chunks = splitter.split_text(text_content)

        ids = []
        documents = []
        metadatas = []

        for idx, chunk in enumerate(raw_chunks):
            chunk_id = f"{meta.doc_id}_chunk_{idx}_{stem}"
            ids.append(chunk_id)
            documents.append(chunk)
            
            # Per-chunk provenance metadata
            metadatas.append({
                "chunk_id": chunk_id,
                "doc_id": meta.doc_id,
                "title": meta.title,
                "source_type": meta.source_type.value,
                "status": meta.status.value,
                "version": meta.version,
                "customer_scope": meta.customer_scope or "NONE",
                "authority_rank": meta.authority_rank
            })

        if ids:
            collection.upsert(
                ids=ids,
                documents=documents,
                metadatas=metadatas
            )
            total_chunks += len(ids)
            print(f"Ingested {len(ids)} chunks for '{filename}' -> {meta.title} ({meta.doc_id}, Rank: {meta.authority_rank})")

    print(f"Ingestion complete. Total chunks in parcelpilot_docs: {total_chunks}")

if __name__ == "__main__":
    run_ingestion()
