"""Download both models into the Hugging Face cache. Run at Docker build time so a cold start
doesn't re-download 2 GB. The models are gated: needs HF_TOKEN from an account that accepted their terms."""

from huggingface_hub import snapshot_download

from .models import ALLOW_PATTERNS, MODELS

if __name__ == "__main__":
    for name, (repo, revision) in MODELS.items():
        path = snapshot_download(repo, revision=revision, allow_patterns=ALLOW_PATTERNS)
        print(f"{name}: {repo}@{revision[:8]} → {path}")
