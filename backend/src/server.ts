import express, { Express, Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { initializeEngineService } from './engine/engine-service';
import analysisRoutes from './routes/analysis';
import gamesRoutes from './routes/games';

// Load environment variables
dotenv.config();

const PORT = process.env.PORT || 3001;
const ENGINE_PATH = process.env.ENGINE_PATH || path.join(__dirname, '../../chess_solver/build/chess_engine');

const app: Express = express();

// Middleware
app.use(cors());
app.use(express.json());

// Health check
app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API routes
app.use('/api/analysis', analysisRoutes);
app.use('/api/games', gamesRoutes);

// Error handling middleware
app.use((err: any, req: Request, res: Response, next: any) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Initialize and start server
async function startServer() {
  try {
    console.log('Initializing UCI engine at:', ENGINE_PATH);
    await initializeEngineService(ENGINE_PATH);
    
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`Endpoints:`);
      console.log(`  GET  /health`);
      console.log(`  GET  /api/analysis/status`);
      console.log(`  POST /api/analysis (fen, depth, movetime)`);
      console.log(`  GET  /api/games/:username`);
      console.log(`  GET  /api/games/:username/recent?limit=10`);
      console.log(`  POST /api/games/parse (pgn)`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('Shutting down gracefully...');
  process.exit(0);
});

startServer();
