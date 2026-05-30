import { renderHook, act } from '@testing-library/react';
import { useChessGame, uciToSan, uciPvToSan } from './useChessGame';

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

describe('uciPvToSan', () => {
  test('converts a multi-move PV', () => {
    const result = uciPvToSan(['e2e4', 'e7e5', 'g1f3'], START_FEN);
    expect(result).toEqual(['e4', 'e5', 'Nf3']);
  });

  test('stops at first illegal move', () => {
    const result = uciPvToSan(['e2e4', 'e2e4'], START_FEN);
    expect(result).toEqual(['e4']);
  });
});
