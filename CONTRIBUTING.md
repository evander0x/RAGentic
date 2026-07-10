# Contributing to RAGentic

Thanks for your interest in improving RAGentic! This project is primarily a
**learning resource for building Agentic RAG applications**, so contributions
that improve clarity, add examples, fix bugs, or extend the patterns are very
welcome.

This guide covers how to set up a local dev environment, the conventions we
follow, and how to submit your changes.

---

## 🧰 Prerequisites

- **Docker & Docker Compose** (recommended — runs the whole stack)
- **Python 3.11+** and **uv** (for backend-only work)
- **Node.js 20+** and **npm** (for frontend-only work)
- An LLM API key (OpenAI **or** Alibaba DashScope / Qwen)

---

## 🚀 Local Development

### Option A — Full stack with Docker (recommended)

```bash
# 1. Clone your fork
git clone https://github.com/<your-username>/RAGentic.git
cd RAGentic

# 2. Configure environment
cp .env.example .env
#   edit .env and set LLM_PROVIDER / API keys

# 3. Start with hot-reload (uses docker-compose.override.yml)
docker compose up -d

# 4. Ingest sample docs (optional)
docker compose exec api python -m ingestion.ingest --documents documents/
```

- Frontend: http://localhost:3000
- API docs:   http://localhost:8058/docs

### Option B — Backend only (uv)

```bash
cd backend
uv sync
uv run uvicorn agent.api:app --reload --port 8058
```

### Option C — Frontend only (npm)

```bash
cd frontend
npm install
npm run dev
# needs a running backend at NEXT_PUBLIC_API_URL (or use the /api proxy in Docker)
```

---

## 🌿 Branching

Create a feature branch from `main`:

```bash
git checkout -b feat/your-change      # new feature
git checkout -b fix/your-fix          # bug fix
git checkout -b docs/your-doc         # documentation
```

Keep PRs focused — one logical change per PR is easier to review.

---

## 💬 Commit Messages

We follow [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>: <short summary>
```

Common types: `feat`, `fix`, `docs`, `refactor`, `test`, `chore`.

Examples:

```
feat: add reranking step after hybrid search
fix: handle empty document list gracefully
docs: clarify NEXT_PUBLIC_API_URL usage
```

---

## ✅ Before You Submit a PR

- [ ] Code runs locally (`docker compose up -d` is healthy)
- [ ] Backend changes pass lint/tests if applicable (`uv run pytest` in `backend/`)
- [ ] Frontend changes build (`npm run build` in `frontend/`)
- [ ] `.env` is **not** committed (it is git-ignored)
- [ ] Docs / README updated if behavior changed

Then open a Pull Request against `main` with a clear description of:

1. **What** changed and **why**
2. **How** to verify it (steps / screenshots)

---

## 🐛 Reporting Issues

Open an issue and include:

- What you expected vs. what happened
- Steps to reproduce
- Your environment (OS, Docker version, LLM provider)
- Relevant logs (redact any API keys!)

---

## 📜 License

By contributing, you agree that your contributions will be licensed under the
[MIT License](./LICENCE). Please preserve the upstream attribution in
[`NOTICE`](./NOTICE).
