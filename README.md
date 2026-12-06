# Sturgeon

> Move a piece. Watch your own engine answer.

A chess GUI for a C++ UCI engine you compile yourself. Click-to-move board with live evaluation, replay of any Chess.com player's recent games, and a clocked Play vs Engine mode. React 18 on the front end, Express and TypeScript on the back end, chess.js as the single source of truth for game state.

[![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Node](https://img.shields.io/badge/Node-18%2B-5FA04E?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org)
[![Engine](https://img.shields.io/badge/Engine-C%2B%2B%20UCI-00599C?style=flat-square&logo=cplusplus&logoColor=white)](http://wbec-ridderkerk.nl/html/UCIProtocol.html)
[![Tests](https://img.shields.io/badge/Tests-72_in_12_files-brightgreen?style=flat-square)](#testing)

---

## Demo & Visual Preview

<p align="center">
  <!-- Drop the recording at docs/assets/demo.gif and this renders. -->
  <img src="docs/assets/demo.gif" alt="Screen recording of the three tabs: Board with live engine evaluation, Games replaying a Chess.com game, and Play vs Engine with clocks" width="100%">
  <br>
  <sub><b>Board tab: drag-free click-to-move, arrows to step through the eval, engine depth from the sidebar. Games tab: paste a Chess.com username and replay. Play tab: pick a color, a clock, and a depth, then get beaten by your own binary.</b></sub>
</p>

---

## The vision

Most browser chess apps either hide the engine behind a paid API or ask you to install Stockfish, a GUI, and three config files before you can see a score. And when you do get a board, the interesting part (what the engine thinks, move by move) is buried in a terminal.

Sturgeon keeps the engine local and puts the analysis on screen:

1. **Local engine, no service fees.** The backend spawns your UCI binary once, keeps it warm, and answers `POST /api/analysis` in one round trip. Depth is a slider, not a rebuild.
2. **Analysis you can walk through.** Every move gets a centipawn score and a principal variation, and the `EvalBar` and `MoveList` stay in sync as you arrow through the game. No re-running anything.
3. **A board that is actually playable.** Click a piece to see legal squares, promote by moving to the last rank, take back a pair of half-moves, and play with increment clocks against the engine at whatever strength you can stand.

---

## Architecture

```mermaid
flowchart TD
    subgraph Client ["Browser (React 18, CRA)"]
        UI["App.tsx: Board / Games / Play tabs"]
        HOOK["useChessGame: chess.js state, legal moves, PGN and FEN loading"]
        UI --> HOOK
    end

    subgraph Core ["Backend (Express, TypeScript, port 3001)"]
        API["routes/analysis.ts and routes/games.ts"]
        SVC["engine-service.ts: one long-lived engine, info lines folded into a result"]
        PARSE["chess-com/game-parser.ts: PGN to moves and FENs"]
        API --> SVC
        API --> PARSE
    end

    subgraph External ["Outside the repo"]
        ENG["C++ UCI engine binary (ENGINE_PATH)"]
        CC["api.chess.com/pub"]
    end

    HOOK -->|"POST /api/analysis {fen, depth}"| API
    SVC -->|"position fen / go depth"| ENG
    ENG -->|"info score pv nps / bestmove"| SVC
    API -->|"bestmove, evaluation, pv, nps"| UI
    API -->|"GET /api/games/:user/recent"| CC
    CC -->|"PGN"| PARSE
```

The front end never asks the backend to validate a move. chess.js decides legality and generates FENs locally, so the board stays responsive with or without the engine. The backend answers two questions only: what does the engine score this position, and what did this player recently play.

---

## Quick start

### Prerequisites

- Node.js 18+
- A built UCI engine binary. This repo does not include one. Set `ENGINE_PATH` in `backend/.env` to point at yours (for example `/home/micha/dev/chess_solver/build/chess_engine`).

### Backend

```bash
cd backend
npm install
npm run dev          # ts-node, listens on 3001
```

On startup it spawns the engine, sends `uci`, and waits for `uciok`. If the binary is missing or not executable the server exits with a logged error instead of serving a half-dead API.

### Frontend

```bash
cd frontend
npm install
PORT=3000 npm start
```

Open http://localhost:3000.

### Configuration

`backend/.env`

```env
NODE_ENV=development
PORT=3001
ENGINE_PATH=/home/micha/dev/chess_solver/build/chess_engine
CHESS_COM_API_BASE=https://api.chess.com/pub
```

`frontend/.env`

```env
REACT_APP_API_URL=http://localhost:3001/api
```

Note that `frontend/src/services/api.ts` currently defaults to `http://localhost:3001/api` in the constructor. If you deploy to another host, pass the base URL or update that default.

---

## Tabs

### Board

Click a piece to highlight its legal destinations, click a destination to move. R resets, F flips the view. The FEN field is editable and reloads the position on every keystroke. The sidebar holds the depth slider (1 to 20) and the live analysis: eval bar, best move in SAN, principal variation, node count, and nodes per second.

### Games

Enter a Chess.com username to list recent games as cards (players, result, time control, date). Open one and step through it with the arrow keys, `Home` and `End`, or by clicking a move. The board follows the move index.

### Play

Setup picks your color (white, black, or random), engine depth, and a time control (3+0, 5+3, 10+0, or untimed). During the game the engine replies through the same analysis endpoint, using `bestmove` as its move. Takeback undoes your move plus the engine's reply. Clocks tick for the side to move and add the increment on each move.

Keyboard shortcuts are global and scoped per tab: `←` `→` step moves, `Home` `End` jump to the start and end, `F` flips the board, `R` resets, `T` takes back.

---

## API

| Method | Path | Body or query | Returns |
|---|---|---|---|
| GET | `/health` | none | `{ status: "ok", timestamp }` |
| GET | `/api/analysis/status` | none | `{ ready, version }` |
| POST | `/api/analysis` | `{ fen, depth?, movetime? }` | `{ fen, depth, bestmove, evaluation, mate, pv, nodes, nps }` |
| GET | `/api/games/:username` | none | Chess.com player profile |
| GET | `/api/games/:username/recent` | `?limit=10` (max 50) | Recent games, each with a `parsed` field |
| POST | `/api/games/parse` | `{ pgn }` | `{ event, white, black, result, moves, positions }` |

```bash
curl -s localhost:3001/api/analysis \
  -H 'content-type: application/json' \
  -d '{"fen":"rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1","depth":15}'
```

`evaluation` is centipawns from White's point of view and is `null` when the engine reports a mate score, which arrives in `mate`. `bestmove` comes back in UCI form (`e2e4`, `e7e8q`); the front end converts to SAN.

---

## Testing

Backend uses Jest with ts-jest. Frontend uses react-scripts' Jest plus React Testing Library.

```bash
cd backend && npm test
cd frontend && npm test
```

72 tests in 12 files at the time of writing: game parser (7), `useChessGame` (17), `useKeyboardNav` (6), `useTheme` (5), EvalBar (7), Chessboard (6), MoveList (4), GameViewer (4), GameCard (4), Analysis (4), PlayBoard (5), and the Board tab integration test (3). The counts come from reading the suites; the badge above does not mean the suite was run in CI, because there is no CI config in this repo yet.

---

## Project layout

```
backend/src/
  engine/uci-wrapper.ts        spawn the binary, parse stdout, emit info and bestmove
  engine/engine-service.ts     analysis API over the wrapper, singleton instance
  chess-com/api-client.ts      Chess.com calls with a response cache
  chess-com/game-parser.ts     PGN to SAN moves plus one FEN per half-move
  routes/analysis.ts           POST /api/analysis, GET /api/analysis/status
  routes/games.ts              player, recent games, PGN parse
  server.ts                    Express app, engine init, graceful shutdown

frontend/src/
  hooks/useChessGame.ts        chess.js wrapper: fen, history, positions, legalMoves, takeback
  hooks/useTheme.ts            dark/light, persisted to localStorage
  hooks/useKeyboardNav.ts      global shortcuts, per-tab enabling
  components/Chessboard.tsx    pure display: fen, selection, legal squares, last move, flipped
  components/Analysis.tsx      eval bar, SAN best move, PV, nps
  components/GameViewer.tsx    game list and replay
  components/PlayBoard.tsx     setup screen, clocks, engine replies, takeback
  styles/theme.css             CSS custom properties for both themes
```

Design notes and the implementation plan that produced the current front end live in `docs/superpowers/specs/` and `docs/superpowers/plans/`.

---

## Deployment

`DEPLOYMENT.md` has Dockerfiles for both services, a `docker-compose.yml`, nginx configs, and notes for Heroku and EC2. The shape is always the same: bake the engine binary into the backend image, set `ENGINE_PATH` to that path, serve the frontend build from nginx, and proxy `/api` to the backend.

## License

MIT.
