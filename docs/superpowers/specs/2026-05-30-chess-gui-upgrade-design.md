# Chess GUI — Full Feature Upgrade Design

**Date:** 2026-05-30  
**Status:** Approved

---

## Overview

A full upgrade of the Chess GUI covering three areas: fixing broken core functionality (moves, game viewer), adding a Play vs Engine mode, and redesigning the UI with dark/light theming and keyboard shortcuts throughout.

---

## Architecture

### Frontend State: chess.js

Add `chess.js` as the single source of truth for game state on the frontend. A shared `useChessGame` hook wraps a `chess.js` instance and exposes:

- `fen` — current board position
- `history` — move history as SAN strings
- `positions` — array of FENs, one per half-move including the starting position (index 0 = start, index N = after move N)
- `legalMoves(square)` — legal destination squares for a given piece
- `status` — `playing | checkmate | stalemate | draw`
- `move(from, to, promotion?)` — dispatch a move; returns the SAN string on success, false if illegal
- `uciToSan(uci, fen)` — static helper: loads a temporary chess.js instance at `fen` and returns the SAN for the UCI move string (e.g. `"e2e4"` → `"e4"`, `"e7e8q"` → `"e8=Q"`)
- `loadPGN(pgn)` — load a full game; populates `history` and `positions`
- `reset()` — return to starting position
- `takeback()` — undo last two half-moves (your move + engine's response); restores it to your turn

The backend UCI engine is called only for depth analysis. No move validation goes through the backend. UCI-to-SAN conversion is handled entirely on the frontend via `chess.js`.

The backend is unchanged — no new endpoints.

---

## Component Structure

### New hooks

| File | Purpose |
|---|---|
| `hooks/useChessGame.ts` | chess.js wrapper — all game state and move dispatch |
| `hooks/useTheme.ts` | dark/light toggle, persisted to localStorage |
| `hooks/useKeyboardNav.ts` | global keyboard shortcuts, configurable per-tab |

### New components

| File | Purpose |
|---|---|
| `components/EvalBar.tsx` | Vertical bar showing centipawn eval; animates on change; handles mate scores |
| `components/MoveList.tsx` | Clickable move tokens; highlights current move; scrolls to active token |
| `components/PlayBoard.tsx` | Play vs Engine tab — setup screen and active game screen |
| `components/GameCard.tsx` | Individual game summary card in the games list |
| `styles/theme.css` | CSS custom properties for dark/light mode |

### Modified files

| File | Change |
|---|---|
| `components/Chessboard.tsx` | Gutted to pure display layer. Accepts `fen`, `legalSquares`, `lastMove`, `onMove`. No internal game state. |
| `components/Analysis.tsx` | Gains `EvalBar`, PV displayed in SAN (not UCI), best move in algebraic notation |
| `components/GameViewer.tsx` | Fully rewritten: board syncs to move index via FEN array from PGN load; game metadata shown; `MoveList` replaces raw move spans |
| `App.tsx` | Adds theme provider, third "Play" tab, keyboard shortcut wiring |

---

## Tab Designs

### Board Tab (Analysis)

Layout: eval bar (left of board) → board → analysis sidebar (right).

- **Eval bar** (`EvalBar`): vertical, white on top, black below, proportional to centipawn value. Displays numeric eval above bar.
- **Board**: `Chessboard` driven by `useChessGame`. Click-to-move with legal move dots. Selected piece highlighted.
- **Controls under board**: Reset (R), Flip (F) buttons with keyboard hint labels.
- **Sidebar cards**: Engine Depth slider · Evaluation (large number) · Best Move (SAN) · Principal Variation (SAN tokens) · FEN display (read-only, monospace) · Stats (nodes, NPS, depth).

### Games Tab (Game Viewer)

Layout: game list panel (left, 180px) → board + nav (center) → move list + analysis (right).

- **Game list**: fetches chess.com games by username; each `GameCard` shows both players, result, time control, date. Active game highlighted.
- **Board**: `Chessboard` fed the FEN at `moveIndex` from the loaded game's position array. Eval bar beside board.
- **Player labels**: above and below board with color indicator and username.
- **Nav controls**: |◀ ◀ [Move N/Total] ▶ ▶| ⇅(flip). Keyboard: ← → Home End, F=flip.
- **Move list** (`MoveList`): token-per-half-move, active token highlighted and scrolled into view. Clicking a token jumps to that position.
- **Mini engine panel**: shows eval + top line for current position.

### Play Tab (vs Engine)

**Pre-game setup screen** (centered card):
- Color picker: White / Black / Random (visual piece icons, border highlight on selected)
- Engine depth slider (1–20) with Easy/Medium/Hard labels
- Time control presets: 3+0 · 5+3 · 10+0 · ∞
- "Start Game" button

**Active game screen**:
- Eval bar + board + clocks (engine clock top, your clock bottom; active clock highlighted in accent color)
- Right panel: `MoveList` + Takeback / Resign / New Game buttons
- Engine moves automatically after you play; `useChessGame` handles the request to `/api/analysis` and applies the engine's best move
- Takeback removes the last two half-moves and cancels any pending engine request

---

## Theme System

`useTheme` returns `{ theme, toggleTheme }`. Theme is `'dark' | 'light'`, defaulting to `'dark'`. Persisted to `localStorage`.

`theme.css` defines CSS custom properties on `[data-theme="dark"]` and `[data-theme="light"]` applied to `<html>`. All component styles use these variables — no hardcoded colors outside `theme.css`.

Toggle button lives in the app header (top-right): "☀ Light" / "🌙 Dark".

**Dark palette**: `--bg-primary: #16213e`, `--bg-secondary: #1a1a2e`, `--bg-elevated: #0f3460`, `--border: #2d2d4e`, `--text-primary: white`, `--text-secondary: #ccc`, `--text-muted: #888`, `--accent: #667eea`, `--board-light: #779ab0`, `--board-dark: #4a7a96`

**Light palette**: `--bg-primary: #f5f5f5`, `--bg-secondary: white`, `--bg-elevated: #eef0f8`, `--border: #e5e5e5`, `--text-primary: #1a1a1a`, `--text-secondary: #444`, `--text-muted: #888`, `--accent: #667eea`, `--board-light: #f0d9b5`, `--board-dark: #b58863`

---

## Keyboard Shortcuts

| Key | Action | Active in |
|---|---|---|
| `←` | Previous move | Games tab, Play tab |
| `→` | Next move | Games tab, Play tab |
| `Home` | First move | Games tab |
| `End` | Last move | Games tab |
| `F` | Flip board | All tabs |
| `R` | Reset position | Board tab |
| `T` | Takeback | Play tab (active game) |

Shortcuts are disabled when focus is inside a text input.

---

## TDD Testing Plan

### Unit tests (co-located `*.test.ts`)

**`useChessGame`**
- Move dispatch updates FEN correctly
- Illegal move returns false and does not change state
- `loadPGN` populates history and positions array
- `takeback` removes last two half-moves
- Endgame detection: checkmate, stalemate, draw by insufficient material

**`useTheme`**
- Toggle switches between dark and light
- Persists to localStorage and rehydrates on mount
- Defaults to dark when no stored preference

**`useKeyboardNav`**
- `←` and `→` fire prev/next callbacks
- `Home` / `End` fire start/end callbacks
- `F` fires flip callback
- No-op when `event.target` is an input or textarea

**`EvalBar`**
- Renders correct proportions for +1.5 (white advantage)
- Renders correct proportions for -2.0 (black advantage)
- Shows "M3" label for mate-in-3
- Handles 0.0 (equal) as 50/50 split

**`MoveList`**
- Highlights token at `currentIndex`
- Calls `onSelect(index)` on token click
- Scrolls active token into view on `currentIndex` change

### Integration tests (React Testing Library)

**Board tab**
- Clicking a piece shows legal move dots on valid destination squares
- Clicking a highlighted square dispatches the move and updates the board
- Clicking an illegal square does nothing

**Games tab**
- Pressing `→` increments move index and updates board FEN
- Pressing `←` decrements move index
- Clicking a move token jumps board to that position
- Board displays correct position at each move index

**Play tab**
- Start Game transitions from setup screen to active board
- Engine responds with a move after you play
- Takeback button removes last two half-moves and re-renders board

**`uciToSan` helper**
- `uciToSan("e2e4", startFen)` returns `"e4"`
- `uciToSan("e7e8q", promotionFen)` returns `"e8=Q"`
- Returns `null` for an invalid UCI string

### Backend tests

- Existing analysis endpoint continues to return valid `AnalysisResult` shape

---

## Dependencies to Add

| Package | Where | Purpose |
|---|---|---|
| `chess.js` | frontend | Move generation, validation, FEN/PGN handling (ships its own TypeScript types) |

No other new dependencies. No backend package changes.

---

## Out of Scope

- WebSocket streaming analysis (can be added later as an upgrade to the REST polling)
- Opening book display
- Puzzle mode
- PGN export
- Sound effects
