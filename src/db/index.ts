import pg from 'pg';
import {
  DATABASE_URL,
  DB_ALLOW_EXIT_ON_IDLE,
  DB_MAX_LIFETIME_SECONDS,
  DB_POOL_MAX,
  DB_POOL_MIN,
} from '../config/index.ts';

export const db = new pg.Pool({
  connectionString: DATABASE_URL,
  allowExitOnIdle: DB_ALLOW_EXIT_ON_IDLE,
  maxLifetimeSeconds: DB_MAX_LIFETIME_SECONDS,
  min: DB_POOL_MIN,
  max: DB_POOL_MAX,
});

db.on('error', (error) => console.error(error));
