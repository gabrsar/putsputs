
#!/usr/bin/env bash

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

PROJECT_PATH=""
MESSAGE="Update putsputs"
SKIP_CHECKS=false

while [[ $# -gt 0 ]]; do
    case "$1" in
        --project-path|-p)
            PROJECT_PATH="$2"
            shift 2
            ;;
        --message|-m)
            MESSAGE="$2"
            shift 2
            ;;
        --skip-checks)
            SKIP_CHECKS=true
            shift
            ;;
        *)
            echo "Unknown argument: $1" >&2
            exit 1
            ;;
    esac
done

if [[ -z "$PROJECT_PATH" ]]; then
    if [[ -f "$SCRIPT_DIR/index.html" ]]; then
        PROJECT_PATH="$SCRIPT_DIR"
    else
        PROJECT_PATH="$SCRIPT_DIR/../work/putsputs"
    fi
fi

PROJECT_PATH="$(cd "$PROJECT_PATH" && pwd)"

cd "$PROJECT_PATH"

export PUTSPUTS_COMMIT_MESSAGE="$MESSAGE"
exec node scripts/project.cjs publish
