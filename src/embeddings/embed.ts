import { env, pipeline } from '@huggingface/transformers';
import type { FeatureExtractionPipeline } from '@huggingface/transformers';
import { MODEL, MODEL_DIR } from '../config/index.ts';

env.cacheDir = MODEL_DIR;
const QUERY_PREFIX = 'Represent this sentence for searching relevant passages: ';
let extractor: Promise<FeatureExtractionPipeline> | undefined;

export async function embed(text: string, kind: 'query' | 'passage'): Promise<Float32Array> {
  extractor ??= pipeline('feature-extraction', MODEL, { dtype: 'q8' });
  const run = await extractor;
  const input = kind === 'query' ? QUERY_PREFIX + text : text;
  const output = await run(input, { pooling: 'cls', normalize: true });
  return new Float32Array(output.data as Float32Array);
}