import type { Meaning } from './meaning';

export const MODEL_ID = 'Xenova/all-MiniLM-L6-v2';

/**
 * MiniLM in the browser: 23 MB, served from the same site as the page.
 * After it has loaded, nothing about a claim leaves the device.
 */
export async function loadMiniLM(base: string, onProgress: (pct: number) => void): Promise<Meaning> {
  const root = new URL(base, location.href).href; // module workers and imports would read a relative path from their own folder
  const { pipeline, env } = await import('@huggingface/transformers');
  env.allowRemoteModels = false;
  env.allowLocalModels = true;
  env.localModelPath = `${new URL(root).pathname}models/`; // a path, because the library skips the tokenizer when this is a full address
  if (env.backends.onnx.wasm) { env.backends.onnx.wasm.wasmPaths = `${root}ort/`; env.backends.onnx.wasm.numThreads = 1; }
  const f = await pipeline('feature-extraction', MODEL_ID, {
    dtype: 'q8', device: 'wasm',
    progress_callback: (p: { status: string; file?: string; progress?: number }) => { if (p.status === 'progress' && p.file?.endsWith('.onnx') && typeof p.progress === 'number') onProgress(p.progress); },
  });
  return { embed: async (texts) => (await f(texts, { pooling: 'mean', normalize: true })).tolist() as number[][] };
}
