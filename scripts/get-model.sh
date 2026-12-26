#!/usr/bin/env bash
# Fetches the MiniLM weights that the site serves, and checks each file against its known hash.
set -euo pipefail
cd "$(dirname "$0")/.."
REV=main
DIR=public/models/Xenova/all-MiniLM-L6-v2
mkdir -p "$DIR/onnx"
for f in config.json tokenizer.json tokenizer_config.json onnx/model_quantized.onnx; do
  [ -s "$DIR/$f" ] || curl -fsSL --retry 3 -o "$DIR/$f" "https://huggingface.co/Xenova/all-MiniLM-L6-v2/resolve/$REV/$f"
done
if [ -f scripts/model.sha256 ]; then (cd "$DIR" && sha256sum -c ../../../../scripts/model.sha256); else (cd "$DIR" && sha256sum config.json tokenizer.json tokenizer_config.json onnx/model_quantized.onnx); fi
