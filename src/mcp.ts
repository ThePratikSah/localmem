import { McpServer } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { registerTools } from './mcp/tools.ts';

serveStdio(() => {
  const server = new McpServer({ name: 'localmem', version: '0.1.0' });
  registerTools(server);
  return server;
});
