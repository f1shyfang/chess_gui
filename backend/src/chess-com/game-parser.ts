import { Chess } from 'chess.js';

export interface ParsedGame {
  event: string;
  site: string;
  date: string;
  round: string;
  white: string;
  black: string;
  result: string;
  timeControl: string;
  moves: string[];
  positions: string[]; // FEN at each move
}

/**
 * Parse PGN format games
 */
export function parseGamePGN(pgn: string): ParsedGame {
  const chess = new Chess();
  
  // Extract headers
  const headerRegex = /\[(\w+)\s+"([^"]*?)"\]/g;
  const headers: any = {};
  let match;

  while ((match = headerRegex.exec(pgn)) !== null) {
    headers[match[1]] = match[2];
  }

  // Extract moves
  const moveText = pgn.split('\n').filter(line => !line.startsWith('[')).join(' ');
  const moves: string[] = [];
  const positions: string[] = [chess.fen()];

  // Parse moves from move text - remove move numbers and game result
  const cleanMoveText = moveText
    .replace(/\d+\./g, ' ') // Remove move numbers
    .replace(/[0-1]\/[0-1]-[0-1]\/[0-1]/g, '') // Remove result like 1/2-1/2
    .replace(/\*/g, '') // Remove * marker
    .trim();

  // Extract all move tokens
  const moveTokens = cleanMoveText
    .split(/\s+/)
    .filter(token => token && !token.startsWith('['));

  // Play each move
  for (const moveToken of moveTokens) {
    try {
      chess.move(moveToken);
      moves.push(moveToken);
      positions.push(chess.fen());
    } catch (e) {
      // Skip invalid moves silently
    }
  }

  return {
    event: headers.Event || 'Unknown',
    site: headers.Site || 'Unknown',
    date: headers.Date || 'Unknown',
    round: headers.Round || '?',
    white: headers.White || 'Unknown',
    black: headers.Black || 'Unknown',
    result: headers.Result || '*',
    timeControl: headers.TimeControl || '?',
    moves,
    positions,
  };
}

/**
 * Get FEN for a specific move number in a game
 */
export function getFENAtMove(pgn: string, moveNumber: number): string {
  const game = parseGamePGN(pgn);
  return game.positions[moveNumber] || game.positions[0];
}
