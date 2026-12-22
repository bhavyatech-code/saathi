"""IndicTrans2 translation, CPU only. torch/transformers are imported inside load() so the API and its
tests can run without them (tests use a fake translator)."""

import os

from .models import LANG_CODES, MODELS
from .text import join_translation, split_for_translation


class IndicTrans2Translator:
    def __init__(self, num_beams: int | None = None, batch_size: int = 8):
        # 2 beams: same output as the model card's 5 on our test sentences, ~35% faster on long text (see README)
        self.num_beams = num_beams or int(os.environ.get("NUM_BEAMS", "2"))
        self.batch_size = batch_size
        self.loaded = False

    def load(self) -> None:
        import torch
        from IndicTransToolkit.processor import IndicProcessor
        from transformers import AutoModelForSeq2SeqLM, AutoTokenizer

        # In a container os.cpu_count() reports the host's cores, not the Space's 2-CPU quota, and
        # oversubscribing threads makes generation much slower. The Dockerfile sets TORCH_NUM_THREADS=2.
        torch.set_num_threads(int(os.environ.get("TORCH_NUM_THREADS", os.cpu_count() or 1)))
        self._torch = torch
        self._processor = IndicProcessor(inference=True)
        self._models = {}
        for name, (repo, revision) in MODELS.items():
            tokenizer = AutoTokenizer.from_pretrained(repo, revision=revision, trust_remote_code=True)
            model = AutoModelForSeq2SeqLM.from_pretrained(repo, revision=revision, trust_remote_code=True)
            model.eval()
            self._models[name] = (tokenizer, model)
        self.loaded = True

    def _translate_sentences(self, sentences: list[str], src: str, tgt: str) -> list[str]:
        tokenizer, model = self._models["en-indic" if src == "en" else "indic-en"]
        src_code, tgt_code = LANG_CODES[src], LANG_CODES[tgt]
        out: list[str] = []
        for i in range(0, len(sentences), self.batch_size):
            batch = self._processor.preprocess_batch(sentences[i : i + self.batch_size], src_lang=src_code, tgt_lang=tgt_code)
            inputs = tokenizer(batch, truncation=True, padding="longest", return_tensors="pt", return_attention_mask=True)
            with self._torch.inference_mode():
                tokens = model.generate(**inputs, use_cache=True, min_length=0, max_length=256, num_beams=self.num_beams, num_return_sequences=1)
            decoded = tokenizer.batch_decode(tokens, skip_special_tokens=True, clean_up_tokenization_spaces=True)
            out.extend(self._processor.postprocess_batch(decoded, lang=tgt_code))
        return out

    def translate(self, text: str, source: str, target: str) -> str:
        sentences, counts = split_for_translation(text)
        if not sentences:
            return ""
        return join_translation(self._translate_sentences(sentences, source, target), counts)
