import os
import secrets
from pathlib import Path
from typing import List
from pydantic import BaseModel, Field
from dotenv import load_dotenv

# Try to load .env from backend folder first, then project root
backend_dir = Path(__file__).resolve().parent.parent.parent
env_candidates = [
    backend_dir / ".env",
    backend_dir.parent / ".env",
    Path.cwd() / ".env"
]

for env_file in env_candidates:
    if env_file.is_file():
        load_dotenv(dotenv_path=env_file, override=False)
        break
else:
    load_dotenv()


def _parse_list(val: str, default: List[str]) -> List[str]:
    if not val:
        return default
    return [item.strip() for item in val.split(",") if item.strip()]


def _resolve_secret_key() -> str:
    """Uses SECRET_KEY from environment or generates a cryptographically random ephemeral key for local dev."""
    configured = os.getenv("SECRET_KEY", "").strip()
    if configured:
        return configured
    return secrets.token_urlsafe(48)


class Settings(BaseModel):
    PROJECT_NAME: str = os.getenv("PROJECT_NAME", "DermAI Backend")
    VERSION: str = os.getenv("VERSION", "1.0.0")
    HOST: str = os.getenv("HOST", "127.0.0.1")
    PORT: int = int(os.getenv("PORT", "8000"))
    DEBUG: bool = os.getenv("DEBUG", "true").lower() in ("true", "1", "yes")
    API_PREFIX: str = os.getenv("API_PREFIX", "/api/v1")
    SECRET_KEY: str = Field(default_factory=_resolve_secret_key)

    # CORS Origins allowed to communicate with this backend
    ALLOWED_ORIGINS: List[str] = _parse_list(
        os.getenv("ALLOWED_ORIGINS", ""),
        [
            "http://localhost",
            "http://127.0.0.1",
            "http://localhost:80",
            "http://127.0.0.1:80",
            "http://localhost:5173",
            "http://127.0.0.1:5173",
            "http://localhost:5174",
            "http://127.0.0.1:5174",
            "http://localhost:3000",
            "http://127.0.0.1:3000",
        ]
    )

    # Maximum file size (defaults to 10 MB)
    MAX_FILE_SIZE_BYTES: int = int(os.getenv("MAX_FILE_SIZE_MB", "10")) * 1024 * 1024

    # Supported image extensions and mimetypes
    ALLOWED_IMAGE_TYPES: List[str] = _parse_list(
        os.getenv("ALLOWED_IMAGE_TYPES", ""),
        [
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/bmp",
        ]
    )


settings = Settings()
