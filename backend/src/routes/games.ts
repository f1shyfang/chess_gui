import { Router, Request, Response } from 'express';
import { ChessComClient } from '../chess-com/api-client';
import { parseGamePGN } from '../chess-com/game-parser';

const router = Router();
const chessComClient = new ChessComClient();

/**
 * Get user info
 * GET /api/games/:username
 */
router.get('/:username', async (req: Request, res: Response) => {
  try {
    const { username } = req.params;
    const user = await chessComClient.getUser(username);
    res.json(user);
  } catch (err: any) {
    res.status(404).json({ error: err.message });
  }
});

/**
 * Get user's recent games
 * GET /api/games/:username/recent
 * Query: ?limit=10
 */
router.get('/:username/recent', async (req: Request, res: Response) => {
  try {
    const { username } = req.params;
    const limit = Math.min(parseInt(req.query.limit as string) || 10, 50);

    const games = await chessComClient.getUserRecentGames(username, limit);
    const parsed = games.map(game => ({
      ...game,
      parsed: parseGamePGN(game.pgn),
    }));

    res.json(parsed);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

/**
 * Parse a game
 * POST /api/games/parse
 * Body: { pgn: string }
 */
router.post('/parse', (req: Request, res: Response) => {
  try {
    const { pgn } = req.body;
    if (!pgn) {
      return res.status(400).json({ error: 'PGN is required' });
    }

    const parsed = parseGamePGN(pgn);
    res.json(parsed);
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
