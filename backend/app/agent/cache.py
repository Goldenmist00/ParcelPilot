"""
ParcelPilot AI Agent — Safe In-Memory TTL Cache for Document Retrievals

Caches vector search results by (query_hash, customer_scope) with a configurable TTL.
Operational data lookups (orders, tickets, SLAs) are intentionally NEVER cached here
to prevent stale SLA timers or stale shipment statuses.
"""

import time
import hashlib
from typing import Dict, Any, Optional, Tuple
from tools.document_tool.schemas import DocumentSearchResult
from agent.limits import DOCUMENT_CACHE_TTL_SECONDS

class DocumentRetrievalCache:
    def __init__(self, ttl_seconds: int = DOCUMENT_CACHE_TTL_SECONDS):
        self.ttl_seconds = ttl_seconds
        self._cache: Dict[str, Tuple[DocumentSearchResult, float]] = {}
        self.hits: int = 0
        self.misses: int = 0

    def _generate_key(self, query: str, customer_scope: Optional[str], top_k: int) -> str:
        """Generates a deterministic hash key from query, scope, and top_k."""
        raw_str = f"{query.strip().lower()}||{str(customer_scope).strip().lower()}||{top_k}"
        return hashlib.sha256(raw_str.encode("utf-8")).hexdigest()

    def get(self, query: str, customer_scope: Optional[str] = None, top_k: int = 4) -> Optional[DocumentSearchResult]:
        """Retrieves cached DocumentSearchResult if present and not expired."""
        key = self._generate_key(query, customer_scope, top_k)
        if key in self._cache:
            result, timestamp = self._cache[key]
            if time.time() - timestamp <= self.ttl_seconds:
                self.hits += 1
                return result
            else:
                # Expired item
                del self._cache[key]
        self.misses += 1
        return None

    def set(self, query: str, result: DocumentSearchResult, customer_scope: Optional[str] = None, top_k: int = 4) -> None:
        """Stores DocumentSearchResult with current timestamp."""
        key = self._generate_key(query, customer_scope, top_k)
        self._cache[key] = (result, time.time())

    def clear(self) -> None:
        """Flushes the cache."""
        self._cache.clear()
        self.hits = 0
        self.misses = 0

    def get_stats(self) -> Dict[str, Any]:
        """Returns cache telemetry stats."""
        # Purge expired items for accurate count
        now = time.time()
        active_keys = [k for k, (_, ts) in self._cache.items() if now - ts <= self.ttl_seconds]
        return {
            "cached_entries": len(active_keys),
            "hits": self.hits,
            "misses": self.misses,
            "hit_ratio": round(self.hits / (self.hits + self.misses), 3) if (self.hits + self.misses) > 0 else 0.0,
            "ttl_seconds": self.ttl_seconds
        }

# Global singleton cache instance
document_cache = DocumentRetrievalCache()
