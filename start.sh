#!/usr/bin/env bash

set -Eeuo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"
RUNTIME_DIR="$ROOT_DIR/.runtime"

BACKEND_PORT=8000
FRONTEND_PORT=3000

BACKEND_PID=""
FRONTEND_PID=""

mkdir -p "$RUNTIME_DIR"

echo "========================================"
echo " APPZEON Project Management Platform"
echo "========================================"

fail() {
    echo "ERROR: $1" >&2
    exit 1
}

cleanup() {
    for pid in "$FRONTEND_PID" "$BACKEND_PID"; do
        if [[ -n "$pid" ]]; then
            kill -TERM -- "-$pid" 2>/dev/null || true
        fi
    done

    rm -f "$RUNTIME_DIR/backend.pid"
    rm -f "$RUNTIME_DIR/frontend.pid"
}

trap cleanup ERR
trap 'cleanup; exit 130' INT
trap 'cleanup; exit 143' TERM

# Check required system commands

echo "[1/8] Checking system requirements..."

for command in python3 node npm curl setsid ss; do
    command -v "$command" >/dev/null 2>&1 ||
        fail "$command is not installed."
done

# Check environment configuration

echo "[2/8] Checking environment configuration..."

if [[ ! -f "$BACKEND_DIR/.env" ]]; then
    fail "Create backend/.env using backend/.env.example."
fi

if [[ ! -f "$FRONTEND_DIR/.env.local" ]]; then
    fail "Create frontend/.env.local using frontend/.env.example."
fi

if grep -q 'replace_with_your_' "$BACKEND_DIR/.env"; then
    fail "Replace placeholder credentials in backend/.env."
fi

# Prevent duplicate application instances

for service in backend frontend; do
    pid_file="$RUNTIME_DIR/$service.pid"

    if [[ -f "$pid_file" ]]; then
        pid="$(cat "$pid_file")"

        if [[ "$pid" =~ ^[0-9]+$ ]] &&
            kill -0 "$pid" 2>/dev/null; then
            fail "$service may already be running. Run ./stop.sh first."
        fi

        rm -f "$pid_file"
    fi
done

for port in "$BACKEND_PORT" "$FRONTEND_PORT"; do
    if [[ -n "$(ss -H -ltn "sport = :$port")" ]]; then
        fail "Port $port is already in use."
    fi
done

# Prepare backend dependencies

echo "[3/8] Preparing Python environment..."

cd "$BACKEND_DIR"

if [[ ! -x ".venv/bin/python" ]]; then
    python3 -m venv .venv
fi

PYTHON="$BACKEND_DIR/.venv/bin/python"

"$PYTHON" -m pip install -r requirements.txt

# Check database and initialize tables

echo "[4/8] Checking PostgreSQL database..."

"$PYTHON" - <<'PYTHON_CODE'
from sqlalchemy import text
from app.core.config import settings
from app.database.connection import engine, Base
import app.models

if len(settings.JWT_SECRET_KEY) < 32:
    raise SystemExit("JWT secret must contain at least 32 characters.")

try:
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))

    print("Database connection successful.")

    Base.metadata.create_all(bind=engine)

    print("Database tables are ready.")

except Exception:
    raise SystemExit(
        "Database initialization failed. "
        "Check PostgreSQL and backend/.env."
    )
PYTHON_CODE

# Prepare frontend dependencies

echo "[5/8] Preparing frontend dependencies..."

cd "$FRONTEND_DIR"

if [[ ! -d node_modules ]] ||
   [[ ! -f node_modules/.package-lock.json ]] ||
   [[ package-lock.json -nt node_modules/.package-lock.json ]]; then
    npm ci
fi

# Build frontend

echo "[6/8] Building frontend application..."

npm run build

# Start backend

echo "[7/8] Starting FastAPI backend..."

cd "$BACKEND_DIR"

setsid "$PYTHON" -m uvicorn app.main:app \
    --host 127.0.0.1 \
    --port "$BACKEND_PORT" \
    > "$RUNTIME_DIR/backend.log" 2>&1 &

BACKEND_PID=$!

echo "$BACKEND_PID" > "$RUNTIME_DIR/backend.pid"

wait_for_service() {
    local url="$1"
    local pid="$2"
    local name="$3"

    for ((attempt=1; attempt<=60; attempt++)); do

        if ! kill -0 "$pid" 2>/dev/null; then
            echo "$name stopped unexpectedly." >&2
            return 1
        fi

        if curl --fail --silent \
            --max-time 2 "$url" >/dev/null; then
            echo "$name is ready."
            return 0
        fi

        sleep 1
    done

    echo "$name startup timed out." >&2
    return 1
}

wait_for_service \
    "http://127.0.0.1:$BACKEND_PORT/health/db" \
    "$BACKEND_PID" \
    "Backend"

# Start frontend

echo "[8/8] Starting Next.js frontend..."

cd "$FRONTEND_DIR"

setsid npm run start -- \
    --hostname 127.0.0.1 \
    --port "$FRONTEND_PORT" \
    > "$RUNTIME_DIR/frontend.log" 2>&1 &

FRONTEND_PID=$!

echo "$FRONTEND_PID" > "$RUNTIME_DIR/frontend.pid"

wait_for_service \
    "http://127.0.0.1:$FRONTEND_PORT/login" \
    "$FRONTEND_PID" \
    "Frontend"

echo ""
echo "========================================"
echo " APPZEON STARTED SUCCESSFULLY"
echo "========================================"
echo ""
echo "Frontend:  http://127.0.0.1:3000"
echo "Backend:   http://127.0.0.1:8000"
echo "Swagger:   http://127.0.0.1:8000/docs"
echo "DB Health: http://127.0.0.1:8000/health/db"
echo ""
echo "Backend PID:  $BACKEND_PID"
echo "Frontend PID: $FRONTEND_PID"
echo ""
echo "Logs: $RUNTIME_DIR"
echo "Stop application using ./stop.sh"
echo "========================================"
