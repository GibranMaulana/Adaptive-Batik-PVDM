# syntax=docker/dockerfile:1

FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app \
    UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_NO_CACHE=1 \
    UV_PYTHON_DOWNLOADS=never \
    UV_PROJECT_ENVIRONMENT=/app/.venv \
    HOME=/home/user \
    PATH="/app/.venv/bin:/usr/local/bin:${PATH}" \
    PORT=7860

COPY --from=ghcr.io/astral-sh/uv:latest /uv /uvx /usr/local/bin/

RUN useradd -m -u 1000 -s /bin/bash user \
    && mkdir -p /app \
    && chown -R user:user /app

USER user
WORKDIR /app

# Install locked Python dependencies first for Docker layer caching
COPY --chown=user:user demo/backend/pyproject.toml demo/backend/uv.lock demo/backend/.python-version ./demo/backend/
RUN uv sync --project demo/backend --python /usr/local/bin/python3 --frozen --no-dev --no-install-project

# Copy backend source, core PVDM algorithms, and Batik 512x512 dataset
COPY --chown=user:user src ./src
COPY --chown=user:user data/batik_512 ./data/batik_512
COPY --chown=user:user demo/backend ./demo/backend

EXPOSE 7860

CMD ["sh", "-c", "exec uvicorn demo.backend.app:app --host 0.0.0.0 --port ${PORT:-7860}"]
