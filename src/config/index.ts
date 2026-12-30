import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

export const DATA_DIR = process.env.UNIMEMORY_DIR ?? join(import.meta.dirname, '..', '.unimemory');
mkdirSync(DATA_DIR, { recursive: true });

const parseBool = (value: string | undefined, fallback: boolean): boolean => {
  if (value === undefined || value.trim() === '') return fallback;
  const normalized = value.trim().toLowerCase();
  return normalized === 'true' || normalized === '1';
};

const parseIntEnv = (value: string | undefined, fallback: number): number => {
  if (value === undefined || value.trim() === '') return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
};

export const DATABASE_URL = process.env.UNIMEMORY_DB ?? 'postgresql://localhost:5432/localmemdb?sslmode=disable';
export const DB_ALLOW_EXIT_ON_IDLE = parseBool(process.env.DB_ALLOW_EXIT_ON_IDLE, true);
export const DB_MAX_LIFETIME_SECONDS = parseIntEnv(process.env.DB_MAX_LIFETIME_SECONDS, 0);
export const DB_POOL_MIN = parseIntEnv(process.env.DB_POOL_MIN, 5);
export const DB_POOL_MAX = parseIntEnv(process.env.DB_POOL_MAX, 20);
export const MODEL_DIR = join(DATA_DIR, 'models');
export const MODEL = 'Xenova/bge-small-en-v1.5';
export const DIMS = 384;