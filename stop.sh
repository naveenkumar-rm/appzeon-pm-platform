#!/usr/bin/env bash

set -Eeuo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RUNTIME_DIR="$ROOT_DIR/.runtime"

echo "========================================"
echo " Stopping APPZEON Platform"
echo "========================================"

stop_service() {
    local service="$1"
    local pid_file="$RUNTIME_DIR/$service.pid"
    local pid
    local pgid
    local sid
    local process_dir
    local expected_dir

    if [[ ! -f "$pid_file" ]]; then
        echo "$service: No PID file found."
        return 0
    fi

    pid="$(cat "$pid_file")"

    if [[ ! "$pid" =~ ^[1-9][0-9]*$ ]] ||
       [[ "$pid" -le 1 ]]; then
        echo "$service: Invalid PID. Refusing to stop."
        return 1
    fi

    if ! kill -0 "$pid" 2>/dev/null; then
        if kill -0 -- "-$pid" 2>/dev/null; then
            echo "$service: Unverified process group."
            echo "Manual inspection required."
            return 1
        fi

        echo "$service: Already stopped."
        rm -f "$pid_file"
        return 0
    fi

    pgid="$(ps -o pgid= -p "$pid" | tr -d ' ')"
    sid="$(ps -o sid= -p "$pid" | tr -d ' ')"

    if [[ "$pgid" != "$pid" ]] ||
       [[ "$sid" != "$pid" ]]; then
        echo "$service: Process identity mismatch."
        echo "Refusing to stop an unrelated process."
        return 1
    fi

    expected_dir="$ROOT_DIR/$service"
    process_dir="$(readlink -f "/proc/$pid/cwd" || true)"

    if [[ "$process_dir" != "$expected_dir" ]]; then
        echo "$service: Working directory mismatch."
        echo "Refusing to stop an unrelated process."
        return 1
    fi

    echo "Stopping $service (PID: $pid)..."

    kill -TERM -- "-$pid"

    for ((attempt=1; attempt<=30; attempt++)); do
        if ! ps -eo pgid=,stat= | awk -v group="$pid" \
            '$1 == group && $2 !~ /^Z/ {found=1}
             END {exit !found}'; then

            rm -f "$pid_file"
            echo "$service stopped successfully."
            return 0
        fi

        sleep 1
    done

    echo "$service did not stop within 30 seconds."
    echo "Manual inspection required."
    return 1
}

FAILED=0

stop_service frontend || FAILED=1
stop_service backend || FAILED=1

echo ""

if [[ "$FAILED" -ne 0 ]]; then
    echo "Shutdown incomplete. Check the messages above."
    exit 1
fi

echo "========================================"
echo " APPZEON STOPPED SUCCESSFULLY"
echo "========================================"
echo "PostgreSQL service has not been stopped."
