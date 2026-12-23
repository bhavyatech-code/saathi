"""Saathi translation API: Hindi ↔ English with IndicTrans2.

Privacy: the text users send is translated in memory and never logged or stored. Nothing in this
file logs request bodies, and errors are logged by type only.
"""

import logging
import os
from contextlib import asynccontextmanager
from typing import Literal, Protocol

from fastapi import FastAPI, HTTPException, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, model_validator

from .ratelimit import RateLimiter

log = logging.getLogger("saathi")
logging.basicConfig(level=logging.INFO)

MAX_CHARS = 2000
RATE_LIMIT_PER_MINUTE = int(os.environ.get("RATE_LIMIT_PER_MINUTE", "20"))
ALLOWED_ORIGINS = os.environ.get("ALLOWED_ORIGINS", "https://saathi-nine-sigma.vercel.app").split(",")
LOCALHOST_ORIGINS = r"^http://(localhost|127\.0\.0\.1)(:\d+)?$"


class Translator(Protocol):
    loaded: bool
    def load(self) -> None: ...
    def translate(self, text: str, source: str, target: str) -> str: ...


class TranslateIn(BaseModel):
    text: str
    source: Literal["en", "hi"]
    target: Literal["en", "hi"]

    @model_validator(mode="after")
    def check(self):
        if self.source == self.target:
            raise ValueError("source and target must differ")
        if not self.text.strip():
            raise ValueError("text is empty")
        return self


class TranslateOut(BaseModel):
    translation: str


CLIENT_IP_HEADER = os.environ.get("CLIENT_IP_HEADER", "").strip().lower()


def client_ip(request: Request) -> str:
    # Behind a Cloudflare Tunnel, run-local.sh sets CLIENT_IP_HEADER=cf-connecting-ip: Cloudflare
    # sets it to the real visitor, while every tunnelled request arrives from 127.0.0.1.
    if CLIENT_IP_HEADER and (ip := request.headers.get(CLIENT_IP_HEADER, "").strip()):
        return ip
    # Hugging Face Spaces sit behind a proxy that sets X-Forwarded-For; the first entry is the client.
    forwarded = request.headers.get("x-forwarded-for", "")
    return forwarded.split(",")[0].strip() or (request.client.host if request.client else "unknown")


def create_app(translator: Translator | None = None, rate_limiter: RateLimiter | None = None) -> FastAPI:
    if translator is None:
        from .translator import IndicTrans2Translator
        translator = IndicTrans2Translator()
    limiter = rate_limiter or RateLimiter(RATE_LIMIT_PER_MINUTE)

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        if not translator.loaded:
            log.info("loading translation models…")
            await run_in_threadpool(translator.load)  # once, at startup
            log.info("models loaded")
        yield

    app = FastAPI(title="Saathi translation API", lifespan=lifespan, docs_url=None, redoc_url=None)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[o.strip() for o in ALLOWED_ORIGINS if o.strip()],
        allow_origin_regex=LOCALHOST_ORIGINS,
        allow_methods=["GET", "POST"],
        allow_headers=["Content-Type"],
        max_age=3600,
    )

    @app.get("/health")
    def health():
        return {"status": "ok", "models_loaded": translator.loaded}

    @app.post("/translate", response_model=TranslateOut)
    async def translate(body: TranslateIn, request: Request):
        if len(body.text) > MAX_CHARS:
            raise HTTPException(413, f"text longer than {MAX_CHARS} characters")
        if not limiter.allow(client_ip(request)):
            raise HTTPException(429, "too many requests, try again in a minute")
        try:
            translation = await run_in_threadpool(translator.translate, body.text, body.source, body.target)
        except Exception as e:  # never log the text or the message (it could contain the text)
            log.error("translation failed: %s", type(e).__name__)
            raise HTTPException(500, "translation failed") from None
        return TranslateOut(translation=translation)

    return app


# `uvicorn app.main:app` loads the real models at startup; tests call create_app() with a fake translator.
# (Creating the app imports no torch: IndicTrans2Translator only imports it in load().)
app = create_app()
