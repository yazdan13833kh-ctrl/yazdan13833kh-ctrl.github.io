import hashlib
import secrets
from datetime import datetime, timedelta, timezone

import jwt
from pwdlib import PasswordHash
from pwdlib.exceptions import HashVerificationError, UnknownHashError

password_hash = PasswordHash.recommended()
ALGORITHM = "HS256"


def hash_password(password: str) -> str:
    return password_hash.hash(password)


def verify_password(password: str, encoded: str) -> bool:
    try:
        return password_hash.verify(password, encoded)
    except (HashVerificationError, UnknownHashError, TypeError, ValueError):
        return False


def create_access_token(
    *, user_id: int, tenant_id: int, secret: str, issuer: str, minutes: int
) -> str:
    now = datetime.now(timezone.utc)
    return jwt.encode(
        {
            "sub": str(user_id),
            "tid": tenant_id,
            "iss": issuer,
            "iat": now,
            "exp": now + timedelta(minutes=minutes),
            "type": "access",
        },
        secret,
        algorithm=ALGORITHM,
    )


def decode_access_token(token: str, *, secret: str, issuer: str) -> dict:
    return jwt.decode(token, secret, algorithms=[ALGORITHM], issuer=issuer)


def new_refresh_token() -> str:
    return secrets.token_urlsafe(48)


def digest_refresh_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()
