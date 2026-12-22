import pytest
from fastapi.testclient import TestClient

from app.main import create_app
from app.ratelimit import RateLimiter


class FakeTranslator:
    """Stands in for IndicTrans2 so tests run in milliseconds without torch or model downloads."""

    def __init__(self):
        self.loaded = False
        self.calls = []
        self.fail = False

    def load(self):
        self.loaded = True

    def translate(self, text, source, target):
        self.calls.append((text, source, target))
        if self.fail:
            raise RuntimeError(f"model crashed while translating: {text}")
        return f"[{target}] {text}"


@pytest.fixture
def fake():
    return FakeTranslator()


@pytest.fixture
def client(fake):
    with TestClient(create_app(fake, RateLimiter(limit=3))) as c:  # `with` runs startup (model load)
        yield c
