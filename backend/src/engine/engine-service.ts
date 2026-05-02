import { UCIEngine } from './uci-wrapper';

export interface AnalysisResult {
  fen: string;
  depth: number;
  bestmove: string;
  evaluation: number | null;
  mate: number | null;
  pv: string[];
  nodes: number;
  nps: number;
}

/**
 * Service layer for engine analysis
 */
export class EngineService {
  private engine: UCIEngine;
  private analysisUpdates: Map<string, AnalysisResult> = new Map();

  constructor(enginePath: string) {
    this.engine = new UCIEngine({ path: enginePath });
  }

  /**
   * Initialize the engine
   */
  async initialize(): Promise<void> {
    await this.engine.initialize();
    console.log('UCI engine initialized successfully');
  }

  /**
   * Analyze a position
   */
  async analyzePosition(
    fen: string,
    depth: number = 20,
    movetime?: number
  ): Promise<AnalysisResult> {
    const result = await this.engine.analyzePosition(fen, depth, movetime);

    const analysis: AnalysisResult = {
      fen,
      depth,
      bestmove: result.bestmove,
      evaluation: null,
      mate: null,
      pv: result.bestmove ? [result.bestmove] : [],
      nodes: 0,
      nps: 0,
    };

    // Listen for info updates
    return new Promise((resolve) => {
      const infoHandler = (info: any) => {
        if (info.depth === depth) {
          if (info.score !== undefined) {
            analysis.evaluation = info.score;
          }
          if (info.mate !== undefined) {
            analysis.mate = info.mate;
          }
          if (info.pv) {
            analysis.pv = info.pv.split(' ');
          }
          if (info.nodes !== undefined) {
            analysis.nodes = info.nodes;
          }
          if (info.nps !== undefined) {
            analysis.nps = info.nps;
          }
        }
      };

      const bestmoveHandler = () => {
        this.engine.removeListener('info', infoHandler);
        resolve(analysis);
      };

      this.engine.on('info', infoHandler);
      this.engine.once('bestmove', bestmoveHandler);
    });
  }

  /**
   * Terminate the engine service
   */
  async shutdown(): Promise<void> {
    await this.engine.terminate();
  }
}

// Export singleton instance
export let engineService: EngineService | null = null;

export async function initializeEngineService(enginePath: string): Promise<EngineService> {
  engineService = new EngineService(enginePath);
  await engineService.initialize();
  return engineService;
}
