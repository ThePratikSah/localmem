import type { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';
import { createItem, deleteItem, getItem, listItems, search, updateItem } from '../store/index.ts';

const reply = (value: unknown) => ({
  content: [{ type: 'text' as const, text: JSON.stringify(value) }],
});
const id = z.number().int().positive();
const fields = { title: z.string().min(1), content: z.string().min(1) };

export function registerTools(server: McpServer) {
  server.registerTool('save_memory', {
    description: 'Save a lasting fact, preference or decision about the user or their work. Search first to avoid duplicates.',
    inputSchema: z.object(fields),
  }, async ({ title, content }) => reply({ id: await createItem('memory', title, content) }));

  server.registerTool('search_memory', {
    description: 'Search saved memories and documents by meaning. Use before answering questions about the user or their projects.',
    inputSchema: z.object({ query: z.string().min(1), limit: z.number().int().min(1).max(20).default(5) }),
  }, async ({ query, limit }) => reply(await search(query, limit)));

  server.registerTool('get_memory', {
    description: 'Read one item in full by id.',
    inputSchema: z.object({ id }),
  }, async (args) => reply((await getItem(args.id)) ?? 'Not found'));

  server.registerTool('list_memories', {
    description: 'List the most recently updated items.',
    inputSchema: z.object({}),
  }, async () => reply(await listItems()));

  server.registerTool('update_memory', {
    description: 'Replace the title and content of an item when a fact has changed.',
    inputSchema: z.object({ id, ...fields }),
  }, async (args) => reply({ updated: await updateItem(args.id, args.title, args.content) }));

  server.registerTool('delete_memory', {
    description: 'Permanently delete an item. Only when the user asks.',
    inputSchema: z.object({ id }),
  }, async (args) => reply({ deleted: await deleteItem(args.id) }));
}
