"""Which IndicTrans2 models Saathi uses. Revisions are pinned: the models run code from their
repos (trust_remote_code), so a pinned commit means that code can't change underneath us."""

# ai4bharat/indictrans2-*-dist-200M: MIT licence, gated (accept the terms on Hugging Face; access is automatic)
MODELS = {
    "en-indic": ("ai4bharat/indictrans2-en-indic-dist-200M", "2cfd0a20057756d756bf3e53528f492afc52f91a"),
    "indic-en": ("ai4bharat/indictrans2-indic-en-dist-200M", "d66a2122ad6d28184f3dc3797b652bd80ae3f65f"),
}

# Only what inference needs: safetensors weights, tokenizer files and the model code (not pytorch_model.bin)
ALLOW_PATTERNS = ["*.json", "*.py", "*.safetensors", "model.SRC", "model.TGT", "*.txt"]

# Saathi language codes → IndicTrans2 (FLORES-200) codes
LANG_CODES = {"en": "eng_Latn", "hi": "hin_Deva"}
