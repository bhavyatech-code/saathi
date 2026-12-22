# Saathi translation API for a Hugging Face Docker Space (free "CPU basic": 2 vCPU, 16 GB RAM).
FROM python:3.11-slim

# Spaces run containers as user 1000
RUN useradd -m -u 1000 user
ENV HOME=/home/user \
    HF_HOME=/home/user/hf \
    PYTHONUNBUFFERED=1 \
    TORCH_NUM_THREADS=2 \
    NUM_BEAMS=2 \
    PIP_NO_CACHE_DIR=1
WORKDIR /home/user/app

# CPU-only torch (much smaller than the default CUDA build)
COPY requirements.txt .
RUN pip install --extra-index-url https://download.pytorch.org/whl/cpu -r requirements.txt

USER user

# Bake both models into the image so a cold start (after the Space sleeps) loads from disk
# instead of re-downloading 2 GB. The models are gated: the Space needs an HF_TOKEN secret
# from an account that accepted their terms. Hugging Face passes secrets to the build like this.
COPY --chown=user app/__init__.py app/models.py app/download_models.py app/
RUN --mount=type=secret,id=HF_TOKEN,mode=0444,required=true \
    HF_TOKEN=$(cat /run/secrets/HF_TOKEN) python -m app.download_models

COPY --chown=user app app
# Never reach the network for models at runtime
ENV HF_HUB_OFFLINE=1

EXPOSE 7860
# --no-access-log: don't even log request lines (IPs); request bodies are never logged anywhere
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "7860", "--no-access-log"]
