# Branchcraft — No-Code Visual Branching Story & Mini RPG Studio

**Branchcraft** is a full-stack, data-driven platform where creators design interactive text-based branching adventures and Mini RPGs without writing a single line of code—and play them instantly inside the same web application.

No story logic is hardcoded. Every scene, choice, condition, effect, character stat, and ending statistic is stored dynamically in PostgreSQL and executed at runtime by a general-purpose Java rule engine and graph validator.

---

## Core Capabilities

- **Author Studio (Visual Editor):** Drag-and-drop React Flow canvas with color-coded scene nodes (`START`, `NORMAL`, `ENDING`), visual edge connections, MiniMap, and a right-hand No-Code Inspector to configure story stats, inventory, conditions, and effects via dropdowns.
- **Real-Time Graph Validator (`O(V + E)`):** Validates live unsaved drafts or saved stories on the backend to catch structural errors, unreachable scenes, dead ends, and inescapable trap cycles—highlighting offending nodes directly on the canvas.
- **Story Player (Interactive RPG Runtime):** Atmospheric reading experience featuring a sticky character HUD (`HP / maxHp`, `Gold`, custom stats, and inventory), locked choices displayed with explicit unmet reasons, collapsible path history, `localStorage` session persistence across page reloads, automatic `DEFEATED` handling (`HP <= 0`), and live ending analytics (*"X% of players reached this ending"*).
- **Seeded Sample Adventure:** Automatically seeds **"Kuzgun Kalesi'nin Külleri"** (9 scenes, 18 conditional/effect choices, valid exploration loop, fatal trap, and 3 distinct endings) on first startup when the database is empty.
- **Theme & Internationalization:** Instant Dark/Light mode (including React Flow canvas & MiniMap) and full Turkish/English (`TR`/`EN`) UI + backend `Accept-Language` support.

---

## Architecture & Engineering Decisions

### 1. Hybrid Relational + PostgreSQL `JSONB` Data Model
We deliberately combined relational graph integrity with `JSONB` flexibility:
- **Relational Topology (`stories`, `story_nodes`, `story_edges`, `play_sessions`):** Enforces foreign keys (`ON DELETE CASCADE`), preserves editor `(posX, posY)` coordinates, enables single-query graph loading (`JOIN FETCH`), and powers fast SQL `COUNT` aggregations on `reached_ending_node_id`.
- **Dynamic Payloads (`JSONB` via Hibernate 6 `@JdbcTypeCode(SqlTypes.JSON)`):** `conditions`, `effects`, `stats`, `inventory`, and `visited_path` are stored as typed `JSONB` columns, eliminating multi-table `JOIN` / N+1 explosions and allowing new rule operators without schema migrations.
- **UUID-Preserving Graph Saves:** Saving a graph performs an atomic upsert-and-prune by UUID so existing ending nodes retain their IDs and historical ending percentages remain intact.

### 2. Data-Driven Mini RPG Rule Engine (`RuleEngineService`)
Designed as a pure, stateless Java service evaluated both for UI rendering and server-side security enforcement:
- **Flat Condition Schema:** Numeric stat comparisons (`>=`, `<=`, `==`) and inventory checks (`HAS_ITEM`, `LACKS_ITEM`) combined with `AND` logic:
  ```json
  { "key": "gold", "operator": ">=", "value": 20 }
  { "key": "pasli_anahtar", "operator": "HAS_ITEM" }
  ```
- **Flat Effect Schema:** Stat mutations (`ADD`, `SUBTRACT`, `SET`) with `0` floor clamping and `maxHp` ceiling clamping, plus inventory mutations (`ADD_ITEM` with deduplication, `REMOVE_ITEM`):
  ```json
  { "key": "hp", "operation": "SUBTRACT", "value": 25 }
  { "key": "gumus_tilsim", "operation": "ADD_ITEM" }
  ```
- **Defeat Rule:** If a story tracks `"hp"` and effects reduce it to `<= 0`, the session immediately transitions to `DEFEATED`.

### 3. `O(V + E)` Graph Validator (`GraphValidationService`)
In RPGs, exploration loops (e.g., *Courtyard <-> Guardhouse*) are valid as long as the player can still reach an ending. To avoid false positives while catching real soft-locks, validation runs in four linear-time stages:
1. **Structural Checks:** Verifies exactly one `START` node and at least one `ENDING` node (`MISSING_START`, `MULTIPLE_STARTS`, `MISSING_ENDING`).
2. **Unreachable Nodes (Forward BFS):** Traverses `source -> target` from `START`; any unvisited node is reported as `UNREACHABLE_NODE`.
3. **Dead Ends (Out-Degree):** Any non-`ENDING` node with `outDegree == 0` is reported as `DEAD_END`.
4. **Trap Cycles (Multi-Source Reverse BFS + Tarjan's SCC):** Runs a reverse BFS (`target -> source`) from all `ENDING` nodes to find `canReachEnding`. On the remaining subgraph (`V \ canReachEnding`), Tarjan's DFS computes Strongly Connected Components; any SCC with `size >= 2` or a self-loop is reported as `TRAP_CYCLE` with exact node IDs.

### 4. Security & Reliability Hardening
- **Server-Side Choice Authorization:** Locked choices and out-of-scene edges are re-verified on `POST /api/sessions/{id}/choose`; bypassed client requests are rejected with `HTTP 400`.
- **Cross-Story IDOR Protection:** `PUT /api/stories/{id}` verifies that client-supplied node/edge UUIDs do not belong to another story and rejects duplicate IDs.
- **Input Bounds & Safe Errors:** DTO `@Valid` / `@Size` constraints cap titles, narrative text, and graph size (500 nodes / 2000 edges); `GlobalExceptionHandler` masks internal stack traces; `SecurityHeadersFilter` sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Referrer-Policy`.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | Java 21 (JDK 25 compatible), Spring Boot 3.4.4, Spring Web, Spring Data JPA, Hibernate 6, Bean Validation, JUnit 5 |
| **Database** | PostgreSQL 16 (`postgres:16-alpine` via Docker Compose) |
| **Frontend** | React 18, TypeScript 5, Vite 6, React Flow (`@xyflow/react`), Lucide Icons |

---

## Project Structure

```text
branchcraft/
├── docker-compose.yml              # PostgreSQL 16 container (host port 5433 -> 5432)
├── backend/
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/branchcraft/
│       │   ├── config/             # CORS, SecurityHeadersFilter, StoryDataSeeder
│       │   ├── controller/         # StoryStudioController, PlaySessionController
│       │   ├── dto/                # studio/ & player/ request/response records
│       │   ├── entity/             # Story, StoryNode, StoryEdge, PlaySession
│       │   ├── exception/          # GlobalExceptionHandler & custom exceptions
│       │   ├── model/              # RuleCondition, RuleEffect, VisitedStep
│       │   ├── repository/         # Spring Data JPA repositories
│       │   └── service/            # StoryStudioService, PlaySessionService, rule/, validation/
│       └── test/java/com/branchcraft/
│           └── service/            # RuleEngineServiceTest & GraphValidationServiceTest
└── frontend/
    ├── package.json
    └── src/
        ├── api/client.ts           # Typed Fetch client with Accept-Language header
        ├── contexts/               # ThemeContext (Dark/Light), I18nContext (TR/EN)
        ├── components/             # StoryLobby, StoryPlayer, studio/ (React Flow Editor)
        ├── types/story.ts          # Shared DTO TypeScript interfaces
        └── utils/sessionStorage.ts # Browser session resume helpers
```

---

## REST API Overview

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` / `POST` | `/api/stories` | List all stories / Create a new story with starter `START -> ENDING` graph |
| `GET` / `PUT` / `DELETE` | `/api/stories/{id}` | Load full graph / Atomically save graph / Delete story |
| `GET` | `/api/stories/{id}/validate` | Run DFS/BFS validator on saved story |
| `POST` | `/api/stories/validate-draft` | Run DFS/BFS validator on unsaved React Flow draft |
| `POST` | `/api/sessions` | Start a new play session at the story's `START` node |
| `GET` | `/api/sessions/{id}` | Resume an existing session with current stats, choices, and path |
| `POST` | `/api/sessions/{id}/choose` | Validate & apply choice edge, update state, return ending analytics |

---

## Quickstart

### Prerequisites
- Docker Desktop, Java 21+, Maven 3.9+, Node.js 20+

### 1. Start PostgreSQL
```bash
docker compose up -d
```
*(Mapped to host port **5433** by default to avoid conflicts with local PostgreSQL installations on `5432`. Override via `DB_URL`, `DB_USER`, `DB_PASSWORD`.)*

### 2. Run Backend (`http://localhost:8080`)
```bash
cd backend
mvn spring-boot:run
```

### 3. Run Frontend (`http://localhost:5173`)
```bash
cd frontend
npm install
npm run dev
```

### 4. Run Tests & Production Build
```bash
cd backend && mvn test
cd ../frontend && npm run build
```
