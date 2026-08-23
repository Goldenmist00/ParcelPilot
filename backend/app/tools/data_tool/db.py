"""
ParcelPilot AI Data Tool — Database Manager

Configures SQLAlchemy connection pools for Supabase Postgres (via connection pooler)
with a clean fallback to local SQLite for offline development and test suites.
"""

import os
import sys
import site
from contextlib import contextmanager
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# Ensure user site packages & backend path are in sys.path
user_site = site.getusersitepackages()
if user_site not in sys.path:
    sys.path.insert(0, user_site)

backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

# Load environment variables
from dotenv import load_dotenv
base_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), "../../../.."))
load_dotenv(os.path.join(base_dir, ".env"))

Base = declarative_base()

def get_db_url(direct: bool = False) -> str:
    """
    Returns the target database connection string.
    - SUPABASE_DB_DIRECT_URL: used for bulk loading & migrations (port 5432)
    - SUPABASE_DB_URL / DATABASE_URL: used for runtime pooler queries (port 6543)
    - Fallback: local SQLite database in data/parcelpilot_data.db
    """
    if direct:
        url = os.environ.get("SUPABASE_DB_DIRECT_URL") or os.environ.get("SUPABASE_DB_URL") or os.environ.get("DATABASE_URL")
    else:
        url = os.environ.get("SUPABASE_DB_URL") or os.environ.get("DATABASE_URL")

    if url:
        return url

    # Default local SQLite fallback for testing & local development
    sqlite_path = os.path.join(base_dir, "data", "parcelpilot_data.db")
    os.makedirs(os.path.dirname(sqlite_path), exist_ok=True)
    return f"sqlite:///{sqlite_path}"

def create_db_engine(direct: bool = False):
    url = get_db_url(direct=direct)
    if url.startswith("sqlite"):
        return create_engine(url, connect_args={"check_same_thread": False})
    else:
        # Postgres connection with low-latency pooling & TCP keepalives
        return create_engine(
            url,
            pool_size=20,
            max_overflow=10,
            pool_pre_ping=False,
            pool_recycle=1800,
            connect_args={
                "connect_timeout": 5,
                "keepalives": 1,
                "keepalives_idle": 30,
                "keepalives_interval": 10,
                "keepalives_count": 5
            }
        )

engine = create_db_engine(direct=False)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

@contextmanager
def get_db():
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()
