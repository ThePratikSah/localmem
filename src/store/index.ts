import type { PoolClient } from 'pg';
import { chunk } from '../embeddings/chunk.ts';
import { db } from '../db/index.ts';
import { embed } from '../embeddings/embed.ts';

export type Kind = 'memory' | 'document';

// pgvector accepts a vector as text: '[0.1,0.2,...]'
const toVector = (v: Float32Array) => JSON.stringify(Array.from(v));

// A transaction must stay on one connection.
async function transaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await db.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch (rollbackError) {
      console.error('Rollback failed:', rollbackError);
    }
    throw error;
  } finally {
    client.release();
  }
}

// Embedding is slow and async, so do it before the transaction.
async function prepareChunks(title: string, content: string) {
  const prepared: { text: string; vector: Float32Array }[] = [];
  for (const text of chunk(content)) {
    prepared.push({ text, vector: await embed(`${title}\n${text}`, 'passage') });
  }
  return prepared;
}

async function insertChunks(client: PoolClient, itemId: number, prepared: { text: string; vector: Float32Array }[]) {
  if (prepared.length === 0) return;
  await client.query(
    `
      INSERT INTO chunks (item_id, text, embedding)
      SELECT $1, t.text, t.embedding::vector
      FROM UNNEST($2::text[], $3::text[]) AS t(text, embedding)
    `,
    [itemId, prepared.map((p) => p.text), prepared.map((p) => toVector(p.vector))],
  );
}

export async function createItem(kind: Kind, title: string, content: string) {
  const prepared = await prepareChunks(title, content);
  return transaction(async (client) => {
    const { rows } = await client.query(
      'INSERT INTO items (kind, title, content) VALUES ($1, $2, $3) RETURNING id',
      [kind, title, content],
    );
    const id: number = rows[0].id;
    await insertChunks(client, id, prepared);
    return id;
  });
}

export async function updateItem(id: number, title: string, content: string) {
  const prepared = await prepareChunks(title, content);
  return transaction(async (client) => {
    const { rowCount } = await client.query(
      'UPDATE items SET title = $1, content = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3',
      [title, content, id],
    );
    if (!rowCount) return false;
    await client.query('DELETE FROM chunks WHERE item_id = $1', [id]);
    await insertChunks(client, id, prepared);
    return true;
  });
}

// ON DELETE CASCADE removes the chunks and their vectors.
export async function deleteItem(id: number) {
  const { rowCount } = await db.query('DELETE FROM items WHERE id = $1', [id]);
  return Boolean(rowCount);
}

export async function getItem(id: number) {
  const { rows } = await db.query('SELECT * FROM items WHERE id = $1', [id]);
  return rows[0];
}

export async function listItems(limit = 50) {
  const { rows } = await db.query('SELECT id, kind, title, updated_at FROM items ORDER BY updated_at DESC LIMIT $1', [limit]);
  return rows;
}

export async function search(query: string, limit = 5) {
  const vector = await embed(query, 'query');
  const { rows } = await db.query(
    `
      SELECT items.id, items.kind, items.title, chunks.text, chunks.embedding <=> $1 AS distance
      FROM chunks
      JOIN items ON items.id = chunks.item_id
      ORDER BY distance
      LIMIT $2
    `,
    [toVector(vector), limit],
  );
  return rows;
}