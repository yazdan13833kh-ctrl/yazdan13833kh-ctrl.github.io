"""One-time bootstrap for the first tenant owner; values must come from environment."""

import os

from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from .models import Organization, Role, User
from .security import hash_password


def main() -> None:
    database_url = os.getenv("DATABASE_URL")
    code = os.getenv("BOOTSTRAP_ORG_CODE")
    name = os.getenv("BOOTSTRAP_ORG_NAME")
    login = os.getenv("BOOTSTRAP_OWNER_LOGIN")
    display_name = os.getenv("BOOTSTRAP_OWNER_NAME")
    password = os.getenv("BOOTSTRAP_OWNER_PASSWORD")
    if not all((database_url, code, name, login, display_name, password)):
        raise SystemExit("Set DATABASE_URL and all BOOTSTRAP_* values in the process environment")
    if len(password) < 12:
        raise SystemExit("BOOTSTRAP_OWNER_PASSWORD must be at least 12 characters")
    kwargs = (
        {"connect_args": {"check_same_thread": False}} if database_url.startswith("sqlite") else {}
    )
    engine = create_engine(database_url, pool_pre_ping=True, **kwargs)
    with Session(engine) as db:
        if db.scalar(select(Organization).where(Organization.code == code.strip().casefold())):
            raise SystemExit("Organization code already exists; bootstrap is one-shot")
        org = Organization(code=code.strip().casefold(), name=name.strip())
        db.add(org)
        db.flush()
        owner = User(
            tenant_id=org.id,
            login=login.strip().casefold(),
            display_name=display_name.strip(),
            password_hash=hash_password(password),
            role=Role.OWNER.value,
        )
        db.add(owner)
        db.commit()
    print("Bootstrap complete. Remove bootstrap variables from the environment.")


if __name__ == "__main__":
    main()
