#!/usr/bin/env bash
# Start Saathi's translation server on this computer with the real IndicTrans2 models.
#
#   server/run-local.sh            # http://localhost:8000
#   PORT=8001 server/run-local.sh  # another port
#
# First run: creates server/.venv (Python 3.11, via uv) and downloads both models (~2 GB) into the
# Hugging Face cache. That needs `hf auth login` with an account that accepted both models' terms.
# Later runs start offline. It listens on 127.0.0.1 only; to show it to others, use a Cloudflare
# Tunnel (see "Deploy the translation server" in the main README). User text is never logged.
set -euo pipefail

cd "$(dirname "$0")"
PORT="${PORT:-8000}"

if [[ ! -x .venv/bin/uvicorn ]]; then
  if ! command -v uv >/dev/null; then
    echo "Needs uv to set up Python 3.11: brew install uv (or see https://docs.astral.sh/uv/)" >&2
    exit 1
  fi
  echo "Setting up server/.venv (one time)…"
  uv venv --python 3.11 .venv
  uv pip install --python .venv -r requirements.txt
fi

# Download the models unless they are already cached (the offline check needs no network or token).
if ! HF_HUB_OFFLINE=1 .venv/bin/python -m app.download_models >/dev/null 2>&1; then
  echo "Downloading the translation models (one time, ~2 GB)…"
  if ! .venv/bin/python -m app.download_models; then
    echo "Download failed. Run 'hf auth login' and accept the terms of both models:" >&2
    echo "  https://huggingface.co/ai4bharat/indictrans2-en-indic-dist-200M" >&2
    echo "  https://huggingface.co/ai4bharat/indictrans2-indic-en-dist-200M" >&2
    exit 1
  fi
fi

export HF_HUB_OFFLINE=1                    # run from the cache; never re-download at startup
export NUM_BEAMS="${NUM_BEAMS:-2}"         # 2 beams: same output as 5 in our tests, ~40% faster
export CLIENT_IP_HEADER="${CLIENT_IP_HEADER:-cf-connecting-ip}"  # real visitor IP behind a Cloudflare Tunnel

echo "Translation server: http://localhost:${PORT}  (loading models takes a few seconds; Ctrl+C to stop)"
exec .venv/bin/uvicorn app.main:app --host 127.0.0.1 --port "$PORT" --no-access-log
