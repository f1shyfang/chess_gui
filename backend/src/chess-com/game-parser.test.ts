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
