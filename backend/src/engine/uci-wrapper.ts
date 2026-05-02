import { spawn, ChildProcess } from 'child_process';
import { EventEmitter } from 'events';

interface EngineOptions {
  path: string;
  timeout?: number;
}

interface EngineResponse {
  type: 'info' | 'bestmove' | 'error';
  data: any;
}

/**
 * Wrapper for communicating with UCI chess engine via stdin/stdout
 */
export class UCIEngine extends EventEmitter {
  private process: ChildProcess | null = null;
  private ready = false;
  private isAnalyzing = false;
  private buffer = '';
  private options: EngineOptions;

  constructor(options: EngineOptions) {
    super();
    this.options = options;
  }

  /**
   * Spawn and initialize the UCI engine
   */
  async initialize(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        this.process = spawn(this.options.path, [], {
          stdio: ['pipe', 'pipe', 'pipe'],
        });

        this.process.stdout?.on('data', (data) => this.handleEngineOutput(data));
        this.process.stderr?.on('data', (data) => console.error('Engine stderr:', data.toString()));
        this.process.on('error', (err) => {
          console.error('Engine process error:', err);
          reject(err);
        });
        this.process.on('exit', (code) => {
          console.log(`Engine process exited with code ${code}`);
          this.process = null;
          this.ready = false;
        });

        // Send UCI command and wait for readyok
        this.write('uci');
        
        const uciTimeout = setTimeout(() => {
          reject(new Error('UCI engine initialization timeout'));
        }, 5000);

        this.once('uciok', () => {
          clearTimeout(uciTimeout);
          this.ready = true;
          resolve();
        });
      } catch (err) {
        reject(err);
      }
    });
  }

  /**
   * Send a command to the engine
   */
  private write(command: string): void {
    if (!this.process || !this.process.stdin) {
      throw new Error('Engine process not running');
    }
    this.process.stdin.write(command + '\n');
  }

  /**
   * Parse and handle engine output
   */
  private handleEngineOutput(data: Buffer): void {
    this.buffer += data.toString();
    const lines = this.buffer.split('\n');
    this.buffer = lines.pop() || '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;

      if (trimmed === 'uciok') {
        this.emit('uciok');
      } else if (trimmed === 'readyok') {
        this.emit('readyok');
      } else if (trimmed.startsWith('info')) {
        this.parseInfoLine(trimmed);
      } else if (trimmed.startsWith('bestmove')) {
        this.parseBestmoveLine(trimmed);
      }
    }
  }

  /**
   * Parse engine info line (depth, nodes, score, pv)
   */
  private parseInfoLine(line: string): void {
    const info: any = { type: 'info' };
    const parts = line.split(/\s+/);

    for (let i = 1; i < parts.length; i++) {
      switch (parts[i]) {
        case 'depth':
          info.depth = parseInt(parts[++i]);
          break;
        case 'nodes':
          info.nodes = parseInt(parts[++i]);
          break;
        case 'nps':
          info.nps = parseInt(parts[++i]);
          break;
        case 'time':
          info.time = parseInt(parts[++i]);
          break;
        case 'score':
          if (parts[i + 1] === 'cp') {
            info.score = parseInt(parts[i + 2]) / 100;
            i += 2;
          } else if (parts[i + 1] === 'mate') {
            info.mate = parseInt(parts[i + 2]);
            i += 2;
          }
          break;
        case 'pv':
          info.pv = parts.slice(i + 1).join(' ');
          i = parts.length;
          break;
      }
    }

    this.emit('info', info);
  }

  /**
   * Parse bestmove line
   */
  private parseBestmoveLine(line: string): void {
    const parts = line.split(/\s+/);
    const bestmove = parts[1];
    const ponder = parts[3] || null;

    this.isAnalyzing = false;
    this.emit('bestmove', { bestmove, ponder });
  }

  /**
   * Analyze a position at given depth
   */
  async analyzePosition(fen: string, depth: number = 20, movetime?: number): Promise<{ bestmove: string; ponder?: string; info: any }> {
    if (!this.ready) throw new Error('Engine not initialized');

    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('Analysis timeout'));
      }, (movetime || 10000) + 1000);

      const infoHandler = (info: any) => {
        // Emit info for real-time updates
        this.emit('analysis-update', info);
      };

      const bestmoveHandler = (result: any) => {
        clearTimeout(timeout);
        this.removeListener('info', infoHandler);
        this.removeListener('bestmove', bestmoveHandler);
        resolve(result);
      };

      this.on('info', infoHandler);
      this.once('bestmove', bestmoveHandler);

      this.write(`position fen ${fen}`);
      this.isAnalyzing = true;
      
      if (movetime) {
        this.write(`go movetime ${movetime}`);
      } else {
        this.write(`go depth ${depth}`);
      }
    });
  }

  /**
   * Get current readiness
   */
  isReady(): boolean {
    return this.ready;
  }

  /**
   * Terminate the engine
   */
  async terminate(): Promise<void> {
    if (this.process) {
      this.write('quit');
      return new Promise((resolve) => {
        const timeout = setTimeout(() => {
          this.process?.kill();
          resolve();
        }, 2000);

        if (this.process) {
          this.process.on('exit', () => {
            clearTimeout(timeout);
            resolve();
          });
        } else {
          clearTimeout(timeout);
          resolve();
        }
      });
    }
  }
}
