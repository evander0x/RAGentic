# RAGentic

> An **Agentic RAG** (Retrieval-Augmented Generation) system: ask questions in natural language and an AI agent retrieves from your documents with vector / hybrid search, then streams answers back in real time.

RAGentic pairs a **Pydantic AI** agent (backend) with a **Next.js** chat UI (frontend), backed by **PostgreSQL + pgvector**. It is built as a clean, modular, production-ready monorepo and runs entirely with Docker Compose.

## 📖 About This Project

> **RAGentic is built primarily as a learning resource for building real-world AI applications.**
> It is a small but complete reference implementation that walks through the core building blocks of an Agentic RAG system — from document ingestion to a streaming chat UI — so you can read the code, run it locally, and adapt the patterns to your own projects.

By reading and running this project, you will learn how to combine the following technical points:

- **Agentic RAG pattern** — let an LLM-driven agent *decide* when and how to retrieve, instead of a fixed retrieve-then-read pipeline.
- **Tool-calling agents** — define retrieval tools and let a **Pydantic AI** agent invoke them autonomously.
- **Vector & hybrid search** — semantic search with **pgvector** plus keyword signals, and how to fuse them.
- **Embedding & chunking pipeline** — extract text/tables/images from PDFs (**Docling**), chunk, embed, and store them in PostgreSQL.
- **Streaming responses** — push tokens to the browser in real time over **Server-Sent Events (SSE)**.
- **Pluggable LLM providers** — swap between **OpenAI** and **Qwen / DashScope** through one config surface.
- **Modern full-stack** — **FastAPI** backend + **Next.js (App Router)** + **Tailwind / shadcn-ui** frontend, with a typed API client.
- **Containerized monorepo** — orchestrate services with **Docker Compose** for one-command local runs and hot-reload dev.

---

## ✨ Features

- 🧠 **Agentic retrieval** — a Pydantic AI agent decides when to call vector / hybrid search tools.
- 🔍 **Hybrid search** — combine semantic (pgvector) and keyword signals.
- 📄 **PDF ingestion** — tables and images extracted via **Docling**.
- 💾 **PostgreSQL + pgvector** — document, chunk, vector and session storage.
- 🌊 **Streaming answers** — live responses over **Server-Sent Events (SSE)**.
- 💬 **Session memory** — multi-turn conversation context.
- 🐳 **One-command deploy** — `docker compose up`.
- 🔌 **Pluggable LLMs** — OpenAI or Alibaba **Qwen / DashScope** via a compatible endpoint.
- ⚡ **Hot-reload dev mode** — source mounted, no rebuild needed.

## 🛠 Tech Stack

| Layer | Technology |
|-------|-------------|
| Backend | **FastAPI**, **Pydantic AI**, **asyncpg**, **LangChain**, **Docling** |
| Vector DB | **PostgreSQL 17 + pgvector** |
| LLM / Embeddings | **OpenAI** or **Qwen / DashScope** (OpenAI-compatible) |
| Frontend | **Next.js 16 (App Router)**, **React 19**, **Tailwind CSS v4**, **shadcn/ui**, **Base UI** |
| Infra | **Docker Compose**, **uv**, **Redis 7** (optional, pre-wired) |

## 🚀 Quick Start

### Prerequisites

- Docker & Docker Compose
- An LLM API key (OpenAI **or** Alibaba DashScope / Qwen)

### 1. Clone

```bash
git clone https://github.com/evander0x/RAGentic.git
cd RAGentic
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env` and set your provider:

- **OpenAI** (default):
  ```bash
  LLM_PROVIDER=openai
  EMBEDDING_PROVIDER=openai
  OPENAI_API_KEY=sk-...
  ```
- **Qwen / DashScope**:
  ```bash
  LLM_PROVIDER=qwen
  EMBEDDING_PROVIDER=qwen
  DASHSCOPE_API_KEY=sk-...
  ```

> Note: `NEXT_PUBLIC_API_URL` is intentionally left empty. The browser uses the
> same-origin `/api` path, which Next.js proxies to the backend inside Docker.

### 3. Start

```bash
docker compose up -d --build
```

| Service | URL |
|---------|-----|
| Frontend (chat UI) | **http://localhost:3000** |
| Backend API docs | http://localhost:8058/docs |
| Health check | http://localhost:8058/health |

## 📚 Ingest Your Documents

Drop PDFs into `documents/` and run the ingestion pipeline:

```bash
docker compose exec api python -m ingestion.ingest --documents documents/
```

This extracts text/tables/images (Docling), chunks them, embeds them, and writes
everything into PostgreSQL + pgvector. Once ingested, ask questions in the UI.

> The 6 sample PDFs shipped in `documents/` are git-ignored and not part of the
> repository. Add your own documents before ingesting.

## 🔌 API Reference

Base URL: `http://localhost:8058` (or `/api` through the frontend proxy).

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/chat` | Single (non-streaming) chat reply |
| `POST` | `/chat/stream` | **Streaming** chat via SSE (used by the UI) |
| `POST` | `/search/vector` | Pure vector search |
| `POST` | `/search/hybrid` | Hybrid (vector + keyword) search |
| `GET`  | `/documents` | List ingested documents (paginated) |
| `GET`  | `/sessions/{session_id}` | Conversation history |
| `GET`  | `/health` | System status (DB / LLM) |

### Streaming example

```python
import requests, json

with requests.post(
    "http://localhost:8058/chat/stream",
    json={"message": "Summarize the key findings", "search_type": "hybrid"},
    stream=True,
) as r:
    for line in r.iter_lines():
        if line.startswith(b"data: "):
            evt = json.loads(line[6:])
            if evt.get("type") == "text":
                print(evt["content"], end="")
```

## 🏗 Project Structure

```
RAGentic/
├── backend/
│   ├── agent/            # FastAPI app + Pydantic AI agent
│   │   ├── api.py        # Routes, lifespan, CORS, SSE endpoints
│   │   ├── agent.py      # Agent definition + tool registration
│   │   ├── tools.py      # vector / hybrid / document retrieval tools
│   │   ├── db_utils.py   # asyncpg pool + DB operations
│   │   ├── providers.py  # LLM & embedding providers (OpenAI / Qwen)
│   │   ├── models.py     # Pydantic request/response models
│   │   └── prompts.py    # System prompts
│   ├── ingestion/        # Document pipeline
│   │   ├── ingest.py     # Extract → chunk → embed → store
│   │   ├── extract_files.py
│   │   └── chunker.py
│   ├── sql/schema.sql    # DB schema (with pgvector columns)
│   ├── tests/            # pytest suite
│   ├── pyproject.toml   # Python deps (uv)
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── app/          # App Router (layout, chat page)
│   │   ├── components/   # Chat UI + shadcn/ui primitives
│   │   ├── hooks/        # Client hooks
│   │   ├── lib/api.ts    # API client (fetch + SSE)
│   │   └── types/api.ts  # TypeScript types
│   ├── next.config.ts    # standalone output + /api proxy
│   └── Dockerfile
├── documents/            # Drop your PDFs here (git-ignored)
├── docker-compose.yml    # Production services
├── docker-compose.override.yml  # Dev hot-reload
├── .env.example
└── README.md
```

## 💻 Development (hot reload)

`docker-compose.override.yml` mounts source and runs the dev servers:

```bash
docker compose up -d        # uses override automatically
```

- `api` — source mounted, `uv` venv in a named volume, `--reload` on.
- `frontend` — source mounted, `node_modules` in a named volume (Linux-native), `npm run dev`.

## 🔧 Configuration

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_PORT` | Backend port | `8058` |
| `DB_*` | PostgreSQL connection | `postgres` / `5432` / `vector_db` |
| `LLM_PROVIDER` / `EMBEDDING_PROVIDER` | `openai` or `qwen` | `openai` |
| `OPENAI_API_KEY` | OpenAI key | – |
| `DASHSCOPE_API_KEY` | Qwen / DashScope key | – |
| `LLM_CHOICE` | Chat model | `gpt-4o-mini` |
| `EMBEDDING_MODEL` | Embedding model | `text-embedding-3-small` |
| `REDIS_URL` | Redis (optional) | `redis://redis:6379/0` |

See `.env.example` for the full list.

## 📄 License

[MIT](./LICENCE) © 2026 evander0x
