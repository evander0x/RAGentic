# RAGentic 项目架构与技术栈

> 本文档描述项目当前的**实际架构**（代码为准）。旧的 `README.md` 仍包含 Streamlit UI、旧目录结构等过时信息，以本文为准。

---

## 1. 项目概览

一个 **Agentic RAG（检索增强生成）** 系统：用户用自然语言提问，由 **Pydantic AI** 驱动的智能体结合 **PostgreSQL + pgvector** 中的文档向量做语义/混合检索，调用 LLM 生成答案，并通过 **SSE 流式** 实时返回。

整体为前后端分离的单体仓库（monorepo）：

```
浏览器 ──► Next.js 前端(3000) ──/api 反向代理──► FastAPI 后端(8058) ──► Pydantic AI Agent
                                                                      │
                                                                      ├─► 工具层：向量/混合检索、文档检索
                                                                      │        │
                                                                      │        ▼
                                                                      └─► PostgreSQL + pgvector（文档、分块、向量、会话）
```

---

## 2. 技术栈

### 后端 (`backend/`, Python 3.12)
| 类别 | 技术 | 用途 |
|------|------|------|
| Web 框架 | **FastAPI** | REST + SSE 流式接口 |
| Agent 框架 | **Pydantic AI** (`pydantic-ai`) | 智能体编排、工具调用、流式迭代 |
| 向量数据库 | **PostgreSQL 17 + pgvector** | 文档/分块存储与相似度检索（asyncpg 异步驱动） |
| 文档解析 | **Docling** | PDF 文本/表格/图片抽取 |
| 编排/嵌入 | **LangChain** 生态（`langchain`, `langchain-openai`, `langchain-experimental`） | 分块/嵌入辅助 |
| LLM / 嵌入 | **OpenAI 兼容 API**（默认 OpenAI；支持 **Qwen / 阿里 DashScope** 通过 `base_url` 切换） | 对话生成与 `text-embedding-3-small` 等向量化 |
| 缓存/消息（预留） | **Redis 7** | 已在 `docker-compose` 与依赖中配置，但**当前代码尚未接入**（预留作缓存/会话/队列） |
| 包管理 | **uv**（`uv sync --frozen`） | 依赖与虚拟环境 |
| 校验 | **Pydantic** 模型 | 请求/响应类型与校验 |
| 测试 | **pytest** + `pytest-asyncio` | 单元/集成测试 |

### 前端 (`frontend/`, TypeScript)
| 类别 | 技术 | 用途 |
|------|------|------|
| 框架 | **Next.js 16（App Router）**，`output: "standalone"` | 服务端渲染 + 独立运行镜像 |
| UI 库 | **React 19** | 组件化聊天界面 |
| 样式 | **Tailwind CSS v4** + **shadcn/ui** + **Base UI** (`@base-ui/react`) | 现代 UI 组件与样式 |
| 图标 | **lucide-react** | 图标 |
| 数据流 | 原生 `fetch` + **SSE**（Server-Sent Events） | 调用后端、解析流式事件 |
| 运行 | **Node 22 (Alpine)** | 容器运行时 |

> 说明：`README.md` 提到的 **Streamlit UI（`ui/` 服务）为遗留组件**，已不在当前 `docker-compose.yml` / `docker-compose.override.yml` 中（运行时会以 orphan 容器 `agent_ui` 形式残留，可安全删除）。当前活跃前端是上面的 Next.js 应用。

### 基础设施与部署
| 类别 | 技术 |
|------|------|
| 编排 | **Docker Compose**（多容器：`postgres` / `redis` / `api` / `frontend`） |
| 数据库 | PostgreSQL 17 + pgvector (`pgvector/pgvector:pg17`) |
| 构建 | 多阶段 Dockerfile：`backend` 基于 `python:3.12-slim` + uv；`frontend` 基于 `node:22-alpine` 多阶段构建 standalone |
| 配置区分 | `docker-compose.yml`（生产）+ `docker-compose.override.yml`（开发热重载、源码挂载） |

---

## 3. 目录结构（当前）

```
RAGentic/
├── backend/
│   ├── agent/
│   │   ├── agent.py         # Pydantic AI agent 定义 + 工具注册（vector/hybrid/get_document/list_documents）
│   │   ├── api.py           # FastAPI 应用：路由、lifespan、CORS(*)、SSE 流式端点
│   │   ├── db_utils.py      # asyncpg 连接池 + 全部 DB 操作（会话/消息/检索）
│   │   ├── models.py        # Pydantic 请求/响应模型
│   │   ├── prompts.py       # 系统提示词
│   │   ├── providers.py     # LLM 与 Embedding 提供方（OpenAI / Qwen 切换）
│   │   └── tools.py         # Agent 工具实现（向量/混合检索、文档检索）
│   ├── ingestion/
│   │   ├── chunker.py       # 文本分块策略
│   │   ├── extract_files.py # PDF 抽取（Docling）
│   │   └── ingest.py        # 入库流水线（抽取→分块→嵌入→写 PG）
│   ├── sql/schema.sql       # 数据库 schema（含 pgvector 向量列）
│   ├── tests/               # pytest 测试套件
│   ├── pyproject.toml      # Python 依赖（uv）
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── app/            # App Router：layout.tsx / page.tsx（聊天页）/ globals.css
│   │   ├── components/     # ChatInput、ChatMessage、ui/（shadcn 组件）
│   │   ├── hooks/          # 客户端 hooks
│   │   ├── lib/api.ts      # API 客户端（fetch + SSE 解析）
│   │   └── types/api.ts    # TypeScript 类型（ChatRequest/SSEEvent/HealthStatus/...）
│   ├── next.config.ts      # standalone 输出 + `/api` 服务端反向代理
│   ├── package.json
│   └── Dockerfile
├── documents/                # 待入库的源 PDF
├── docker-compose.yml        # 生产服务编排
├── docker-compose.override.yml # 开发覆盖（热重载、源码挂载）
├── .env                      # 环境变量（DB / LLM / 端口等）
└── README.md                 # 使用说明（部分内容已过时，见本节开头说明）
```

---

## 4. 核心数据流

### 4.1 文档入库（Ingestion Pipeline）
1. 将 PDF 放入 `documents/`。
2. 运行 `python -m ingestion.ingest --documents documents/`（`DocumentIngestionPipeline`）：
   - **Docling** 抽取文本/表格/图片；
   - **chunker** 切分为语义分块；
   - 通过 **OpenAI / Qwen 嵌入 API** 将分块向量化；
   - 写入 **PostgreSQL + pgvector**（文档表、分块表含 `vector` 列）。

### 4.2 问答（RAG 查询流）
1. 浏览器 → `http://localhost:3000`，用户提问。
2. 前端 `lib/api.ts` 以**同源** `/api` 调用（如 `/api/chat/stream`），由 `next.config.ts` 的 rewrite 在**服务端**代理到 `http://api:8058`。
3. FastAPI `/chat/stream` 创建/复用会话，驱动 **Pydantic AI Agent**：
   - Agent 按需调用工具：`vector_search` / `hybrid_search` / `get_document` / `list_documents`；
   - 工具在 `db_utils` 中执行 pgvector SQL 检索，返回相关分块；
   - 结合 `system_prompt` 与近期会话上下文，由 LLM 生成答案。
4. 结果以 **SSE** 事件流（`session` → `text`(增量) → `tools` → `end`）实时推回前端，逐字渲染。
5. 用户/助手消息落库（`add_message`），供后续上下文复用。

### 4.3 会话与上下文
- 每次请求携带可选 `session_id`；无则新建。
- 检索历史 `get_session_messages` 拼接为简短上下文，注入 prompt，实现多轮记忆。

---

## 5. 服务与端口

| 服务 | 容器名 | 端口映射 | 说明 |
|------|---------|----------|------|
| postgres | `postgres_pgvector` | `6543:5432` | PostgreSQL + pgvector（宿主 6543） |
| redis | `agent_redis` | `6379:6379` | 预留，当前未接入业务 |
| api | `agent_api` | `8058:8058` | FastAPI 后端（宿主可直接访问文档/健康检查） |
| frontend | `agent_frontend` | `3000:3000` | Next.js 前端（用户入口） |

> **前端访问入口：`http://localhost:3000`**
> 前端通过 `/api/*` 代理访问后端，不直接暴露 `api` 容器名（该主机名仅在 Docker 网络内可达）。

---

## 6. 环境变量（`.env` 关键项）

| 变量 | 说明 | 示例/默认 |
|------|------|-----------|
| `APP_HOST` / `APP_PORT` | 后端监听地址/端口 | `0.0.0.0` / `8058` |
| `API_URL` | 后端内网地址（容器内） | `http://api:8058` |
| `DB_HOST` / `DB_PORT` / `DB_NAME` / `DB_USER` / `DB_PASSWORD` | PostgreSQL 连接 | `postgres` / `5432` / `vector_db` / `postgres` / `postgres` |
| `OPENAI_API_KEY` | OpenAI Key（默认提供方） | 必填 |
| `LLM_CHOICE` | 对话模型 | `gpt-4o-mini` |
| `EMBEDDING_MODEL` | 嵌入模型 | `text-embedding-3-small` |
| `LLM_PROVIDER` / `EMBEDDING_PROVIDER` | `openai` 或 `qwen` | `openai` |
| `DASHSCOPE_API_KEY` / `QWEN_BASE_URL` / `QWEN_EMBEDDING_MODEL` | 切换 Qwen 时使用 | 阿里 DashScope 兼容端点 |
| `NEXT_PUBLIC_API_URL` | 前端 API 基址 | 默认**留空**（`.env.example` 已注释），走同源 `/api` 代理，避免浏览器无法解析 `api` 容器名 |

---

## 7. 开发模式（hot reload）

`docker-compose.override.yml` 在开发时叠加：
- `api`：挂载 `./backend:/app` + 命名卷 `.venv`，以 `--reload` 运行 uvicorn；
- `frontend`：挂载 `./frontend:/app` + 命名卷 `frontend_node_modules`（Linux 原生依赖，避免 macOS `node_modules` 进入容器），命令 `npm run dev`；
- 通过 `/api` 同源代理打通前后端，无需处理跨域。

---

## 8. API 要点（FastAPI，详见 `http://localhost:8058/docs`）

- `POST /chat` —— 非流式单轮对话
- `POST /chat/stream` —— SSE 流式对话（前端主用）
- `POST /search/vector` / `POST /search/hybrid` —— 向量/混合检索
- `GET /documents` —— 文档列表（分页）
- `GET /sessions/{session_id}` —— 会话历史
- `GET /health` —— 健康检查（含数据库/LLM 状态）

> 后端 `api.py` 已开启 CORS `allow_origins=["*"]`，因此也可从浏览器直接访问 `http://localhost:8058`。
