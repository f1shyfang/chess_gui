# Chess GUI Full Upgrade — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade the chess GUI with working move interaction, a fixed game viewer, a Play vs Engine mode, dark/light theming, and keyboard shortcuts throughout.

**Architecture:** `chess.js` on the frontend is the single source of truth for game state via `useChessGame`. `Chessboard` becomes a pure display layer. The backend is unchanged — UCI engine serves analysis only; UCI→SAN conversion happens on the frontend via chess.js.

**Tech Stack:** React 18, TypeScript, chess.js v1.4, React Testing Library v13, CSS custom properties

---

## File Map

**New frontend files:**
- `src/setupTests.ts` — jest-dom import
- `src/hooks/useChessGame.ts` + `.test.ts` — chess.js wrapper
- `src/hooks/useTheme.ts` + `.test.ts` — dark/light toggle
- `src/hooks/useKeyboardNav.ts` + `.test.ts` — keyboard shortcuts
- `src/components/EvalBar.tsx` + `.test.tsx` — eval bar display
- `src/components/MoveList.tsx` + `.test.tsx` — clickable move tokens
- `src/components/GameCard.tsx` + `.test.tsx` — game summary card
- `src/components/PlayBoard.tsx` + `.test.tsx` — Play vs Engine tab
- `src/styles/theme.css` — CSS custom properties

**Modified frontend files:**
- `src/components/Chessboard.tsx` — pure display (no internal state)
- `src/styles/Chessboard.css` — CSS vars + legal-dot + last-move styles
- `src/components/Analysis.tsx` — EvalBar, SAN conversion
- `src/styles/Analysis.css` — CSS vars
- `src/components/GameViewer.tsx` — full rewrite, board syncs to move index
- `src/styles/GameViewer.css` — full redesign with CSS vars
- `src/App.tsx` — theme provider, Play tab, board interaction
- `src/styles/App.css` — CSS vars

**New backend files:**
- `jest.config.js` — ts-jest preset
- `src/chess-com/game-parser.test.ts` — PGN parser tests

---

## Task 1: Install dependencies and test setup

**Files:**
- Modify: `frontend/package.json`
- Create: `frontend/src/setupTests.ts`
- Create: `backend/jest.config.js`

- [ ] **Step 1: Install chess.js and testing libs in frontend**

```bash
cd /home/micha/dev/chess_gui/frontend
npm install chess.js@^1.4.0
npm install --save-dev @testing-library/react@^13.4.0 @testing-library/jest-dom@^5.17.0 @testing-library/user-event@^14.5.0
```

Expected: no errors, `chess.js` appears in `package.json` dependencies.

- [ ] **Step 2: Create frontend test setup file**

Create `frontend/src/setupTests.ts`:
```typescript
import '@testing-library/jest-dom';
```

- [ ] **Step 3: Verify CRA picks up setupTests**

In `frontend/package.json`, ensure a `jest` key points at it (CRA auto-discovers `src/setupTests.ts` so no config needed — skip if CRA version is 5.x).

Run:
```bash
cd /home/micha/dev/chess_gui/frontend
echo "test('placeholder', () => {})" > src/placeholder.test.ts
npm test -- --watchAll=false --testPathPattern=placeholder
rm src/placeholder.test.ts
```
Expected: `PASS` with 1 test.

- [ ] **Step 4: Create backend jest config**

Create `backend/jest.config.js`:
```javascript
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  testMatch: ['**/*.test.ts'],
};
```

- [ ] **Step 5: Verify backend jest runs**

```bash
cd /home/micha/dev/chess_gui/backend
echo "test('placeholder', () => {})" > src/placeholder.test.ts
npm test
rm src/placeholder.test.ts
```
Expected: `PASS` with 1 test.

- [ ] **Step 6: Commit**

```bash
git add frontend/package.json frontend/package-lock.json frontend/src/setupTests.ts backend/jest.config.js
git commit -m "chore: add chess.js, testing libs, and jest configs"
```

---

## Task 2: Theme system

**Files:**
- Create: `frontend/src/styles/theme.css`
- Create: `frontend/src/hooks/useTheme.ts`
- Create: `frontend/src/hooks/useTheme.test.ts`

- [ ] **Step 1: Write failing useTheme tests**

Create `frontend/src/hooks/useTheme.test.ts`:
```typescript
import { renderHook, act } from '@testing-library/react';
import { useTheme } from './useTheme';

beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
});

test('defaults to dark theme', () => {
  const { result } = renderHook(() => useTheme());
  expect(result.current.theme).toBe('dark');
});

test('toggleTheme switches to light', () => {
  const { result } = renderHook(() => useTheme());
  act(() => result.current.toggleTheme());
  expect(result.current.theme).toBe('light');
});

test('theme persists to localStorage', () => {
  const { result } = renderHook(() => useTheme());
  act(() => result.current.toggleTheme());
  expect(localStorage.getItem('chess-theme')).toBe('light');
});

test('rehydrates stored theme on mount', () => {
  localStorage.setItem('chess-theme', 'light');
  const { result } = renderHook(() => useTheme());
  expect(result.current.theme).toBe('light');
});

test('sets data-theme attribute on html element', () => {
  const { result } = renderHook(() => useTheme());
  expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  act(() => result.current.toggleTheme());
  expect(document.documentElement.getAttribute('data-theme')).toBe('light');
});
```

- [ ] **Step 2: Run tests — verify they fail**

```bash
cd /home/micha/dev/chess_gui/frontend
npm test -- --watchAll=false --testPathPattern=useTheme
```
Expected: `FAIL` — cannot find module `./useTheme`.

- [ ] **Step 3: Create theme CSS**

Create `frontend/src/styles/theme.css`:
```css
:root {
  --bg-primary: #16213e;
  --bg-secondary: #1a1a2e;
  --bg-elevated: #0f3460;
  --border: #2d2d4e;
  --text-primary: #ffffff;
  --text-secondary: #cccccc;
  --text-muted: #888888;
  --accent: #667eea;
  --accent-hover: #5568d3;
  --board-light: #779ab0;
  --board-dark: #4a7a96;
  --board-selected: #f6c90e;
  --board-legal: rgba(102, 126, 234, 0.45);
  --board-last-move: rgba(246, 201, 14, 0.4);
  --eval-white: #e0e0e0;
  --eval-black: #2d2d2d;
}

[data-theme="light"] {
  --bg-primary: #f5f5f5;
  --bg-secondary: #ffffff;
  --bg-elevated: #eef0f8;
  --border: #e5e5e5;
  --text-primary: #1a1a1a;
  --text-secondary: #444444;
  --text-muted: #888888;
  --accent: #667eea;
  --accent-hover: #5568d3;
  --board-light: #f0d9b5;
  --board-dark: #b58863;
  --board-selected: #f6c90e;
  --board-legal: rgba(102, 126, 234, 0.3);
  --board-last-move: rgba(246, 201, 14, 0.35);
  --eval-white: #e0e0e0;
  --eval-black: #2d2d2d;
}
```

- [ ] **Step 4: Create useTheme hook**

Create `frontend/src/hooks/useTheme.ts`:
```typescript
import { useState, useEffect } from 'react';

export type Theme = 'dark' | 'light';

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() => {
    return (localStorage.getItem('chess-theme') as Theme) || 'dark';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('chess-theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme(t => (t === 'dark' ? 'light' : 'dark'));

  return { theme, toggleTheme };
}
```

- [ ] **Step 5: Run tests — verify they pass**

```bash
cd /home/micha/dev/chess_gui/frontend
npm test -- --watchAll=false --testPathPattern=useTheme
```
Expected: `PASS` — 5 tests.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/styles/theme.css frontend/src/hooks/useTheme.ts frontend/src/hooks/useTheme.test.ts
git commit -m "feat: add theme system with dark/light CSS vars and useTheme hook"
```

---

## Task 3: useChessGame hook

**Files:**
- Create: `frontend/src/hooks/useChessGame.ts`
- Create: `frontend/src/hooks/useChessGame.test.ts`

- [ ] **Step 1: Write failing tests**

Create `frontend/src/hooks/useChessGame.test.ts`:
```typescript
import { renderHook, act } from '@testing-library/react';
import { useChessGame, uciToSan } from './useChessGame';

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

describe('useChessGame', () => {
  test('starts at initial position', () => {
    const { result } = renderHook(() => useChessGame());
    expect(result.current.fen).toBe(START_FEN);
    expect(result.current.history).toEqual([]);
    expect(result.current.positions).toEqual([START_FEN]);
    expect(result.current.status).toBe('playing');
    expect(result.current.turn).toBe('w');
  });

  test('move updates fen, history, and positions', () => {
    const { result } = renderHook(() => useChessGame());
    act(() => { result.current.move('e2', 'e4'); });
    expect(result.current.history).toEqual(['e4']);
    expect(result.current.positions).toHaveLength(2);
    expect(result.current.fen).not.toBe(START_FEN);
  });

  test('move returns SAN string on success', () => {
    const { result } = renderHook(() => useChessGame());
    let san: string | false = false;
    act(() => { san = result.current.move('e2', 'e4'); });
    expect(san).toBe('e4');
  });

  test('illegal move returns false and does not change state', () => {
    const { result } = renderHook(() => useChessGame());
    let san: string | false = 'x';
    act(() => { san = result.current.move('e2', 'e5'); });
    expect(san).toBe(false);
    expect(result.current.fen).toBe(START_FEN);
    expect(result.current.history).toEqual([]);
  });

  test('legalMoves returns destination squares', () => {
    const { result } = renderHook(() => useChessGame());
    const dests = result.current.legalMoves('e2');
    expect(dests).toContain('e3');
    expect(dests).toContain('e4');
    expect(dests).not.toContain('e5');
  });

  test('legalMoves returns empty for empty square', () => {
    const { result } = renderHook(() => useChessGame());
    expect(result.current.legalMoves('e4')).toEqual([]);
  });

  test('reset returns to starting position', () => {
    const { result } = renderHook(() => useChessGame());
    act(() => { result.current.move('e2', 'e4'); });
    act(() => { result.current.reset(); });
    expect(result.current.fen).toBe(START_FEN);
    expect(result.current.history).toEqual([]);
    expect(result.current.positions).toEqual([START_FEN]);
  });

  test('takeback removes last two half-moves', () => {
    const { result } = renderHook(() => useChessGame());
    act(() => { result.current.move('e2', 'e4'); });
    act(() => { result.current.move('e7', 'e5'); });
    act(() => { result.current.takeback(); });
    expect(result.current.history).toEqual([]);
    expect(result.current.fen).toBe(START_FEN);
    expect(result.current.positions).toHaveLength(1);
  });

  test('loadPGN populates history and positions', () => {
    const { result } = renderHook(() => useChessGame());
    act(() => { result.current.loadPGN('1. e4 e5 2. Nf3 Nc6'); });
    expect(result.current.history).toEqual(['e4', 'e5', 'Nf3', 'Nc6']);
    expect(result.current.positions).toHaveLength(5);
  });

  test('loadFEN loads a custom position', () => {
    const { result } = renderHook(() => useChessGame());
    const fen = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';
    act(() => { result.current.loadFEN(fen); });
    expect(result.current.fen).toBe(fen);
    expect(result.current.positions).toEqual([fen]);
  });

  test('detects checkmate (Fool\'s mate)', () => {
    const { result } = renderHook(() => useChessGame());
    act(() => { result.current.move('f2', 'f3'); });
    act(() => { result.current.move('e7', 'e5'); });
    act(() => { result.current.move('g2', 'g4'); });
    act(() => { result.current.move('d8', 'h4'); });
    expect(result.current.status).toBe('checkmate');
  });
});

describe('uciToSan', () => {
  test('converts pawn push', () => {
    expect(uciToSan('e2e4', START_FEN)).toBe('e4');
  });

  test('converts promotion', () => {
    const fen = '8/P7/8/8/8/8/8/4K1k1 w - - 0 1';
    expect(uciToSan('a7a8q', fen)).toBe('a8=Q');
  });

  test('returns null for illegal move', () => {
    expect(uciToSan('e2e5', START_FEN)).toBeNull();
  });

  test('returns null for invalid uci string', () => {
    expect(uciToSan('xyz', START_FEN)).toBeNull();
  });
});
```

- [ ] **Step 2: Run tests — verify they fail**

```bash
cd /home/micha/dev/chess_gui/frontend
npm test -- --watchAll=false --testPathPattern=useChessGame
```
Expected: `FAIL` — cannot find module.

- [ ] **Step 3: Implement useChessGame**

Create `frontend/src/hooks/useChessGame.ts`:
```typescript
import { useRef, useState, useCallback } from 'react';
import { Chess } from 'chess.js';

export type GameStatus = 'playing' | 'checkmate' | 'draw';

export interface ChessGameState {
  fen: string;
  history: string[];
  positions: string[];
  status: GameStatus;
  turn: 'w' | 'b';
}

export interface UseChessGame extends ChessGameState {
  legalMoves: (square: string) => string[];
  move: (from: string, to: string, promotion?: string) => string | false;
  loadPGN: (pgn: string) => void;
  loadFEN: (fen: string) => void;
  reset: () => void;
  takeback: () => void;
}

function getStatus(chess: Chess): GameStatus {
  if (chess.isCheckmate()) return 'checkmate';
  if (chess.isDraw()) return 'draw';
  return 'playing';
}

function snapshot(chess: Chess, positions: string[]): ChessGameState {
  return {
    fen: chess.fen(),
    history: chess.history(),
    positions,
    status: getStatus(chess),
    turn: chess.turn(),
  };
}

export function uciToSan(uci: string, fen: string): string | null {
  if (uci.length < 4) return null;
  try {
    const chess = new Chess(fen);
    const result = chess.move({
      from: uci.slice(0, 2),
      to: uci.slice(2, 4),
      promotion: uci[4] as any,
    });
    return result ? result.san : null;
  } catch {
    return null;
  }
}

export function uciPvToSan(pv: string[], fen: string): string[] {
  const chess = new Chess(fen);
  const sans: string[] = [];
  for (const uci of pv) {
    try {
      const result = chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] as any });
      if (result) sans.push(result.san);
    } catch { break; }
  }
  return sans;
}

export function useChessGame(): UseChessGame {
  const ref = useRef(new Chess());
  const [state, setState] = useState<ChessGameState>(() =>
    snapshot(ref.current, [ref.current.fen()])
  );

  const legalMoves = useCallback((square: string): string[] => {
    return ref.current.moves({ square, verbose: true }).map((m: any) => m.to);
  }, []);

  const move = useCallback((from: string, to: string, promotion?: string): string | false => {
    try {
      const result = ref.current.move({ from, to, promotion });
      if (!result) return false;
      const newFen = ref.current.fen();
      setState(prev => snapshot(ref.current, [...prev.positions, newFen]));
      return result.san;
    } catch {
      return false;
    }
  }, []);

  const loadPGN = useCallback((pgn: string) => {
    try {
      const loaded = new Chess();
      loaded.loadPgn(pgn);
      const moves = loaded.history({ verbose: true }) as any[];
      const replay = new Chess();
      const positions = [replay.fen()];
      for (const m of moves) {
        replay.move({ from: m.from, to: m.to, promotion: m.promotion });
        positions.push(replay.fen());
      }
      ref.current = loaded;
      setState(snapshot(loaded, positions));
    } catch { /* invalid PGN — ignore */ }
  }, []);

  const loadFEN = useCallback((fen: string) => {
    try {
      const chess = new Chess(fen);
      ref.current = chess;
      setState(snapshot(chess, [chess.fen()]));
    } catch { /* invalid FEN — ignore */ }
  }, []);

  const reset = useCallback(() => {
    ref.current = new Chess();
    setState(snapshot(ref.current, [ref.current.fen()]));
  }, []);

  const takeback = useCallback(() => {
    ref.current.undo();
    ref.current.undo();
    setState(prev => {
      const positions = prev.positions.length >= 3
        ? prev.positions.slice(0, -2)
        : [ref.current.fen()];
      return snapshot(ref.current, positions);
    });
  }, []);

  return { ...state, legalMoves, move, loadPGN, loadFEN, reset, takeback };
}
```

- [ ] **Step 4: Run tests — verify they pass**

```bash
cd /home/micha/dev/chess_gui/frontend
npm test -- --watchAll=false --testPathPattern=useChessGame
```
Expected: `PASS` — all tests green.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/hooks/useChessGame.ts frontend/src/hooks/useChessGame.test.ts
git commit -m "feat: add useChessGame hook with chess.js state management"
```

---

## Task 4: Refactor Chessboard to pure display layer

**Files:**
- Modify: `frontend/src/components/Chessboard.tsx`
- Modify: `frontend/src/styles/Chessboard.css`
- Create: `frontend/src/components/Chessboard.test.tsx`

- [ ] **Step 1: Write failing Chessboard tests**

Create `frontend/src/components/Chessboard.test.tsx`:
```typescript
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { Chessboard } from './Chessboard';

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

test('renders 64 squares', () => {
  const { container } = render(
    <Chessboard fen={START_FEN} onSquareClick={() => {}} />
  );
  expect(container.querySelectorAll('.square')).toHaveLength(64);
});

test('renders white king on e1', () => {
  const { container } = render(
    <Chessboard fen={START_FEN} onSquareClick={() => {}} />
  );
  // e1 is rank index 7 (bottom row), file index 4
  const squares = container.querySelectorAll('.square');
  const e1 = squares[60]; // rank 7 * 8 + file 4
  expect(e1.textContent).toContain('♔');
});

test('calls onSquareClick with correct square name', () => {
  const handleClick = jest.fn();
  const { container } = render(
    <Chessboard fen={START_FEN} onSquareClick={handleClick} />
  );
  fireEvent.click(container.querySelectorAll('.square')[52]); // e2
  expect(handleClick).toHaveBeenCalledWith('e2');
});

test('highlights selected square', () => {
  const { container } = render(
    <Chessboard fen={START_FEN} selectedSquare="e2" onSquareClick={() => {}} />
  );
  const squares = container.querySelectorAll('.square');
  expect(squares[52]).toHaveClass('selected');
});

test('shows legal-dot on legal squares', () => {
  const { container } = render(
    <Chessboard fen={START_FEN} legalSquares={['e3', 'e4']} onSquareClick={() => {}} />
  );
  expect(container.querySelectorAll('.legal-dot')).toHaveLength(2);
});

test('highlights last move squares', () => {
  const { container } = render(
    <Chessboard
      fen="rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1"
      lastMove={{ from: 'e2', to: 'e4' }}
      onSquareClick={() => {}}
    />
  );
  const squares = container.querySelectorAll('.square');
  expect(squares[52]).toHaveClass('last-move'); // e2
  expect(squares[36]).toHaveClass('last-move'); // e4
});
```

- [ ] **Step 2: Run tests — verify they fail**

```bash
cd /home/micha/dev/chess_gui/frontend
npm test -- --watchAll=false --testPathPattern=Chessboard.test
```
Expected: `FAIL`.

- [ ] **Step 3: Rewrite Chessboard.tsx**

Replace `frontend/src/components/Chessboard.tsx` entirely:
```typescript
import React from 'react';
import '../styles/Chessboard.css';

interface ChessboardProps {
  fen?: string;
  selectedSquare?: string | null;
  legalSquares?: string[];
  lastMove?: { from: string; to: string } | null;
  flipped?: boolean;
  onSquareClick: (square: string) => void;
}

const PIECES: Record<string, string> = {
  P: '♙', N: '♘', B: '♗', R: '♖', Q: '♕', K: '♔',
  p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚',
};

const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

function fenToBoard(fen: string): (string | null)[][] {
  return fen.split(' ')[0].split('/').map(row => {
    const cells: (string | null)[] = [];
    for (const ch of row) {
      if (/\d/.test(ch)) cells.push(...Array(parseInt(ch)).fill(null));
      else cells.push(ch);
    }
    return cells;
  });
}

function squareName(fileIdx: number, rankIdx: number, flipped: boolean): string {
  const file = flipped ? 7 - fileIdx : fileIdx;
  const rank = flipped ? rankIdx + 1 : 8 - rankIdx;
  return String.fromCharCode(97 + file) + rank;
}

export const Chessboard: React.FC<ChessboardProps> = ({
  fen = START_FEN,
  selectedSquare = null,
  legalSquares = [],
  lastMove = null,
  flipped = false,
  onSquareClick,
}) => {
  const rawBoard = fenToBoard(fen);
  const board = flipped
    ? rawBoard.slice().reverse().map(row => [...row].reverse())
    : rawBoard;

  const legalSet = new Set(legalSquares);
  const fileLabels = flipped ? 'hgfedcba' : 'abcdefgh';
  const rankLabels = flipped ? '12345678' : '87654321';

  return (
    <div className="chessboard">
      {board.map((row, rankIdx) => (
        <div key={rankIdx} className="board-row">
          {row.map((piece, fileIdx) => {
            const sq = squareName(fileIdx, rankIdx, flipped);
            const isLight = (fileIdx + rankIdx) % 2 === 0;
            const isSelected = sq === selectedSquare;
            const isLegal = legalSet.has(sq);
            const isLastMove = lastMove != null && (sq === lastMove.from || sq === lastMove.to);

            return (
              <div
                key={fileIdx}
                className={[
                  'square',
                  isLight ? 'light' : 'dark',
                  isSelected ? 'selected' : '',
                  isLastMove ? 'last-move' : '',
                ].filter(Boolean).join(' ')}
                onClick={() => onSquareClick(sq)}
              >
                <span className="coordinate">
                  {rankIdx === 7 && <span className="file">{fileLabels[fileIdx]}</span>}
                  {fileIdx === 0 && <span className="rank">{rankLabels[rankIdx]}</span>}
                </span>
                {isLegal && <div className="legal-dot" />}
                {piece && <span className="piece">{PIECES[piece]}</span>}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
};

export default Chessboard;
```

- [ ] **Step 4: Update Chessboard.css**

Replace `frontend/src/styles/Chessboard.css`:
```css
.chessboard {
  display: inline-grid;
  grid-template-columns: repeat(8, 1fr);
  background-color: var(--bg-elevated);
  padding: 8px;
  border-radius: 6px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  user-select: none;
}

.board-row {
  display: contents;
}

.square {
  width: 60px;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  position: relative;
  font-size: 42px;
  transition: background-color 0.1s;
}

.square.light { background-color: var(--board-light); }
.square.dark  { background-color: var(--board-dark); }

.square.selected {
  background-color: var(--board-selected) !important;
}

.square.last-move {
  background-color: var(--board-last-move) !important;
}

.square:hover { opacity: 0.88; }

.legal-dot {
  position: absolute;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: var(--board-legal);
  pointer-events: none;
  z-index: 1;
}

.coordinate {
  position: absolute;
  font-size: 10px;
  font-weight: 600;
  color: var(--text-muted);
  pointer-events: none;
}

.coordinate .file {
  position: absolute;
  bottom: 2px;
  right: 3px;
}

.coordinate .rank {
  position: absolute;
  top: 2px;
  left: 3px;
}

.piece {
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2;
  pointer-events: none;
}
```

- [ ] **Step 5: Import theme.css in index.tsx so vars are available**

Edit `frontend/src/index.tsx` — add at the top:
```typescript
import './styles/theme.css';
```

- [ ] **Step 6: Run tests — verify they pass**

```bash
cd /home/micha/dev/chess_gui/frontend
npm test -- --watchAll=false --testPathPattern=Chessboard.test
```
Expected: `PASS` — 6 tests.

- [ ] **Step 7: Commit**

```bash
git add frontend/src/components/Chessboard.tsx frontend/src/styles/Chessboard.css frontend/src/components/Chessboard.test.tsx frontend/src/index.tsx
git commit -m "refactor: Chessboard to pure display layer with theme vars"
```

---

## Task 5: EvalBar component

**Files:**
- Create: `frontend/src/components/EvalBar.tsx`
- Create: `frontend/src/components/EvalBar.test.tsx`
- Create: `frontend/src/styles/EvalBar.css`

- [ ] **Step 1: Write failing tests**

Create `frontend/src/components/EvalBar.test.tsx`:
```typescript
import React from 'react';
import { render } from '@testing-library/react';
import { EvalBar } from './EvalBar';

function getWhiteHeight(container: HTMLElement): number {
  const white = container.querySelector('.eval-white') as HTMLElement;
  return parseFloat(white.style.flexGrow);
}

test('equal position shows 50/50', () => {
  const { container } = render(<EvalBar evaluation={0} mate={null} />);
  const pct = getWhiteHeight(container);
  expect(pct).toBeCloseTo(50, 0);
});

test('white advantage tilts bar above 50', () => {
  const { container } = render(<EvalBar evaluation={150} mate={null} />);
  expect(getWhiteHeight(container)).toBeGreaterThan(50);
});

test('black advantage tilts bar below 50', () => {
  const { container } = render(<EvalBar evaluation={-150} mate={null} />);
  expect(getWhiteHeight(container)).toBeLessThan(50);
});

test('white mate shows bar near 100', () => {
  const { container } = render(<EvalBar evaluation={null} mate={3} />);
  expect(getWhiteHeight(container)).toBeGreaterThan(90);
});

test('black mate shows bar near 0', () => {
  const { container } = render(<EvalBar evaluation={null} mate={-3} />);
  expect(getWhiteHeight(container)).toBeLessThan(10);
});

test('displays numeric eval label', () => {
  const { getByText } = render(<EvalBar evaluation={134} mate={null} />);
  expect(getByText('+1.34')).toBeInTheDocument();
});

test('displays mate label', () => {
  const { getByText } = render(<EvalBar evaluation={null} mate={3} />);
  expect(getByText('M3')).toBeInTheDocument();
});
```

- [ ] **Step 2: Run — verify fail**

```bash
cd /home/micha/dev/chess_gui/frontend
npm test -- --watchAll=false --testPathPattern=EvalBar
```

- [ ] **Step 3: Implement EvalBar**

Create `frontend/src/components/EvalBar.tsx`:
```typescript
import React from 'react';
import '../styles/EvalBar.css';

interface EvalBarProps {
  evaluation: number | null; // centipawns, positive = white advantage
  mate: number | null;       // positive = white wins, negative = black wins
}

function toWhitePct(evaluation: number | null, mate: number | null): number {
  if (mate !== null) return mate > 0 ? 95 : 5;
  if (evaluation === null) return 50;
  const pawns = evaluation / 100;
  return 50 + (pawns / (Math.abs(pawns) + 4)) * 50;
}

function evalLabel(evaluation: number | null, mate: number | null): string {
  if (mate !== null) return `M${Math.abs(mate)}`;
  if (evaluation === null) return '0.00';
  const sign = evaluation >= 0 ? '+' : '';
  return sign + (evaluation / 100).toFixed(2);
}

export const EvalBar: React.FC<EvalBarProps> = ({ evaluation, mate }) => {
  const whitePct = toWhitePct(evaluation, mate);
  const blackPct = 100 - whitePct;

  return (
    <div className="eval-bar">
      <div className="eval-label-top">{whitePct < 50 ? evalLabel(evaluation, mate) : ''}</div>
      <div className="eval-track">
        <div className="eval-black" style={{ flexGrow: blackPct }} />
        <div className="eval-white" style={{ flexGrow: whitePct }} />
      </div>
      <div className="eval-label-bottom">{whitePct >= 50 ? evalLabel(evaluation, mate) : ''}</div>
    </div>
  );
};

export default EvalBar;
```

Create `frontend/src/styles/EvalBar.css`:
```css
.eval-bar {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 20px;
  height: 100%;
  min-height: 300px;
  gap: 4px;
}

.eval-track {
  flex: 1;
  width: 14px;
  border-radius: 7px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  background: var(--eval-black);
}

.eval-white {
  background: var(--eval-white);
  border-radius: 0 0 7px 7px;
  transition: flex-grow 0.3s ease;
  min-height: 4px;
}

.eval-black {
  border-radius: 7px 7px 0 0;
  transition: flex-grow 0.3s ease;
  min-height: 4px;
}

.eval-label-top,
.eval-label-bottom {
  font-size: 9px;
  font-weight: 700;
  color: var(--text-muted);
  writing-mode: vertical-rl;
  text-orientation: mixed;
  min-height: 20px;
}
```

- [ ] **Step 4: Run tests — verify pass**

```bash
cd /home/micha/dev/chess_gui/frontend
npm test -- --watchAll=false --testPathPattern=EvalBar
```
Expected: `PASS` — 7 tests.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/components/EvalBar.tsx frontend/src/components/EvalBar.test.tsx frontend/src/styles/EvalBar.css
git commit -m "feat: add EvalBar component"
```

---

## Task 6: MoveList component

**Files:**
- Create: `frontend/src/components/MoveList.tsx`
- Create: `frontend/src/components/MoveList.test.tsx`
- Create: `frontend/src/styles/MoveList.css`

- [ ] **Step 1: Write failing tests**

Create `frontend/src/components/MoveList.test.tsx`:
```typescript
import React from 'react';
import { render, fireEvent } from '@testing-library/react';
import { MoveList } from './MoveList';

const moves = ['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6'];

test('renders move tokens with move numbers', () => {
  const { getByText } = render(
    <MoveList moves={moves} currentIndex={0} onSelect={() => {}} />
  );
  expect(getByText('e4')).toBeInTheDocument();
  expect(getByText('e5')).toBeInTheDocument();
  expect(getByText('1.')).toBeInTheDocument();
});

test('highlights current move token', () => {
  const { getByText } = render(
    <MoveList moves={moves} currentIndex={2} onSelect={() => {}} />
  );
  expect(getByText('Nf3')).toHaveClass('current');
  expect(getByText('e4')).not.toHaveClass('current');
});

test('calls onSelect with half-move index on click', () => {
  const handleSelect = jest.fn();
  const { getByText } = render(
    <MoveList moves={moves} currentIndex={0} onSelect={handleSelect} />
  );
  fireEvent.click(getByText('Bb5'));
  expect(handleSelect).toHaveBeenCalledWith(4);
});

test('no token highlighted when currentIndex is -1', () => {
  const { container } = render(
    <MoveList moves={moves} currentIndex={-1} onSelect={() => {}} />
  );
  expect(container.querySelectorAll('.current')).toHaveLength(0);
});
```

- [ ] **Step 2: Run — verify fail**

```bash
cd /home/micha/dev/chess_gui/frontend
npm test -- --watchAll=false --testPathPattern=MoveList
```

- [ ] **Step 3: Implement MoveList**

Create `frontend/src/components/MoveList.tsx`:
```typescript
import React, { useEffect, useRef } from 'react';
import '../styles/MoveList.css';

interface MoveListProps {
  moves: string[];
  currentIndex: number; // half-move index (0-based); -1 = before any move
  onSelect: (index: number) => void;
}

export const MoveList: React.FC<MoveListProps> = ({ moves, currentIndex, onSelect }) => {
  const activeRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [currentIndex]);

  const pairs: [string, string | undefined][] = [];
  for (let i = 0; i < moves.length; i += 2) {
    pairs.push([moves[i], moves[i + 1]]);
  }

  return (
    <div className="move-list">
      {pairs.map((pair, pairIdx) => (
        <span key={pairIdx} className="move-pair">
          <span className="move-number">{pairIdx + 1}.</span>
          {pair.map((san, half) => {
            if (san === undefined) return null;
            const idx = pairIdx * 2 + half;
            const isCurrent = idx === currentIndex;
            return (
              <span
                key={half}
                ref={isCurrent ? activeRef : null}
                className={`move-token ${isCurrent ? 'current' : ''}`}
                onClick={() => onSelect(idx)}
              >
                {san}
              </span>
            );
          })}
        </span>
      ))}
    </div>
  );
};

export default MoveList;
```

Create `frontend/src/styles/MoveList.css`:
```css
.move-list {
  display: flex;
  flex-wrap: wrap;
  gap: 2px;
  align-content: flex-start;
  overflow-y: auto;
  max-height: 300px;
  padding: 4px;
}

.move-pair {
  display: flex;
  align-items: center;
  gap: 2px;
  margin-right: 4px;
}

.move-number {
  font-size: 10px;
  color: var(--text-muted);
  padding: 0 2px;
  min-width: 20px;
}

.move-token {
  padding: 2px 6px;
  border-radius: 3px;
  font-size: 11px;
  cursor: pointer;
  background: var(--bg-elevated);
  color: var(--text-secondary);
  transition: background 0.1s;
}

.move-token:hover {
  background: var(--accent);
  color: white;
}

.move-token.current {
  background: var(--accent);
  color: white;
  font-weight: 600;
}
```

- [ ] **Step 4: Run tests — verify pass**

```bash
cd /home/micha/dev/chess_gui/frontend
npm test -- --watchAll=false --testPathPattern=MoveList
```
Expected: `PASS` — 4 tests.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/components/MoveList.tsx frontend/src/components/MoveList.test.tsx frontend/src/styles/MoveList.css
git commit -m "feat: add MoveList component"
```

---

## Task 7: useKeyboardNav hook

**Files:**
- Create: `frontend/src/hooks/useKeyboardNav.ts`
- Create: `frontend/src/hooks/useKeyboardNav.test.ts`

- [ ] **Step 1: Write failing tests**

Create `frontend/src/hooks/useKeyboardNav.test.ts`:
```typescript
import { renderHook } from '@testing-library/react';
import { useKeyboardNav } from './useKeyboardNav';

function fireKey(key: string, target: EventTarget = document) {
  const event = new KeyboardEvent('keydown', { key, bubbles: true });
  Object.defineProperty(event, 'target', { value: target });
  document.dispatchEvent(event);
}

test('ArrowLeft fires onPrev', () => {
  const onPrev = jest.fn();
  renderHook(() => useKeyboardNav({ onPrev }));
  fireKey('ArrowLeft');
  expect(onPrev).toHaveBeenCalledTimes(1);
});

test('ArrowRight fires onNext', () => {
  const onNext = jest.fn();
  renderHook(() => useKeyboardNav({ onNext }));
  fireKey('ArrowRight');
  expect(onNext).toHaveBeenCalledTimes(1);
});

test('Home fires onFirst', () => {
  const onFirst = jest.fn();
  renderHook(() => useKeyboardNav({ onFirst }));
  fireKey('Home');
  expect(onFirst).toHaveBeenCalledTimes(1);
});

test('End fires onLast', () => {
  const onLast = jest.fn();
  renderHook(() => useKeyboardNav({ onLast }));
  fireKey('End');
  expect(onLast).toHaveBeenCalledTimes(1);
});

test('f key fires onFlip', () => {
  const onFlip = jest.fn();
  renderHook(() => useKeyboardNav({ onFlip }));
  fireKey('f');
  expect(onFlip).toHaveBeenCalledTimes(1);
});

test('no-op when target is an input', () => {
  const onNext = jest.fn();
  renderHook(() => useKeyboardNav({ onNext }));
  const input = document.createElement('input');
  fireKey('ArrowRight', input);
  expect(onNext).not.toHaveBeenCalled();
});
```

- [ ] **Step 2: Run — verify fail**

```bash
cd /home/micha/dev/chess_gui/frontend
npm test -- --watchAll=false --testPathPattern=useKeyboardNav
```

- [ ] **Step 3: Implement useKeyboardNav**

Create `frontend/src/hooks/useKeyboardNav.ts`:
```typescript
import { useEffect } from 'react';

interface KeyboardNavOptions {
  onPrev?: () => void;
  onNext?: () => void;
  onFirst?: () => void;
  onLast?: () => void;
  onFlip?: () => void;
  onReset?: () => void;
  onTakeback?: () => void;
  enabled?: boolean;
}

export function useKeyboardNav(options: KeyboardNavOptions, deps: any[] = []) {
  const { onPrev, onNext, onFirst, onLast, onFlip, onReset, onTakeback, enabled = true } = options;

  useEffect(() => {
    if (!enabled) return;

    const handler = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return;

      switch (e.key) {
        case 'ArrowLeft':  onPrev?.();     break;
        case 'ArrowRight': onNext?.();     break;
        case 'Home':       onFirst?.();    break;
        case 'End':        onLast?.();     break;
        case 'f': case 'F': onFlip?.();   break;
        case 'r': case 'R': onReset?.();  break;
        case 't': case 'T': onTakeback?.(); break;
      }
    };

    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, ...deps]);
}
```

- [ ] **Step 4: Run tests — verify pass**

```bash
cd /home/micha/dev/chess_gui/frontend
npm test -- --watchAll=false --testPathPattern=useKeyboardNav
```
Expected: `PASS` — 6 tests.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/hooks/useKeyboardNav.ts frontend/src/hooks/useKeyboardNav.test.ts
git commit -m "feat: add useKeyboardNav hook for global keyboard shortcuts"
```

---

## Task 8: Redesign Analysis.tsx

**Files:**
- Modify: `frontend/src/components/Analysis.tsx`
- Modify: `frontend/src/styles/Analysis.css`
- Create: `frontend/src/components/Analysis.test.tsx`

- [ ] **Step 1: Write failing tests**

Create `frontend/src/components/Analysis.test.tsx`:
```typescript
import React from 'react';
import { render, waitFor } from '@testing-library/react';
import { Analysis } from './Analysis';

jest.mock('../services/api', () => ({
  default: {
    analyzePosition: jest.fn().mockResolvedValue({
      fen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
      depth: 15,
      bestmove: 'e7e5',
      evaluation: 25,
      mate: null,
      pv: ['e7e5', 'g1f3'],
      nodes: 100000,
      nps: 33000,
    }),
  },
}));

const FEN = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';

test('shows loading initially', () => {
  const { getByText } = render(<Analysis fen={FEN} depth={15} />);
  expect(getByText(/analyzing/i)).toBeInTheDocument();
});

test('shows SAN best move after load', async () => {
  const { findByText } = render(<Analysis fen={FEN} depth={15} />);
  expect(await findByText('e5')).toBeInTheDocument();
});

test('shows SAN PV tokens after load', async () => {
  const { findByText } = render(<Analysis fen={FEN} depth={15} />);
  expect(await findByText('e5')).toBeInTheDocument();
  expect(await findByText('Nf3')).toBeInTheDocument();
});

test('renders EvalBar', async () => {
  const { container } = render(<Analysis fen={FEN} depth={15} />);
  await waitFor(() => {
    expect(container.querySelector('.eval-bar')).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Run — verify fail**

```bash
cd /home/micha/dev/chess_gui/frontend
npm test -- --watchAll=false --testPathPattern=Analysis.test
```

- [ ] **Step 3: Rewrite Analysis.tsx**

Replace `frontend/src/components/Analysis.tsx`:
```typescript
import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { EvalBar } from './EvalBar';
import { uciToSan, uciPvToSan } from '../hooks/useChessGame';
import '../styles/Analysis.css';

interface AnalysisProps {
  fen: string;
  depth?: number;
}

export const Analysis: React.FC<AnalysisProps> = ({ fen, depth = 15 }) => {
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!fen) return;
    setLoading(true);
    setError(null);
    const id = setTimeout(async () => {
      try {
        const analysis = await api.analyzePosition(fen, depth);
        setResult(analysis);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }, 500);
    return () => clearTimeout(id);
  }, [fen, depth]);

  if (loading) return <div className="analysis-placeholder">Analyzing...</div>;
  if (error) return <div className="analysis-placeholder analysis-error">Error: {error}</div>;
  if (!result) return <div className="analysis-placeholder">Waiting for analysis...</div>;

  const bestMoveSan = result.bestmove ? uciToSan(result.bestmove, fen) || result.bestmove : '?';
  const pvSan = result.pv?.length ? uciPvToSan(result.pv, fen) : [];
  const evalDisplay = result.mate != null
    ? `M${Math.abs(result.mate)}`
    : result.evaluation != null
    ? (result.evaluation >= 0 ? '+' : '') + (result.evaluation / 100).toFixed(2)
    : '0.00';

  return (
    <div className="analysis">
      <div className="analysis-eval-row">
        <EvalBar evaluation={result.evaluation} mate={result.mate} />
        <div className="analysis-cards">
          <div className="analysis-card">
            <div className="card-label">EVALUATION</div>
            <div className="card-value card-eval">{evalDisplay}</div>
          </div>
          <div className="analysis-card">
            <div className="card-label">BEST MOVE</div>
            <div className="card-value card-move">{bestMoveSan}</div>
          </div>
          {pvSan.length > 0 && (
            <div className="analysis-card analysis-card-wide">
              <div className="card-label">PRINCIPAL VARIATION</div>
              <div className="card-pv">
                {pvSan.map((san, i) => (
                  <span key={i} className={`pv-token ${i === 0 ? 'pv-best' : ''}`}>{san}</span>
                ))}
              </div>
            </div>
          )}
          <div className="analysis-card analysis-card-wide analysis-stats">
            <span>Nodes: {result.nodes?.toLocaleString()}</span>
            <span>NPS: {result.nps?.toLocaleString()}</span>
            <span>Depth: {result.depth}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analysis;
```

- [ ] **Step 4: Rewrite Analysis.css**

Replace `frontend/src/styles/Analysis.css`:
```css
.analysis { width: 100%; }

.analysis-placeholder {
  padding: 20px;
  color: var(--text-muted);
  font-size: 13px;
}

.analysis-error { color: #e74c3c; }

.analysis-eval-row {
  display: flex;
  gap: 12px;
  align-items: stretch;
}

.analysis-cards {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.analysis-card {
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 10px 12px;
}

.analysis-card-wide { width: 100%; }

.card-label {
  font-size: 9px;
  font-weight: 700;
  color: var(--text-muted);
  letter-spacing: 0.05em;
  margin-bottom: 4px;
}

.card-value { font-size: 20px; font-weight: 700; color: var(--text-primary); }
.card-eval  { color: var(--accent); }
.card-move  { color: var(--text-primary); }

.card-pv {
  display: flex;
  flex-wrap: wrap;
  gap: 3px;
}

.pv-token {
  padding: 2px 6px;
  border-radius: 3px;
  font-size: 11px;
  background: var(--bg-elevated);
  color: var(--text-secondary);
}

.pv-best {
  background: var(--accent);
  color: white;
  font-weight: 600;
}

.analysis-stats {
  display: flex;
  gap: 16px;
  font-size: 11px;
  color: var(--text-muted);
}
```

- [ ] **Step 5: Run tests — verify pass**

```bash
cd /home/micha/dev/chess_gui/frontend
npm test -- --watchAll=false --testPathPattern=Analysis.test
```
Expected: `PASS` — 4 tests.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/components/Analysis.tsx frontend/src/components/Analysis.test.tsx frontend/src/styles/Analysis.css
git commit -m "feat: redesign Analysis with EvalBar and SAN conversion"
```

---

## Task 9: Redesign Board tab in App.tsx

**Files:**
- Modify: `frontend/src/App.tsx`
- Modify: `frontend/src/styles/App.css`

- [ ] **Step 1: Write integration test**

Create `frontend/src/App.board.test.tsx`:
```typescript
import React from 'react';
import { render, fireEvent } from '@testing-library/react';
import App from './App';

jest.mock('./services/api', () => ({
  default: { analyzePosition: jest.fn().mockResolvedValue({
    fen: '', depth: 15, bestmove: 'e2e4', evaluation: 30,
    mate: null, pv: [], nodes: 0, nps: 0,
  }) },
}));

test('clicking a piece then a legal square updates board', () => {
  const { container } = render(<App />);
  const squares = container.querySelectorAll('.square');
  // Click e2 (index 52) — white pawn
  fireEvent.click(squares[52]);
  // Legal dots should appear
  expect(container.querySelectorAll('.legal-dot').length).toBeGreaterThan(0);
  // Click e4 (index 36) — legal destination
  fireEvent.click(squares[36]);
  // Legal dots should disappear after move
  expect(container.querySelectorAll('.legal-dot')).toHaveLength(0);
});

test('clicking the same square twice deselects it', () => {
  const { container } = render(<App />);
  const squares = container.querySelectorAll('.square');
  fireEvent.click(squares[52]); // select e2
  fireEvent.click(squares[52]); // deselect e2
  expect(container.querySelectorAll('.legal-dot')).toHaveLength(0);
});

test('Reset button restores starting position', () => {
  const { container, getByText } = render(<App />);
  const squares = container.querySelectorAll('.square');
  fireEvent.click(squares[52]);
  fireEvent.click(squares[36]); // e4 move
  fireEvent.click(getByText('Reset'));
  // Board should have pieces back at starting squares
  expect(container.querySelectorAll('.legal-dot')).toHaveLength(0);
});
```

- [ ] **Step 2: Run — verify fail**

```bash
cd /home/micha/dev/chess_gui/frontend
npm test -- --watchAll=false --testPathPattern=App.board
```

- [ ] **Step 3: Rewrite App.tsx**

Replace `frontend/src/App.tsx`:
```typescript
import React, { useState } from 'react';
import { Chessboard } from './components/Chessboard';
import { Analysis } from './components/Analysis';
import { GameViewer } from './components/GameViewer';
import { PlayBoard } from './components/PlayBoard';
import { useChessGame } from './hooks/useChessGame';
import { useTheme } from './hooks/useTheme';
import { useKeyboardNav } from './hooks/useKeyboardNav';
import './styles/App.css';

type Tab = 'board' | 'games' | 'play';

export const App: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const [tab, setTab] = useState<Tab>('board');
  const [depth, setDepth] = useState(15);
  const [flipped, setFlipped] = useState(false);
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [legalSquares, setLegalSquares] = useState<string[]>([]);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);

  const game = useChessGame();

  const handleSquareClick = (sq: string) => {
    if (selectedSquare) {
      if (sq === selectedSquare) {
        setSelectedSquare(null);
        setLegalSquares([]);
      } else if (legalSquares.includes(sq)) {
        game.move(selectedSquare, sq);
        setLastMove({ from: selectedSquare, to: sq });
        setSelectedSquare(null);
        setLegalSquares([]);
      } else {
        const moves = game.legalMoves(sq);
        if (moves.length > 0) {
          setSelectedSquare(sq);
          setLegalSquares(moves);
        } else {
          setSelectedSquare(null);
          setLegalSquares([]);
        }
      }
    } else {
      const moves = game.legalMoves(sq);
      if (moves.length > 0) {
        setSelectedSquare(sq);
        setLegalSquares(moves);
      }
    }
  };

  const handleReset = () => {
    game.reset();
    setSelectedSquare(null);
    setLegalSquares([]);
    setLastMove(null);
  };

  useKeyboardNav(
    {
      onFlip: () => setFlipped(f => !f),
      onReset: tab === 'board' ? handleReset : undefined,
      enabled: tab === 'board',
    },
    [tab]
  );

  return (
    <div className="app">
      <header className="app-header">
        <span className="app-logo">♟ Chess GUI</span>
        <nav className="app-nav">
          {(['board', 'games', 'play'] as Tab[]).map(t => (
            <button
              key={t}
              className={`nav-btn ${tab === t ? 'active' : ''}`}
              onClick={() => setTab(t)}
            >
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </nav>
        <button className="theme-toggle" onClick={toggleTheme}>
          {theme === 'dark' ? '☀ Light' : '🌙 Dark'}
        </button>
      </header>

      <main className="app-main">
        {tab === 'board' && (
          <div className="board-tab">
            <div className="board-center">
              <Chessboard
                fen={game.fen}
                selectedSquare={selectedSquare}
                legalSquares={legalSquares}
                lastMove={lastMove}
                flipped={flipped}
                onSquareClick={handleSquareClick}
              />
              <div className="board-controls">
                <button onClick={handleReset}>Reset</button>
                <button onClick={() => setFlipped(f => !f)}>⇅ Flip</button>
                <span className="shortcut-hint">R = reset · F = flip</span>
              </div>
              <div className="fen-display">
                <label>FEN</label>
                <input
                  type="text"
                  value={game.fen}
                  onChange={e => game.loadFEN(e.target.value)}
                  spellCheck={false}
                />
              </div>
            </div>
            <div className="board-sidebar">
              <div className="depth-control">
                <label>Engine Depth: {depth}</label>
                <input
                  type="range" min="1" max="20" value={depth}
                  onChange={e => setDepth(parseInt(e.target.value))}
                />
              </div>
              <Analysis fen={game.fen} depth={depth} />
            </div>
          </div>
        )}
        {tab === 'games' && <GameViewer />}
        {tab === 'play' && <PlayBoard />}
      </main>
    </div>
  );
};

export default App;
```

- [ ] **Step 4: Rewrite App.css**

Replace `frontend/src/styles/App.css`:
```css
* { margin: 0; padding: 0; box-sizing: border-box; }

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  background: var(--bg-primary);
  color: var(--text-primary);
  min-height: 100vh;
}

.app { display: flex; flex-direction: column; min-height: 100vh; }

.app-header {
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border);
  padding: 10px 24px;
  display: flex;
  align-items: center;
  gap: 16px;
  flex-shrink: 0;
}

.app-logo { font-size: 18px; font-weight: 700; color: var(--text-primary); }

.app-nav { display: flex; gap: 4px; }

.nav-btn {
  padding: 6px 14px;
  border: none;
  border-radius: 4px;
  background: transparent;
  color: var(--text-muted);
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  transition: all 0.15s;
}

.nav-btn:hover { color: var(--text-primary); background: var(--bg-elevated); }
.nav-btn.active { background: var(--accent); color: white; }

.theme-toggle {
  margin-left: auto;
  padding: 5px 12px;
  border: 1px solid var(--border);
  border-radius: 4px;
  background: var(--bg-elevated);
  color: var(--text-secondary);
  cursor: pointer;
  font-size: 12px;
}

.app-main { flex: 1; padding: 24px; overflow: auto; }

/* Board tab */
.board-tab {
  display: flex;
  gap: 24px;
  align-items: flex-start;
}

.board-center {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.board-controls {
  display: flex;
  gap: 8px;
  align-items: center;
}

.board-controls button {
  padding: 6px 14px;
  border: 1px solid var(--border);
  border-radius: 4px;
  background: var(--bg-elevated);
  color: var(--text-secondary);
  cursor: pointer;
  font-size: 12px;
}

.board-controls button:hover { background: var(--accent); color: white; }

.shortcut-hint { font-size: 10px; color: var(--text-muted); margin-left: 4px; }

.fen-display {
  display: flex;
  flex-direction: column;
  gap: 4px;
  width: 100%;
}

.fen-display label { font-size: 10px; color: var(--text-muted); font-weight: 600; }

.fen-display input {
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  border-radius: 4px;
  color: var(--text-secondary);
  font-family: monospace;
  font-size: 10px;
  padding: 5px 8px;
  width: 100%;
}

.board-sidebar {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  max-width: 280px;
}

.depth-control {
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 10px 12px;
}

.depth-control label {
  display: block;
  font-size: 11px;
  color: var(--text-secondary);
  margin-bottom: 6px;
}

.depth-control input[type="range"] { width: 100%; }

@media (max-width: 900px) {
  .board-tab { flex-direction: column; align-items: center; }
  .board-sidebar { max-width: 480px; width: 100%; }
}
```

- [ ] **Step 5: Run tests — verify pass**

```bash
cd /home/micha/dev/chess_gui/frontend
npm test -- --watchAll=false --testPathPattern=App.board
```
Expected: `PASS` — 3 tests.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/App.tsx frontend/src/styles/App.css frontend/src/App.board.test.tsx
git commit -m "feat: redesign Board tab with click-to-move, keyboard nav, and theme"
```

---

## Task 10: GameCard component

**Files:**
- Create: `frontend/src/components/GameCard.tsx`
- Create: `frontend/src/components/GameCard.test.tsx`
- Create: `frontend/src/styles/GameCard.css`

- [ ] **Step 1: Write failing tests**

Create `frontend/src/components/GameCard.test.tsx`:
```typescript
import React from 'react';
import { render, fireEvent } from '@testing-library/react';
import { GameCard } from './GameCard';

const game = {
  white: 'hikaru',
  black: 'magnuscarlsen',
  result: '1/2-1/2',
  timeControl: '300+3',
  date: '2024.05.30',
};

test('renders player names', () => {
  const { getByText } = render(
    <GameCard game={game} isActive={false} onClick={() => {}} />
  );
  expect(getByText('hikaru')).toBeInTheDocument();
  expect(getByText('magnuscarlsen')).toBeInTheDocument();
});

test('renders result', () => {
  const { getByText } = render(
    <GameCard game={game} isActive={false} onClick={() => {}} />
  );
  expect(getByText('½–½')).toBeInTheDocument();
});

test('active card has active class', () => {
  const { container } = render(
    <GameCard game={game} isActive={true} onClick={() => {}} />
  );
  expect(container.firstChild).toHaveClass('active');
});

test('calls onClick when clicked', () => {
  const handleClick = jest.fn();
  const { container } = render(
    <GameCard game={game} isActive={false} onClick={handleClick} />
  );
  fireEvent.click(container.firstChild!);
  expect(handleClick).toHaveBeenCalledTimes(1);
});
```

- [ ] **Step 2: Run — verify fail**

```bash
cd /home/micha/dev/chess_gui/frontend
npm test -- --watchAll=false --testPathPattern=GameCard
```

- [ ] **Step 3: Implement GameCard**

Create `frontend/src/components/GameCard.tsx`:
```typescript
import React from 'react';
import '../styles/GameCard.css';

interface GameCardProps {
  game: {
    white: string;
    black: string;
    result: string;
    timeControl?: string;
    date?: string;
  };
  isActive: boolean;
  onClick: () => void;
}

function formatResult(result: string): string {
  if (result === '1-0') return '1–0';
  if (result === '0-1') return '0–1';
  if (result === '1/2-1/2') return '½–½';
  return result;
}

function formatDate(date?: string): string {
  if (!date || date === 'Unknown') return '';
  return date.replace(/\./g, '-');
}

export const GameCard: React.FC<GameCardProps> = ({ game, isActive, onClick }) => (
  <div className={`game-card ${isActive ? 'active' : ''}`} onClick={onClick}>
    <div className="game-card-players">
      <span className="player white-player">{game.white}</span>
      <span className="game-result">{formatResult(game.result)}</span>
      <span className="player black-player">{game.black}</span>
    </div>
    <div className="game-card-meta">
      {game.timeControl && <span>{game.timeControl}</span>}
      {game.date && <span>{formatDate(game.date)}</span>}
    </div>
  </div>
);

export default GameCard;
```

Create `frontend/src/styles/GameCard.css`:
```css
.game-card {
  padding: 8px 10px;
  border-radius: 5px;
  cursor: pointer;
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  transition: background 0.15s;
  margin-bottom: 4px;
}

.game-card:hover { background: var(--bg-elevated); }
.game-card.active { background: var(--accent); border-color: var(--accent); }
.game-card.active .player,
.game-card.active .game-result,
.game-card.active .game-card-meta { color: white; }

.game-card-players {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  font-weight: 600;
  color: var(--text-primary);
  white-space: nowrap;
  overflow: hidden;
}

.player { overflow: hidden; text-overflow: ellipsis; flex: 1; }
.game-result { font-size: 10px; color: var(--text-muted); flex-shrink: 0; }

.game-card-meta {
  display: flex;
  gap: 6px;
  font-size: 9px;
  color: var(--text-muted);
  margin-top: 3px;
}
```

- [ ] **Step 4: Run tests — verify pass**

```bash
cd /home/micha/dev/chess_gui/frontend
npm test -- --watchAll=false --testPathPattern=GameCard
```
Expected: `PASS` — 4 tests.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/components/GameCard.tsx frontend/src/components/GameCard.test.tsx frontend/src/styles/GameCard.css
git commit -m "feat: add GameCard component"
```

---

## Task 11: Rewrite GameViewer

**Files:**
- Modify: `frontend/src/components/GameViewer.tsx`
- Modify: `frontend/src/styles/GameViewer.css`
- Create: `frontend/src/components/GameViewer.test.tsx`

The backend's `/api/games/:username/recent` returns:
```typescript
Array<{
  white: { username: string; rating: number; result: string };
  black: { username: string; rating: number; result: string };
  parsed: {
    white: string; black: string; result: string;
    timeControl: string; date: string;
    moves: string[]; positions: string[];
  };
}>
```

- [ ] **Step 1: Write failing tests**

Create `frontend/src/components/GameViewer.test.tsx`:
```typescript
import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react';
import { GameViewer } from './GameViewer';

const mockGames = [
  {
    white: { username: 'hikaru', rating: 3200, result: 'draw' },
    black: { username: 'magnus', rating: 3190, result: 'draw' },
    parsed: {
      white: 'hikaru', black: 'magnus',
      result: '1/2-1/2', timeControl: '300+3', date: '2024.05.30',
      moves: ['e4', 'e5', 'Nf3', 'Nc6'],
      positions: [
        'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
        'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
        'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
        'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2',
        'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3',
      ],
    },
  },
];

jest.mock('../services/api', () => ({
  default: {
    getUserRecentGames: jest.fn().mockResolvedValue(mockGames),
  },
}));

test('fetches and displays games when username submitted', async () => {
  const { getByPlaceholderText, getByText } = render(<GameViewer />);
  fireEvent.change(getByPlaceholderText(/username/i), { target: { value: 'hikaru' } });
  fireEvent.click(getByText(/fetch/i));
  await waitFor(() => expect(getByText('hikaru')).toBeInTheDocument());
});

test('board updates when next button clicked', async () => {
  const { getByPlaceholderText, getByText, container } = render(<GameViewer />);
  fireEvent.change(getByPlaceholderText(/username/i), { target: { value: 'hikaru' } });
  fireEvent.click(getByText(/fetch/i));
  await waitFor(() => getByText('hikaru'));

  const before = container.querySelector('.chessboard')!.innerHTML;
  fireEvent.click(getByText('▶'));
  const after = container.querySelector('.chessboard')!.innerHTML;
  expect(after).not.toBe(before);
});

test('keyboard arrow right advances move', async () => {
  const { getByPlaceholderText, getByText, container } = render(<GameViewer />);
  fireEvent.change(getByPlaceholderText(/username/i), { target: { value: 'hikaru' } });
  fireEvent.click(getByText(/fetch/i));
  await waitFor(() => getByText('hikaru'));

  const before = container.querySelector('.chessboard')!.innerHTML;
  fireEvent.keyDown(document, { key: 'ArrowRight' });
  const after = container.querySelector('.chessboard')!.innerHTML;
  expect(after).not.toBe(before);
});

test('clicking move token jumps to that position', async () => {
  const { getByPlaceholderText, getByText, container } = render(<GameViewer />);
  fireEvent.change(getByPlaceholderText(/username/i), { target: { value: 'hikaru' } });
  fireEvent.click(getByText(/fetch/i));
  await waitFor(() => getByText('Nc6'));

  fireEvent.click(getByText('Nc6'));
  expect(container.querySelector('.move-token.current')!.textContent).toBe('Nc6');
});
```

- [ ] **Step 2: Run — verify fail**

```bash
cd /home/micha/dev/chess_gui/frontend
npm test -- --watchAll=false --testPathPattern=GameViewer.test
```

- [ ] **Step 3: Rewrite GameViewer.tsx**

Replace `frontend/src/components/GameViewer.tsx`:
```typescript
import React, { useState } from 'react';
import api from '../services/api';
import { Chessboard } from './Chessboard';
import { EvalBar } from './EvalBar';
import { MoveList } from './MoveList';
import { GameCard } from './GameCard';
import { useKeyboardNav } from '../hooks/useKeyboardNav';
import '../styles/GameViewer.css';

interface ParsedGame {
  white: string;
  black: string;
  result: string;
  timeControl: string;
  date: string;
  moves: string[];
  positions: string[];
}

interface GameEntry {
  white: { username: string };
  black: { username: string };
  parsed: ParsedGame;
}

export const GameViewer: React.FC = () => {
  const [username, setUsername] = useState('');
  const [games, setGames] = useState<GameEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [moveIndex, setMoveIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const current = selectedIdx !== null ? games[selectedIdx] : null;
  const positions = current?.parsed.positions ?? [];
  const moves = current?.parsed.moves ?? [];
  const maxIndex = positions.length - 1;

  const fetchGames = async () => {
    if (!username.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.getUserRecentGames(username, 10);
      setGames(data);
      if (data.length > 0) { setSelectedIdx(0); setMoveIndex(0); }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const selectGame = (idx: number) => { setSelectedIdx(idx); setMoveIndex(0); };
  const prev  = () => setMoveIndex(i => Math.max(0, i - 1));
  const next  = () => setMoveIndex(i => Math.min(maxIndex, i + 1));
  const first = () => setMoveIndex(0);
  const last  = () => setMoveIndex(maxIndex);

  useKeyboardNav(
    { onPrev: prev, onNext: next, onFirst: first, onLast: last, onFlip: () => setFlipped(f => !f) },
    [maxIndex]
  );

  return (
    <div className="game-viewer">
      <div className="viewer-list">
        <div className="username-row">
          <input
            value={username}
            onChange={e => setUsername(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && fetchGames()}
            placeholder="chess.com username"
          />
          <button onClick={fetchGames} disabled={loading}>
            {loading ? '…' : 'Fetch'}
          </button>
        </div>
        {error && <div className="viewer-error">{error}</div>}
        <div className="game-list-scroll">
          {games.map((g, i) => (
            <GameCard
              key={i}
              game={g.parsed}
              isActive={i === selectedIdx}
              onClick={() => selectGame(i)}
            />
          ))}
        </div>
      </div>

      {current && (
        <div className="viewer-board-area">
          <div className="viewer-player top-player">{current.parsed.black}</div>
          <div className="viewer-board-row">
            <EvalBar evaluation={null} mate={null} />
            <Chessboard
              fen={positions[moveIndex] ?? positions[0]}
              flipped={flipped}
              onSquareClick={() => {}}
            />
          </div>
          <div className="viewer-player bottom-player">{current.parsed.white}</div>
          <div className="viewer-nav">
            <button onClick={first}  disabled={moveIndex === 0}>|◀</button>
            <button onClick={prev}   disabled={moveIndex === 0}>◀</button>
            <span className="move-counter">Move {moveIndex} / {maxIndex}</span>
            <button onClick={next}   disabled={moveIndex >= maxIndex}>▶</button>
            <button onClick={last}   disabled={moveIndex >= maxIndex}>▶|</button>
            <button onClick={() => setFlipped(f => !f)}>⇅</button>
          </div>
          <div className="shortcut-hint">← → Home End · F = flip</div>
        </div>
      )}

      {current && (
        <div className="viewer-sidebar">
          <div className="game-result-card">
            <div className="result-players">
              {current.parsed.white} vs {current.parsed.black}
            </div>
            <div className="result-value">{current.parsed.result}</div>
            <div className="result-meta">{current.parsed.timeControl} · {current.parsed.date}</div>
          </div>
          <MoveList
            moves={moves}
            currentIndex={moveIndex - 1}
            onSelect={i => setMoveIndex(i + 1)}
          />
        </div>
      )}
    </div>
  );
};

export default GameViewer;
```

- [ ] **Step 4: Rewrite GameViewer.css**

Replace `frontend/src/styles/GameViewer.css`:
```css
.game-viewer {
  display: flex;
  gap: 16px;
  align-items: flex-start;
  height: calc(100vh - 80px);
}

.viewer-list {
  width: 200px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
  height: 100%;
}

.username-row {
  display: flex;
  gap: 6px;
}

.username-row input {
  flex: 1;
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  border-radius: 4px;
  color: var(--text-primary);
  padding: 6px 8px;
  font-size: 12px;
  min-width: 0;
}

.username-row button {
  background: var(--accent);
  color: white;
  border: none;
  border-radius: 4px;
  padding: 6px 10px;
  cursor: pointer;
  font-size: 12px;
  font-weight: 600;
  flex-shrink: 0;
}

.username-row button:disabled { background: var(--text-muted); cursor: not-allowed; }
.viewer-error { font-size: 11px; color: #e74c3c; }

.game-list-scroll {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}

.viewer-board-area {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.viewer-board-row {
  display: flex;
  gap: 6px;
  align-items: stretch;
}

.viewer-player {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-secondary);
  align-self: flex-start;
}

.viewer-nav {
  display: flex;
  gap: 4px;
  align-items: center;
}

.viewer-nav button {
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  border-radius: 4px;
  color: var(--text-secondary);
  padding: 5px 9px;
  cursor: pointer;
  font-size: 12px;
}

.viewer-nav button:disabled { opacity: 0.35; cursor: not-allowed; }
.viewer-nav button:not(:disabled):hover { background: var(--accent); color: white; border-color: var(--accent); }

.move-counter {
  font-size: 11px;
  color: var(--text-muted);
  padding: 0 6px;
  min-width: 100px;
  text-align: center;
}

.shortcut-hint { font-size: 9px; color: var(--text-muted); }

.viewer-sidebar {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overflow: hidden;
}

.game-result-card {
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 10px 12px;
}

.result-players { font-size: 13px; font-weight: 600; color: var(--text-primary); }
.result-value   { font-size: 20px; font-weight: 700; color: var(--accent); margin: 4px 0; }
.result-meta    { font-size: 11px; color: var(--text-muted); }

@media (max-width: 900px) {
  .game-viewer { flex-direction: column; height: auto; }
  .viewer-list { width: 100%; height: auto; max-height: 200px; }
}
```

- [ ] **Step 5: Run tests — verify pass**

```bash
cd /home/micha/dev/chess_gui/frontend
npm test -- --watchAll=false --testPathPattern=GameViewer.test
```
Expected: `PASS` — 4 tests.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/components/GameViewer.tsx frontend/src/components/GameViewer.test.tsx frontend/src/styles/GameViewer.css
git commit -m "feat: rewrite GameViewer with working board sync and keyboard nav"
```

---

## Task 12: PlayBoard component

**Files:**
- Create: `frontend/src/components/PlayBoard.tsx`
- Create: `frontend/src/components/PlayBoard.test.tsx`
- Create: `frontend/src/styles/PlayBoard.css`

- [ ] **Step 1: Write failing tests**

Create `frontend/src/components/PlayBoard.test.tsx`:
```typescript
import React from 'react';
import { render, fireEvent, waitFor } from '@testing-library/react';
import { PlayBoard } from './PlayBoard';

jest.mock('../services/api', () => ({
  default: {
    analyzePosition: jest.fn().mockResolvedValue({
      bestmove: 'e7e5',
      evaluation: 0,
      mate: null,
      pv: [],
      nodes: 0,
      nps: 0,
      depth: 8,
    }),
  },
}));

test('renders setup screen initially', () => {
  const { getByText } = render(<PlayBoard />);
  expect(getByText('Start Game')).toBeInTheDocument();
  expect(getByText('Play vs Engine')).toBeInTheDocument();
});

test('Start Game transitions to active game', () => {
  const { getByText, queryByText } = render(<PlayBoard />);
  fireEvent.click(getByText('Start Game'));
  expect(queryByText('Start Game')).not.toBeInTheDocument();
  expect(getByText('New Game')).toBeInTheDocument();
});

test('Takeback button is present during active game', () => {
  const { getByText } = render(<PlayBoard />);
  fireEvent.click(getByText('Start Game'));
  expect(getByText('Takeback')).toBeInTheDocument();
});

test('New Game returns to setup screen', () => {
  const { getByText } = render(<PlayBoard />);
  fireEvent.click(getByText('Start Game'));
  fireEvent.click(getByText('New Game'));
  expect(getByText('Start Game')).toBeInTheDocument();
});

test('clicking a piece shows legal move dots', () => {
  const { getByText, container } = render(<PlayBoard />);
  fireEvent.click(getByText('Start Game'));
  const squares = container.querySelectorAll('.square');
  fireEvent.click(squares[52]); // e2 white pawn
  expect(container.querySelectorAll('.legal-dot').length).toBeGreaterThan(0);
});
```

- [ ] **Step 2: Run — verify fail**

```bash
cd /home/micha/dev/chess_gui/frontend
npm test -- --watchAll=false --testPathPattern=PlayBoard
```

- [ ] **Step 3: Implement PlayBoard.tsx**

Create `frontend/src/components/PlayBoard.tsx`:
```typescript
import React, { useState, useEffect, useRef, useCallback } from 'react';
import api from '../services/api';
import { Chessboard } from './Chessboard';
import { EvalBar } from './EvalBar';
import { MoveList } from './MoveList';
import { useChessGame } from '../hooks/useChessGame';
import { useKeyboardNav } from '../hooks/useKeyboardNav';
import '../styles/PlayBoard.css';

type Color = 'white' | 'black' | 'random';
type TimePreset = '3+0' | '5+3' | '10+0' | '∞';

function parseTime(preset: TimePreset): number | null {
  if (preset === '∞') return null;
  return parseInt(preset.split('+')[0]) * 60;
}

function parseIncrement(preset: TimePreset): number {
  if (preset === '∞') return 0;
  return parseInt(preset.split('+')[1] || '0');
}

export const PlayBoard: React.FC = () => {
  const [phase, setPhase] = useState<'setup' | 'playing'>('setup');
  const [colorChoice, setColorChoice] = useState<Color>('white');
  const [engineDepth, setEngineDepth] = useState(8);
  const [timePreset, setTimePreset] = useState<TimePreset>('5+3');
  const [playerColor, setPlayerColor] = useState<'w' | 'b'>('w');
  const [flipped, setFlipped] = useState(false);
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [legalSquares, setLegalSquares] = useState<string[]>([]);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [engineThinking, setEngineThinking] = useState(false);
  const [whiteTime, setWhiteTime] = useState<number | null>(null);
  const [blackTime, setBlackTime] = useState<number | null>(null);
  const [analysisResult, setAnalysisResult] = useState<any>(null);

  const game = useChessGame();
  const clockRef = useRef<NodeJS.Timeout | null>(null);

  const stopClock = useCallback(() => {
    if (clockRef.current) { clearInterval(clockRef.current); clockRef.current = null; }
  }, []);

  const startClock = useCallback((color: 'w' | 'b') => {
    stopClock();
    clockRef.current = setInterval(() => {
      if (color === 'w') {
        setWhiteTime(t => (t !== null && t > 0 ? t - 1 : t));
      } else {
        setBlackTime(t => (t !== null && t > 0 ? t - 1 : t));
      }
    }, 1000);
  }, [stopClock]);

  useEffect(() => () => stopClock(), [stopClock]);

  const startGame = () => {
    const pc = colorChoice === 'random'
      ? (Math.random() > 0.5 ? 'w' : 'b')
      : colorChoice === 'white' ? 'w' : 'b';
    const secs = parseTime(timePreset);
    game.reset();
    setPlayerColor(pc);
    setFlipped(pc === 'b');
    setLastMove(null);
    setSelectedSquare(null);
    setLegalSquares([]);
    setWhiteTime(secs);
    setBlackTime(secs);
    setPhase('playing');
    if (pc === 'b') {
      triggerEngineMove(game.fen, engineDepth, 'w');
    } else if (secs !== null) {
      startClock('w');
    }
  };

  const triggerEngineMove = async (fen: string, depth: number, engineColor: 'w' | 'b') => {
    setEngineThinking(true);
    stopClock();
    try {
      const result = await api.analyzePosition(fen, depth);
      setAnalysisResult(result);
      if (result.bestmove && result.bestmove !== '(none)') {
        const from = result.bestmove.slice(0, 2);
        const to = result.bestmove.slice(2, 4);
        const promotion = result.bestmove[4];
        game.move(from, to, promotion);
        setLastMove({ from, to });
        const inc = parseIncrement(timePreset);
        if (engineColor === 'w') setWhiteTime(t => t !== null ? t + inc : null);
        else setBlackTime(t => t !== null ? t + inc : null);
      }
    } catch { /* engine error */ } finally {
      setEngineThinking(false);
    }
  };

  const handleSquareClick = (sq: string) => {
    if (engineThinking || game.turn !== playerColor || game.status !== 'playing') return;

    if (selectedSquare) {
      if (sq === selectedSquare) {
        setSelectedSquare(null); setLegalSquares([]);
      } else if (legalSquares.includes(sq)) {
        const san = game.move(selectedSquare, sq);
        if (san) {
          setLastMove({ from: selectedSquare, to: sq });
          const inc = parseIncrement(timePreset);
          if (playerColor === 'w') setWhiteTime(t => t !== null ? t + inc : null);
          else setBlackTime(t => t !== null ? t + inc : null);
          stopClock();
        }
        setSelectedSquare(null); setLegalSquares([]);
      } else {
        const moves = game.legalMoves(sq);
        setSelectedSquare(moves.length > 0 ? sq : null);
        setLegalSquares(moves);
      }
    } else {
      const moves = game.legalMoves(sq);
      if (moves.length > 0) { setSelectedSquare(sq); setLegalSquares(moves); }
    }
  };

  useEffect(() => {
    if (phase !== 'playing') return;
    if (game.status !== 'playing') { stopClock(); return; }
    const engineColor: 'w' | 'b' = playerColor === 'w' ? 'b' : 'w';
    if (game.turn === engineColor && !engineThinking) {
      triggerEngineMove(game.fen, engineDepth, engineColor);
    } else if (game.turn === playerColor) {
      startClock(playerColor);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.fen, phase]);

  const handleTakeback = () => {
    game.takeback();
    setLastMove(null);
    setSelectedSquare(null);
    setLegalSquares([]);
    stopClock();
  };

  useKeyboardNav(
    { onFlip: () => setFlipped(f => !f), onTakeback: phase === 'playing' ? handleTakeback : undefined },
    [phase]
  );

  const formatTime = (secs: number | null) => {
    if (secs === null) return '∞';
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  if (phase === 'setup') {
    return (
      <div className="play-setup">
        <div className="setup-card">
          <div className="setup-title">♟ Play vs Engine</div>

          <div className="setup-section">
            <div className="setup-label">PLAY AS</div>
            <div className="color-picker">
              {(['white', 'black', 'random'] as Color[]).map(c => (
                <button
                  key={c}
                  className={`color-btn ${colorChoice === c ? 'selected' : ''}`}
                  onClick={() => setColorChoice(c)}
                >
                  {c === 'white' ? '♔' : c === 'black' ? '♚' : '🎲'}
                  <span>{c.charAt(0).toUpperCase() + c.slice(1)}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="setup-section">
            <div className="setup-label">ENGINE DEPTH — {engineDepth}</div>
            <input
              type="range" min="1" max="20" value={engineDepth}
              onChange={e => setEngineDepth(parseInt(e.target.value))}
            />
            <div className="depth-hints"><span>Easy</span><span>Medium</span><span>Hard</span></div>
          </div>

          <div className="setup-section">
            <div className="setup-label">TIME CONTROL</div>
            <div className="time-presets">
              {(['3+0', '5+3', '10+0', '∞'] as TimePreset[]).map(t => (
                <button
                  key={t}
                  className={`preset-btn ${timePreset === t ? 'selected' : ''}`}
                  onClick={() => setTimePreset(t)}
                >{t}</button>
              ))}
            </div>
          </div>

          <button className="start-btn" onClick={startGame}>Start Game</button>
        </div>
      </div>
    );
  }

  const isPlayerTurn = game.turn === playerColor && game.status === 'playing' && !engineThinking;
  const engineLabel = `Engine (depth ${engineDepth})${engineThinking ? ' thinking…' : ''}`;

  return (
    <div className="play-active">
      <div className="play-board-area">
        <div className={`play-player ${game.turn !== playerColor ? 'active-turn' : ''}`}>
          <span>{engineLabel}</span>
          <span className={`clock ${game.turn !== playerColor ? 'clock-active' : ''}`}>
            {formatTime(playerColor === 'w' ? blackTime : whiteTime)}
          </span>
        </div>
        <div className="play-board-row">
          <EvalBar evaluation={analysisResult?.evaluation ?? null} mate={analysisResult?.mate ?? null} />
          <Chessboard
            fen={game.fen}
            selectedSquare={selectedSquare}
            legalSquares={isPlayerTurn ? legalSquares : []}
            lastMove={lastMove}
            flipped={flipped}
            onSquareClick={handleSquareClick}
          />
        </div>
        <div className={`play-player ${isPlayerTurn ? 'active-turn' : ''}`}>
          <span>You</span>
          <span className={`clock ${isPlayerTurn ? 'clock-active' : ''}`}>
            {formatTime(playerColor === 'w' ? whiteTime : blackTime)}
          </span>
        </div>
        {game.status !== 'playing' && (
          <div className="game-over-banner">
            {game.status === 'checkmate' ? 'Checkmate!' : 'Draw!'}
          </div>
        )}
      </div>

      <div className="play-sidebar">
        <div className="play-moves">
          <MoveList moves={game.history} currentIndex={game.history.length - 1} onSelect={() => {}} />
        </div>
        <div className="play-actions">
          <button onClick={handleTakeback} disabled={game.history.length < 2 || engineThinking}>
            Takeback
          </button>
          <button onClick={() => setPhase('setup')} className="resign-btn">Resign</button>
          <button onClick={() => { game.reset(); setPhase('setup'); }} className="new-game-btn">
            New Game
          </button>
        </div>
      </div>
    </div>
  );
};

export default PlayBoard;
```

- [ ] **Step 4: Create PlayBoard.css**

Create `frontend/src/styles/PlayBoard.css`:
```css
/* Setup screen */
.play-setup {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 60vh;
}

.setup-card {
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 28px 32px;
  width: 320px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.setup-title {
  font-size: 18px;
  font-weight: 700;
  color: var(--text-primary);
  text-align: center;
}

.setup-section { display: flex; flex-direction: column; gap: 8px; }

.setup-label {
  font-size: 9px;
  font-weight: 700;
  color: var(--text-muted);
  letter-spacing: 0.06em;
}

.color-picker { display: flex; gap: 8px; }

.color-btn {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 10px 6px;
  border: 2px solid var(--border);
  border-radius: 6px;
  background: var(--bg-elevated);
  color: var(--text-secondary);
  cursor: pointer;
  font-size: 20px;
  transition: all 0.15s;
}

.color-btn span { font-size: 10px; }
.color-btn.selected { border-color: var(--accent); background: var(--bg-primary); }
.color-btn:hover { border-color: var(--accent); }

.depth-hints {
  display: flex;
  justify-content: space-between;
  font-size: 9px;
  color: var(--text-muted);
}

.setup-section input[type="range"] { width: 100%; }

.time-presets { display: flex; gap: 6px; }

.preset-btn {
  flex: 1;
  padding: 5px;
  border: 1px solid var(--border);
  border-radius: 4px;
  background: var(--bg-elevated);
  color: var(--text-secondary);
  cursor: pointer;
  font-size: 11px;
  font-weight: 600;
}

.preset-btn.selected { background: var(--accent); color: white; border-color: var(--accent); }

.start-btn {
  background: var(--accent);
  color: white;
  border: none;
  border-radius: 6px;
  padding: 12px;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  width: 100%;
}

.start-btn:hover { background: var(--accent-hover); }

/* Active game */
.play-active {
  display: flex;
  gap: 20px;
  align-items: flex-start;
}

.play-board-area {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.play-board-row {
  display: flex;
  gap: 6px;
  align-items: stretch;
}

.play-player {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  padding: 4px 2px;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-secondary);
}

.play-player.active-turn { color: var(--text-primary); }

.clock {
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  border-radius: 4px;
  padding: 3px 10px;
  font-size: 14px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--text-muted);
}

.clock-active { background: var(--accent); color: white; border-color: var(--accent); }

.game-over-banner {
  background: var(--accent);
  color: white;
  border-radius: 6px;
  padding: 8px 24px;
  font-size: 16px;
  font-weight: 700;
}

.play-sidebar {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-width: 0;
  max-width: 240px;
}

.play-moves {
  background: var(--bg-secondary);
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 8px;
  flex: 1;
  overflow: hidden;
}

.play-actions {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.play-actions button {
  background: var(--bg-elevated);
  border: 1px solid var(--border);
  border-radius: 5px;
  color: var(--text-secondary);
  padding: 8px 12px;
  cursor: pointer;
  font-size: 12px;
  text-align: left;
}

.play-actions button:disabled { opacity: 0.4; cursor: not-allowed; }
.play-actions button:not(:disabled):hover { background: var(--accent); color: white; border-color: var(--accent); }

.resign-btn { color: var(--text-muted); }
.new-game-btn { color: #e74c3c; border-color: rgba(231,76,60,0.3); }
.new-game-btn:hover { background: #e74c3c !important; color: white !important; border-color: #e74c3c !important; }
```

- [ ] **Step 5: Run tests — verify pass**

```bash
cd /home/micha/dev/chess_gui/frontend
npm test -- --watchAll=false --testPathPattern=PlayBoard
```
Expected: `PASS` — 5 tests.

- [ ] **Step 6: Commit**

```bash
git add frontend/src/components/PlayBoard.tsx frontend/src/components/PlayBoard.test.tsx frontend/src/styles/PlayBoard.css
git commit -m "feat: add PlayBoard component with setup, clocks, and engine moves"
```

---

## Task 13: Backend jest config and game-parser tests

**Files:**
- Create: `backend/src/chess-com/game-parser.test.ts`

- [ ] **Step 1: Write tests**

Create `backend/src/chess-com/game-parser.test.ts`:
```typescript
import { parseGamePGN } from './game-parser';

const SAMPLE_PGN = `[Event "Live Chess"]
[White "hikaru"]
[Black "magnuscarlsen"]
[Result "1/2-1/2"]
[TimeControl "300+3"]
[Date "2024.05.30"]

1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 1/2-1/2`;

describe('parseGamePGN', () => {
  test('extracts player names', () => {
    const game = parseGamePGN(SAMPLE_PGN);
    expect(game.white).toBe('hikaru');
    expect(game.black).toBe('magnuscarlsen');
  });

  test('extracts result', () => {
    expect(parseGamePGN(SAMPLE_PGN).result).toBe('1/2-1/2');
  });

  test('extracts time control', () => {
    expect(parseGamePGN(SAMPLE_PGN).timeControl).toBe('300+3');
  });

  test('parses moves into SAN array', () => {
    const { moves } = parseGamePGN(SAMPLE_PGN);
    expect(moves).toEqual(['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6']);
  });

  test('positions array has length = moves + 1', () => {
    const { positions, moves } = parseGamePGN(SAMPLE_PGN);
    expect(positions).toHaveLength(moves.length + 1);
  });

  test('first position is starting FEN', () => {
    const { positions } = parseGamePGN(SAMPLE_PGN);
    expect(positions[0]).toBe(
      'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
    );
  });

  test('positions update correctly after each move', () => {
    const { positions } = parseGamePGN(SAMPLE_PGN);
    expect(positions[1]).toContain('4P3'); // e4 played
  });
});
```

- [ ] **Step 2: Run backend tests — verify pass**

```bash
cd /home/micha/dev/chess_gui/backend
npm test
```
Expected: `PASS` — 7 tests.

- [ ] **Step 3: Commit**

```bash
git add backend/src/chess-com/game-parser.test.ts
git commit -m "test: add game-parser unit tests"
```

---

## Task 14: Run full test suite and smoke test

- [ ] **Step 1: Run all frontend tests**

```bash
cd /home/micha/dev/chess_gui/frontend
npm test -- --watchAll=false
```
Expected: all test suites `PASS`.

- [ ] **Step 2: Run all backend tests**

```bash
cd /home/micha/dev/chess_gui/backend
npm test
```
Expected: all test suites `PASS`.

- [ ] **Step 3: Start backend and verify health**

```bash
cd /home/micha/dev/chess_gui/backend
npm run build && npm start &
sleep 3
curl http://localhost:3001/health
```
Expected: `{"status":"ok",...}`

- [ ] **Step 4: Start frontend dev server**

```bash
cd /home/micha/dev/chess_gui/frontend
PORT=3000 npm start
```
Open http://localhost:3000 and verify:
- Dark theme loads by default
- Theme toggle switches to light
- Board tab: click a pawn, legal dots appear; click destination, pawn moves
- F key flips the board; R key resets
- Games tab: enter a chess.com username, fetch games, click Next button to step through moves
- Play tab: choose color + time, Start Game, play moves against engine

- [ ] **Step 5: Final commit**

```bash
git add -A
git commit -m "chore: chess GUI full upgrade complete"
```
