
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

run_git() {
    GIT_TERMINAL_PROMPT=0 git \
        -c credential.interactive=never \
        -C "$PROJECT_PATH" "$@"
}

if [[ ! -f index.html ]]; then
    echo "Invalid putsputs project folder." >&2
    exit 1
fi

if [[ "$(git branch --show-current)" != "main" ]]; then
    echo "Run deploy from the main branch." >&2
    exit 1
fi

command -v node >/dev/null || {
    echo "Node.js not found in PATH." >&2
    exit 1
}

# Generate required production assets.

printf '\033[36mGenerating preset thumbnails.\033[0m\n'

if [[ ! -f dev.sh ]]; then
    echo "Missing dev.sh." >&2
    exit 1
fi

bash dev.sh

node scripts/render-previews.cjs

# Update cache keys.

node <<'NODE'
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

for (const page of ['index.html', 'capture.html']) {
    if (!fs.existsSync(page)) continue;

    const html = fs.readFileSync(page, 'utf8');

    const updated = html.replace(
        /((?:src|href)=")([^"?]+\.(?:js|css))(?:\?[^" ]*)?"/g,
        (match, prefix, asset) => {
            if (/^(https?:|\/\/)/.test(asset)) {
                return match;
            }

            const file = path.join(process.cwd(), asset);

            if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
                return match;
            }

            const hash = crypto
                .createHash('sha256')
                .update(fs.readFileSync(file))
                .digest('hex')
                .slice(0, 12);

            return `${prefix}${asset}?v=${hash}"`;
        }
    );

    if (html !== updated) {
        fs.writeFileSync(page, updated, 'utf8');
        console.log(`Updated cache keys: ${page}`);
    }
}
NODE

# Commit and push.

run_git add --all

if run_git diff --cached --quiet; then
    echo "No changes to commit."
else
    status=$?

    if [[ "$status" -ne 1 ]]; then
        echo "Could not inspect staged changes." >&2
        exit "$status"
    fi

    run_git commit -m "$MESSAGE"
fi

run_git push origin main

printf '\033[32mSent to GitHub. Pages publishes automatically:\033[0m\n'

echo "https://putsputs.com/"
echo "Build status: https://github.com/gabrsar/putsputs/actions"

