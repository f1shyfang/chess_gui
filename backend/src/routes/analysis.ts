import { Router, Request, Response } from 'express';
import { engineService } from '../engine/engine-service';

const router = Router();

/**
 * Analyze a position
 * POST /api/analysis
 * Body: { fen: string, depth?: number, movetime?: number }
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const { fen, depth = 20, movetime } = req.body;

    if (!fen) {
      return res.status(400).json({ error: 'FEN is required' });
    }

    if (!engineService) {
      return res.status(500).json({ error: 'Engine service not initialized' });
    }

    const analysis = await engineService.analyzePosition(fen, depth, movetime);
    res.json(analysis);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

/**
 * Get engine status
 * GET /api/analysis/status
 */
router.get('/status', (req: Request, res: Response) => {
  res.json({
    ready: !!engineService,
    version: '1.0.0',
  });
});

export default router;
