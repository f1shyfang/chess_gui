import axios, { AxiosInstance } from 'axios';

interface AnalysisResult {
  fen: string;
  depth: number;
  bestmove: string;
  evaluation: number | null;
  mate: number | null;
  pv: string[];
  nodes: number;
  nps: number;
}

interface GameData {
  event: string;
  white: string;
  black: string;
  result: string;
  moves: string[];
  positions: string[];
}

class APIClient {
  private axiosInstance: AxiosInstance;
  private baseURL: string;

  constructor(baseURL: string = 'http://localhost:3001/api') {
    this.baseURL = baseURL;
    this.axiosInstance = axios.create({
      baseURL,
      timeout: 30000,
    });
  }

  /**
   * Analyze a position with the engine
   */
  async analyzePosition(
    fen: string,
    depth: number = 15,
    movetime?: number
  ): Promise<AnalysisResult> {
    const response = await this.axiosInstance.post('/analysis', {
      fen,
      depth,
      movetime,
    });
    return response.data;
  }

  /**
   * Get engine status
   */
  async getEngineStatus() {
    const response = await this.axiosInstance.get('/analysis/status');
    return response.data;
  }

  /**
   * Get user's recent games from chess.com
   */
  async getUserRecentGames(username: string, limit: number = 10) {
    const response = await this.axiosInstance.get(`/games/${username}/recent`, {
      params: { limit },
    });
    return response.data;
  }

  /**
   * Parse a PGN string
   */
  async parseGame(pgn: string): Promise<GameData> {
    const response = await this.axiosInstance.post('/games/parse', { pgn });
    return response.data;
  }
}

export default new APIClient();
