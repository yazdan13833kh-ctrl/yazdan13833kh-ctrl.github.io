FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends passwd \
    && rm -rf /var/lib/apt/lists/* \
    && groupadd --system --gid 10001 rasad \
    && useradd --system --uid 10001 --gid rasad --home-dir /app --shell /usr/sbin/nologin rasad \
    && mkdir -p /var/lib/team_rasad/media \
    && chown -R 10001:10001 /var/lib/team_rasad

COPY backend/requirements.txt /app/requirements.txt
RUN python -m pip install --no-cache-dir --upgrade pip \
    && python -m pip install --no-cache-dir -r /app/requirements.txt

COPY --chown=10001:10001 backend/app /app/app
COPY --chown=10001:10001 backend/migrations /app/migrations
COPY --chown=10001:10001 backend/scripts /app/scripts
COPY --chown=10001:10001 backend/alembic.ini /app/alembic.ini

USER 10001:10001
EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "2"]
