import hashlib
import hmac
import base64
import json
import secrets
import time
from typing import Optional, Dict, Any, List
from fastapi import HTTPException, Security, status, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from app.core.config import settings

# HTTP Bearer scheme for Swagger UI and API requests
security_bearer = HTTPBearer(auto_error=False)

SECRET_KEY = getattr(settings, "SECRET_KEY", "dermai-clinical-secret-key-change-in-production-2026")
TOKEN_EXPIRY_SECONDS = 60 * 60 * 24 * 7  # 7 days session lifetime
PBKDF2_ROUNDS = 100000


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).decode("utf-8").rstrip("=")


def _b64url_decode(s: str) -> bytes:
    padding = "=" * ((4 - len(s) % 4) % 4)
    return base64.urlsafe_b64decode(s + padding)


def hash_password(password: str) -> str:
    """
    Computes secure salted PBKDF2-SHA256 password hash.
    NIST SP 800-132 compliant with random 16-byte salt and 100,000 iterations.
    Never stores plain-text passwords.
    """
    salt = secrets.token_hex(16)
    key = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt.encode("utf-8"),
        PBKDF2_ROUNDS
    )
    return f"pbkdf2_sha256${PBKDF2_ROUNDS}${salt}${key.hex()}"


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """
    Verifies a plain password against its hashed representation using constant-time comparison.
    """
    try:
        parts = hashed_password.split("$")
        if len(parts) != 4 or parts[0] != "pbkdf2_sha256":
            return False
        rounds = int(parts[1])
        salt = parts[2]
        expected_key_hex = parts[3]
        computed_key = hashlib.pbkdf2_hmac(
            "sha256",
            plain_password.encode("utf-8"),
            salt.encode("utf-8"),
            rounds
        )
        return hmac.compare_digest(computed_key.hex(), expected_key_hex)
    except Exception:
        return False


def create_access_token(user_id: str, role: str, email: str, extra: Optional[Dict[str, Any]] = None) -> str:
    """
    Generates a cryptographically signed HMAC-SHA256 session token.
    """
    header = {"alg": "HS256", "typ": "JWT"}
    now = int(time.time())
    payload = {
        "sub": user_id,
        "role": role,
        "email": email,
        "iat": now,
        "exp": now + TOKEN_EXPIRY_SECONDS
    }
    if extra:
        payload.update(extra)

    header_b64 = _b64url_encode(json.dumps(header, separators=(",", ":")).encode("utf-8"))
    payload_b64 = _b64url_encode(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    signature = hmac.new(
        SECRET_KEY.encode("utf-8"),
        f"{header_b64}.{payload_b64}".encode("utf-8"),
        hashlib.sha256
    ).digest()
    sig_b64 = _b64url_encode(signature)
    return f"{header_b64}.{payload_b64}.{sig_b64}"


def decode_access_token(token: str) -> Optional[Dict[str, Any]]:
    """
    Decodes and verifies token signature and expiration.
    Returns None if signature is invalid or token has expired.
    """
    try:
        parts = token.split(".")
        if len(parts) != 3:
            return None
        header_b64, payload_b64, sig_b64 = parts
        expected_sig = hmac.new(
            SECRET_KEY.encode("utf-8"),
            f"{header_b64}.{payload_b64}".encode("utf-8"),
            hashlib.sha256
        ).digest()
        actual_sig = _b64url_decode(sig_b64)
        if not hmac.compare_digest(expected_sig, actual_sig):
            return None

        payload = json.loads(_b64url_decode(payload_b64).decode("utf-8"))
        if "exp" in payload and payload["exp"] < int(time.time()):
            return None
        return payload
    except Exception:
        return None


def generate_secure_token() -> str:
    """Generates a secure 32-byte hex token for password resets and verification."""
    return secrets.token_hex(32)
