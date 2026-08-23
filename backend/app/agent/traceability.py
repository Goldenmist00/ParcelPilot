"""
ParcelPilot AI Agent — Post-Generation Evidence Traceability Check

Validates that all numerical facts, dollar amounts, SLA durations, and policy clause numbers
stated in final_answer are grounded in retrieved evidence or operational database data.
"""

import re
from typing import List, Dict, Any, Tuple

def extract_facts_from_answer(text: str) -> Dict[str, List[str]]:
    """Extracts dollar amounts, SLA time values, and policy clause section references from answer text."""
    dollars = re.findall(r"\$\d+(?:\.\d{2})?", text)
    clauses = re.findall(r"§\s*\d+(?:\.\d+)?|Section\s+\d+(?:\.\d+)?", text, re.IGNORECASE)
    time_facts = re.findall(r"\d+(?:\.\d+)?\s*(?:hours?|hrs?|mins?|minutes?)", text, re.IGNORECASE)

    return {
        "dollars": dollars,
        "clauses": clauses,
        "time_facts": time_facts
    }

def validate_answer_traceability(
    final_answer: str,
    retrieved_docs: List[Dict[str, Any]],
    operational_data: Dict[str, Any]
) -> Tuple[bool, List[str]]:
    """
    Checks if all factual claims in final_answer are grounded in retrieved evidence or DB records.
    Returns (is_valid, list_of_ungrounded_claims).
    """
    if not final_answer or "I don't have sufficient evidence" in final_answer:
        return True, []

    # Aggregate full text corpus from retrieved documents and operational data
    corpus_parts = []
    for d in retrieved_docs:
        corpus_parts.append(d.get("text", ""))
        corpus_parts.append(d.get("title", ""))

    def stringify_dict(d: Any):
        if isinstance(d, dict):
            for k, v in d.items():
                corpus_parts.append(str(k))
                stringify_dict(v)
        elif isinstance(d, list):
            for item in d:
                stringify_dict(item)
        else:
            corpus_parts.append(str(d))

    stringify_dict(operational_data)
    evidence_corpus = " ".join(corpus_parts).lower()

    facts = extract_facts_from_answer(final_answer)
    ungrounded: List[str] = []

    # 1. Check dollar amounts
    for dollar in facts["dollars"]:
        clean_d = dollar.replace("$", "").strip()
        if clean_d not in evidence_corpus and dollar.lower() not in evidence_corpus:
            ungrounded.append(f"Dollar amount '{dollar}' not found in retrieved evidence")

    # 2. Check policy section clauses
    for clause in facts["clauses"]:
        # Extract section number e.g. 4.2 or 8.1
        num_match = re.search(r"\d+(?:\.\d+)?", clause)
        if num_match:
            num = num_match.group(0)
            if num not in evidence_corpus and clause.lower() not in evidence_corpus:
                ungrounded.append(f"Policy section clause '{clause}' not found in retrieved documents")

    # 3. Check delay/time duration numbers
    for tf in facts["time_facts"]:
        num_match = re.search(r"\d+(?:\.\d+)?", tf)
        if num_match:
            num = num_match.group(0)
            if num not in evidence_corpus:
                ungrounded.append(f"Time duration fact '{tf}' not found in operational database data")

    is_valid = len(ungrounded) == 0
    return is_valid, ungrounded
