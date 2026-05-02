import axios, { AxiosInstance } from 'axios';

interface ChessComUser {
  username: string;
  userTitle?: string;
  rating: number;
  country?: string;
}

interface ChessComGame {
  url: string;
  pgn: string;
  time_control: string;
  end_time: number;
  rated: boolean;
  accuracies?: {
    white: number;
    black: number;
  };
  white: {
    rating: number;
    result: string;
    username: string;
  };
  black: {
    rating: number;
    result: string;
    username: string;
  };
}

/**
 * Client for Chess.com Public API
 */
export class ChessComClient {
  private axiosInstance: AxiosInstance;
  private baseURL: string;
  private cache: Map<string, any> = new Map();
  private cacheTTL: number = 3600000; // 1 hour

  constructor(baseURL: string = 'https://api.chess.com/pub') {
    this.baseURL = baseURL;
    this.axiosInstance = axios.create({
      baseURL,
      timeout: 10000,
    });
  }

  /**
   * Get user profile
   */
  async getUser(username: string): Promise<ChessComUser> {
    const cacheKey = `user:${username}`;
    const cached = this.getCache(cacheKey);
    if (cached) return cached;

    try {
      const response = await this.axiosInstance.get(`/player/${username}`);
      const user = {
        username: response.data.username,
        userTitle: response.data.title,
        rating: response.data.rating || 0,
        country: response.data.country,
      };

      this.setCache(cacheKey, user);
      return user;
    } catch (err: any) {
      throw new Error(`Failed to fetch user ${username}: ${err.message}`);
    }
  }

  /**
   * Get user's game archives (URLs to monthly PGN files)
   */
  async getUserGameArchives(username: string): Promise<string[]> {
    const cacheKey = `archives:${username}`;
    const cached = this.getCache(cacheKey);
    if (cached) return cached;

    try {
      const response = await this.axiosInstance.get(`/player/${username}/games/archives`);
      const archives = response.data.archives || [];
      this.setCache(cacheKey, archives);
      return archives;
    } catch (err: any) {
      throw new Error(`Failed to fetch archives for ${username}: ${err.message}`);
    }
  }

  /**
   * Get games from a specific month
   */
  async getGamesFromArchive(archiveUrl: string): Promise<ChessComGame[]> {
    const cacheKey = `archive:${archiveUrl}`;
    const cached = this.getCache(cacheKey);
    if (cached) return cached;

    try {
      const response = await axios.get(archiveUrl, {
        timeout: 10000,
      });
      const games = response.data.games || [];
      this.setCache(cacheKey, games);
      return games;
    } catch (err: any) {
      throw new Error(`Failed to fetch archive ${archiveUrl}: ${err.message}`);
    }
  }

  /**
   * Get user's recent games
   */
  async getUserRecentGames(username: string, limit: number = 10): Promise<ChessComGame[]> {
    try {
      const archives = await this.getUserGameArchives(username);
      const games: ChessComGame[] = [];

      // Get most recent archives first
      for (let i = archives.length - 1; i >= 0 && games.length < limit; i--) {
        const archiveGames = await this.getGamesFromArchive(archives[i]);
        games.push(...archiveGames.reverse());
      }

      return games.slice(0, limit);
    } catch (err) {
      throw err;
    }
  }

  /**
   * Cache management
   */
  private getCache(key: string): any {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < this.cacheTTL) {
      return cached.data;
    }
    this.cache.delete(key);
    return null;
  }

  private setCache(key: string, data: any): void {
    this.cache.set(key, { data, timestamp: Date.now() });
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.cache.clear();
  }
}
