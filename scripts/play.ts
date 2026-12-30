import { embed } from '../src/embeddings/embed.ts';

const texts = [
  'Failed Kafka messages are retried three times',
  'My dog loves long walks',
  'Events that cannot be processed go to a dead letter queue',
  'I failed my exam and sent my mom a message',
  'ERR_4012 means the account opening request timed out',
  'ERR_4021 means the customer document failed validation',
];

function dot(a: Float32Array, b: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i] * b[i];
  return sum;
}

// const query = await embed('what happens when a message fails?', 'query');
// const query = await embed('how does our Kafka consumer handle processing errors?', 'query');
const query = await embed('ERR_4012', 'query');
for (const text of texts) {
  const vector = await embed(text, 'passage');
  console.log(dot(query, vector).toFixed(3), text);
}