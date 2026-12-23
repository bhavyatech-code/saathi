---
title: Saathi Translate
emoji: 🌐
colorFrom: yellow
colorTo: gray
sdk: docker
app_port: 7860
pinned: false
license: mit
short_description: Hindi ↔ English translation API for the Saathi app
---

# Saathi translation server

Hindi ↔ English translation for [Saathi](https://github.com/bhavyatech-code/saathi), using AI4Bharat's
IndicTrans2 distilled 200M models. CPU only. It runs locally with `run-local.sh`; the front matter above and the
`Dockerfile` also make this folder a ready Hugging Face Docker Space (needs PRO).

## API

- `GET /health` → `{"status": "ok", "models_loaded": true}`
- `POST /translate` with `{"text": "...", "source": "en" | "hi", "target": "en" | "hi"}` → `{"translation": "..."}`
  - at most 2000 characters (413 if longer)
  - 20 requests a minute per IP (429 if more), set with `RATE_LIMIT_PER_MINUTE`
  - CORS: only `https://saathi-nine-sigma.vercel.app` and `http://localhost` / `127.0.0.1` on any port.
    Set `ALLOWED_ORIGINS` (comma-separated) to change the first.

**Privacy:** text is translated in memory and never logged or stored. Errors are logged by type only,
and uvicorn runs with `--no-access-log`.

## Speed and settings

`NUM_BEAMS=2` and `TORCH_NUM_THREADS=2` (set in the Dockerfile). Measured on an Apple M-series Mac limited to
2 threads; expect the Space's shared vCPUs to be slower:

| | 5 beams | 2 beams | 1 beam |
|---|---|---|---|
| Short sentence (10 test sentences) | 0.10–0.30 s | 0.08–0.28 s | 0.05–0.23 s |
| 2000 characters (the maximum), en→hi | 4.4 s | 2.8 s | 2.5 s |
| Output vs 5 beams | — | identical on all 10 | different wording in 2 of 10 |

Model load at startup: about 1 s from disk (models are baked into the image).

**Version pins:** `transformers==4.51.3`. IndicTransToolkit 1.1.1 doesn't import with transformers 5, and
the models' own code fails with `use_cache=True` from 4.56 on (the new cache objects).

## Models

| Direction | Model | Licence |
|---|---|---|
| English → Hindi | [`ai4bharat/indictrans2-en-indic-dist-200M`](https://huggingface.co/ai4bharat/indictrans2-en-indic-dist-200M) | MIT |
| Hindi → English | [`ai4bharat/indictrans2-indic-en-dist-200M`](https://huggingface.co/ai4bharat/indictrans2-indic-en-dist-200M) | MIT |

Both are **gated**: accept the terms on each model page (access is granted automatically). Revisions are
pinned in `app/models.py`, because the models run code from their repos (`trust_remote_code`).
Pre- and post-processing: [IndicTransToolkit](https://github.com/VarunGumma/IndicTransToolkit) (MIT).

## Run locally

```bash
hf auth login          # once: a token from an account that accepted both models' terms
./run-local.sh         # sets up .venv and downloads the models on first run; http://localhost:8000
```

Then run the app with `VITE_TRANSLATE_URL=http://localhost:8000 npm run dev`. `PORT`, `NUM_BEAMS` and
`TORCH_NUM_THREADS` can be set in the environment. Behind a Cloudflare Tunnel the rate limit uses the
`CF-Connecting-IP` header (`CLIENT_IP_HEADER`, set by the script).

Manual steps, if you prefer:

```bash
uv venv --python 3.11 .venv && uv pip install --python .venv -r requirements.txt
.venv/bin/python -m app.download_models
HF_HUB_OFFLINE=1 .venv/bin/uvicorn app.main:app --port 8000 --no-access-log
```

## Tests

The tests use a fake translator (no torch, no model download), so they run in well under a second:

```bash
uv venv --python 3.11 .venv-test && uv pip install --python .venv-test -r requirements-dev.txt
.venv-test/bin/python -m pytest
```

## Deploy

Hugging Face Docker Spaces now need PRO ($9/month); an Oracle Cloud Always Free VM (2 OCPU / 12 GB) is the
free always-on option. For now it runs locally for demos. See "Deploy the translation server" in the main [README](../README.md#deploy-the-translation-server).
