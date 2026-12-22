from app.ratelimit import RateLimiter
from app.text import MAX_SENTENCE_CHARS, join_translation, split_for_translation


def roundtrip(text):
    sentences, counts = split_for_translation(text)
    return sentences, join_translation(sentences, counts)


def test_splits_english_and_hindi_sentences():
    s, _ = split_for_translation("Take one tablet. Drink water! Ok? मुझे पानी चाहिए। धन्यवाद।")
    assert s == ["Take one tablet.", "Drink water!", "Ok?", "मुझे पानी चाहिए।", "धन्यवाद।"]


def test_keeps_lines_and_blank_lines():
    text = "CITY PHARMACY\n\nOpen 9 AM to 9 PM\nPlease wear a mask. Thank you."
    sentences, back = roundtrip(text)
    assert sentences == ["CITY PHARMACY", "Open 9 AM to 9 PM", "Please wear a mask.", "Thank you."]
    assert back == text


def test_does_not_split_decimals_or_times():
    s, _ = split_for_translation("Take 2.5 ml at 10.30 am daily.")
    assert s == ["Take 2.5 ml at 10.30 am daily."]


def test_cuts_very_long_sentences_at_word_boundaries():
    long = " ".join(["word"] * 300)
    s, counts = split_for_translation(long)
    assert len(s) > 1 and all(len(x) <= MAX_SENTENCE_CHARS for x in s)
    assert counts == [len(s)]
    assert " ".join(s) == long


def test_empty_text():
    assert split_for_translation("   ") == ([], [0])


def test_rate_limiter_window():
    now = [0.0]
    rl = RateLimiter(limit=2, window_seconds=60, clock=lambda: now[0])
    assert rl.allow("a") and rl.allow("a") and not rl.allow("a")
    now[0] = 59.9
    assert not rl.allow("a")
    now[0] = 60.0
    assert rl.allow("a")
