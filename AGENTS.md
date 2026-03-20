# AGENTS.md

## Cursor Cloud specific instructions

### Architecture
ezBookkeeping is a self-hosted personal finance app with a Go backend (Gin framework, port 8080) and a Vue 3 frontend (Vite dev server, port 8081). The frontend proxies API requests to the backend. SQLite3 is the default embedded database — no external DB service is needed.

### Prerequisites
- **Go 1.25+** must be installed at `/usr/local/go/bin` (the update script handles this). GCC is also required for CGO (SQLite3 driver).
- **Node.js 22+** and **npm** for the frontend.

### Running services for development
1. **Build and start the backend:**
   ```
   cd /workspace
   mkdir -p data storage log
   CGO_ENABLED=1 go build -o ezbookkeeping ezbookkeeping.go
   ./ezbookkeeping server run &
   ```
2. **Start the frontend dev server (hot-reload):**
   ```
   npm run serve
   ```
   The frontend is accessible at `http://localhost:8081` and proxies `/api`, `/mcp`, `/oauth2`, etc. to the backend at `localhost:8080`.

### Lint / Test / Build
| Task | Command |
|---|---|
| Backend lint | `go vet ./...` |
| Backend tests | `go test ./... -count=1` |
| Frontend lint | `npm run lint` (runs `vue-tsc --noEmit && eslint . --fix`) |
| Frontend tests | `npm run test` (Jest, ~38k tests) |
| Build backend binary | `CGO_ENABLED=1 go build -o ezbookkeeping ezbookkeeping.go` |
| Build frontend (prod) | `npm run build` |
| Full package | `./build.sh package` |

### Gotchas
- The Go binary requires CGO (`CGO_ENABLED=1`) because of the SQLite3 driver (`mattn/go-sqlite3`). A static build uses `-linkmode external -extldflags '-static'`.
- On first run, the backend auto-creates the SQLite database at `data/ezbookkeeping.db` and applies migrations (`auto_update_database = true` in `conf/ezbookkeeping.ini`).
- Config is at `conf/ezbookkeeping.ini`. Default settings use SQLite, local filesystem storage, and no mail/LLM/OAuth — no secrets needed for basic development.
- The Vite dev server's `manifest.json` console error is harmless (PWA manifest only applies in production builds).
