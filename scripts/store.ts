import assert from 'node:assert/strict';
import { db } from '../src/db/index.ts';
import { createItem, deleteItem, search, updateItem } from '../src/store/index.ts';

async function show(label: string) {
  const results = await search('What do I like to drink?', 3);
  console.log(`\n${label}`);
  console.table(results.map(({ id, title, text, distance }) => ({ id, title, text, distance: distance.toFixed(3) })));
}

const drink = await createItem('memory', 'Drink', 'I drink filter coffee every morning.');
const work = await createItem('memory', 'Work', 'I build backend services in Node.js and Go.');
const tv = await createItem('memory', 'TV', 'I enjoy shows about tech startups.');
await show('After create');

assert.equal(await updateItem(drink, 'Drink', 'I now drink green tea every morning.'), true);
await show('After update');

assert.equal(await deleteItem(tv), true);
await show('After delete');

const { rows } = await db.query('SELECT COUNT(*)::int AS count FROM chunks WHERE item_id = $1', [tv]);
assert.equal(rows[0].count, 0);
console.log('\nPassed: no chunks left for the deleted item');

// Clean up, so repeated runs don't pile up test data.
await deleteItem(drink);
await deleteItem(work);
await db.end();