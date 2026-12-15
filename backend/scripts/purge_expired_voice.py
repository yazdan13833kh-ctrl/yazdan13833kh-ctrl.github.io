"""One-shot retention task; schedule it daily with the deployment's scheduler."""

from sqlalchemy.orm import Session

from app.chat import purge_expired_voice_messages
from app.main import app


def main() -> None:
    with Session(app.state.engine) as db:
        removed = purge_expired_voice_messages(db)
    print(f"Expired voice files removed: {removed}")


if __name__ == "__main__":
    main()
