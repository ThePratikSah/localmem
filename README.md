# UniMemory

A local, open-source memory for LLMs. Save facts and documents once, then search them by meaning from any MCP client.

- **Storage:** PostgreSQL with [pgvector](https://github.com/pgvector/pgvector)
- **Embeddings:** `bge-small-en-v1.5`, run on your machine with no API key
- **Interfaces:** an MCP server (stdio) and a small web UI (Fastify and EJS)
- **Migrations:** [goose](https://pressly.github.io/goose/) with plain SQL files

## Contents

1. [Prerequisites](#prerequisites)
2. [Setup](#setup)
3. [Database migrations](#database-migrations)
4. [Verify the store](#verify-the-store)
5. [Test with MCP Inspector](#test-with-mcp-inspector)
6. [Connect an MCP client](#connect-an-mcp-client)
7. [Web UI](#web-ui)
8. [Configuration](#configuration)
9. [Troubleshooting](#troubleshooting)

## Prerequisites

| Tool | Notes |
| --- | --- |
| Node.js 26.12.1 or later | Runs the `.ts` files directly, with no build step |
| PostgreSQL | Installed and running |
| pgvector | Must be installed for the **same** PostgreSQL version you run |
| goose | Applies the database migrations |

### PostgreSQL and pgvector

Any PostgreSQL installation works if it can load pgvector.

| Your setup | pgvector |
| --- | --- |
| macOS with [Postgres.app](https://postgresapp.com/extensions/) | Already included |
| macOS with Homebrew | `brew install pgvector` (supports only certain PostgreSQL versions) |
| Debian or Ubuntu | `sudo apt install postgresql-<version>-pgvector` |
| Windows or anything else | Follow the [pgvector install guide](https://github.com/pgvector/pgvector#installation) |

Postgres.app users also need its command line tools (`psql`, `createdb`) on the `PATH`:

```bash
sudo mkdir -p /etc/paths.d &&
echo /Applications/Postgres.app/Contents/Versions/latest/bin | sudo tee /etc/paths.d/postgresapp
```

Open a new terminal, then check with `which psql`.

### goose

```bash
brew install goose                                        # macOS
go install github.com/pressly/goose/v3/cmd/goose@latest   # any OS with Go
```

For other options, see the [goose installation guide](https://pressly.github.io/goose/installation/).

## Setup

Run all commands from the project root.

```bash
git clone <repository-url> unimemory
cd unimemory
npm install

createdb unimemory
```

Check that your server can see pgvector:

```bash
psql -d unimemory -c "SELECT name, default_version FROM pg_available_extensions WHERE name = 'vector'"
```

You should get one row. If you get none, pgvector is not installed for this PostgreSQL version.

The commands above assume your operating system user can connect to PostgreSQL on `localhost:5432` without a password, which is typical for Postgres.app. If yours needs a user, password or different port, pass them to `createdb` and `psql` (`-h`, `-p`, `-U`), and set `UNIMEMORY_DB`:

```bash
export UNIMEMORY_DB="postgresql://USER:PASSWORD@localhost:5432/unimemory"
```

The database user needs permission to create the `vector` extension, which usually means a superuser.

## Database migrations

Tell goose where the database is, then apply the migrations. Use the same connection details as `UNIMEMORY_DB`.

```bash
export GOOSE_DRIVER=postgres
export GOOSE_DBSTRING="postgres://localhost:5432/unimemory?sslmode=disable"
export GOOSE_MIGRATION_DIR=migrations

goose up
goose status
```

These variables last only for the current terminal session. Confirm the tables exist:

```bash
psql -d unimemory -c "\dt"
```

You should see `items`, `chunks` and `goose_db_version`.

| Command | What it does |
| --- | --- |
| `goose up` | Applies pending migrations |
| `goose status` | Shows which migrations are applied |
| `goose -s create <name> sql` | Creates a new numbered migration |
| `goose down` | Reverses the latest migration. **On the first migration this deletes all saved data** |

Don't edit a migration that has already been applied or shared. Add a new one.

## Verify the store

```bash
node scripts/store.ts
```

This creates, searches, updates and deletes test items, and ends with `Passed`. The first run downloads the embedding model, so it needs an internet connection and takes longer.

Also type-check the project:

```bash
npm run check
```

## Test with MCP Inspector

[MCP Inspector](https://modelcontextprotocol.io/docs/2026-07-28/tools/inspector) lets you call the server's tools without an LLM client.

```bash
npx @modelcontextprotocol/inspector node src/mcp.ts
```

It opens in your browser. Connect to the server, open the **Tools** tab and try:

1. `save_memory` with a title and content
2. `search_memory` with a question about what you saved
3. `list_memories` to find its id
4. `update_memory`, then `get_memory`
5. `delete_memory`

| Tool | Input |
| --- | --- |
| `save_memory` | `title`, `content` |
| `search_memory` | `query`, `limit` (optional, 1 to 20, default 5) |
| `get_memory` | `id` |
| `list_memories` | none |
| `update_memory` | `id`, `title`, `content` |
| `delete_memory` | `id` |

You can also run it entirely in the terminal:

```bash
npx @modelcontextprotocol/inspector --cli node src/mcp.ts --method tools/list

npx @modelcontextprotocol/inspector --cli node src/mcp.ts \
  --method tools/call --tool-name search_memory \
  --tool-arg query="what do I like to drink?"
```

If you use `UNIMEMORY_DB`, pass it to the server explicitly, since exported variables may not reach it:

```bash
npx @modelcontextprotocol/inspector -e UNIMEMORY_DB="$UNIMEMORY_DB" node src/mcp.ts
```

## Connect an MCP client

Use absolute paths. PostgreSQL must be running.

**Claude Desktop** (`claude_desktop_config.json`, opened from Settings → Developer):

```json
{
  "mcpServers": {
    "unimemory": {
      "command": "/absolute/path/to/node",
      "args": ["/absolute/path/to/unimemory/src/mcp.ts"],
      "env": {
        "UNIMEMORY_DB": "postgresql://localhost:5432/unimemory"
      }
    }
  }
}
```

Run `which node` (or `where node` on Windows) to find the Node path. Restart the app after editing.

**Claude Code:**

```bash
claude mcp add unimemory -- node /absolute/path/to/unimemory/src/mcp.ts
```

Other MCP clients need the same command and argument.

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `UNIMEMORY_DB` | `postgresql://localhost:5432/unimemory` | Database the app connects to |
| `UNIMEMORY_DIR` | `~/.unimemory` | Where the embedding model is cached |
| `GOOSE_DRIVER` | none | Set to `postgres` |
| `GOOSE_DBSTRING` | none | Database goose migrates |
| `GOOSE_MIGRATION_DIR` | current directory | Set to `migrations` |

## Troubleshooting

| Problem | What to check |
| --- | --- |
| `ECONNREFUSED` | PostgreSQL isn't running, or the port is wrong |
| `extension "vector" is not available` | pgvector is missing for this PostgreSQL version |
| `relation "items" does not exist` | Run `goose up` against the same database the app uses |
| `password authentication failed` | Set `UNIMEMORY_DB` and `GOOSE_DBSTRING` with your credentials |
| `database "unimemory" does not exist` | Run `createdb unimemory` |
| MCP client can't start the server | Use absolute paths for both `node` and `src/mcp.ts` |
| MCP connection breaks with JSON errors | Remove any `console.log` in MCP server code, since stdout carries the protocol. Use `console.error` |

## Project layout

```
.
├── README.md
├── migrations
│   └── 20261229225737_create_memory_tables.sql
├── package-lock.json
├── package.json
├── scripts
│   ├── play.ts
│   └── store.ts
├── src
│   ├── config
│   │   └── index.ts
│   ├── db
│   │   └── index.ts
│   ├── embeddings
│   │   ├── chunk.ts
│   │   └── embed.ts
│   ├── mcp
│   │   └── tools.ts
│   ├── mcp.ts
│   └── store
│       └── index.ts
└── tsconfig.json
```
