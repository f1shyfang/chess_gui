import { useRef, useState, useCallback } from 'react';
import { Chess, Square } from 'chess.js';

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
    const dests = ref.current.moves({ square: square as Square, verbose: true }).map((m: any) => m.to);
    return [...new Set(dests)];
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
