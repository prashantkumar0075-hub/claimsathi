import preact from '@preact/preset-vite';
import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';

/** Serves the ONNX runtime, the PDF worker and the text recogniser from this site, so no other host is needed. */
const vendor = (): Plugin => ({
  name: 'vendor',
  buildStart() {
    const copy = (from: string, to: string) => { if (existsSync(from)) { mkdirSync(to.slice(0, to.lastIndexOf('/')), { recursive: true }); cpSync(from, to); } };
    for (const f of ['ort-wasm-simd-threaded.asyncify.mjs', 'ort-wasm-simd-threaded.asyncify.wasm', 'ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm']) copy(`node_modules/onnxruntime-web/dist/${f}`, `public/ort/${f}`);
    copy('node_modules/tesseract.js/dist/worker.min.js', 'public/ocr/worker.min.js');
    for (const f of ['tesseract-core-simd-lstm.wasm.js', 'tesseract-core-lstm.wasm.js', 'tesseract-core-relaxedsimd-lstm.wasm.js']) copy(`node_modules/tesseract.js-core/${f}`, `public/ocr/${f}`);
    copy('node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz', 'public/ocr/eng.traineddata.gz');
  },
});

export default defineConfig({ base: './', plugins: [preact(), vendor()], build: { target: 'es2022', chunkSizeWarningLimit: 1200 }, worker: { format: 'es' } });
