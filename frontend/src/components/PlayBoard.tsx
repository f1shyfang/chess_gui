import React, { useState, useEffect, useRef, useCallback } from 'react';
import api from '../services/api';
import { Chessboard } from './Chessboard';
import { EvalBar } from './EvalBar';
import { MoveList } from './MoveList';
import { useChessGame } from '../hooks/useChessGame';
import { useKeyboardNav } from '../hooks/useKeyboardNav';
import '../styles/PlayBoard.css';

type Color = 'white' | 'black' | 'random';
type TimePreset = '3+0' | '5+3' | '10+0' | '∞';

function parseTime(preset: TimePreset): number | null {
  if (preset === '∞') return null;
  return parseInt(preset.split('+')[0]) * 60;
}

function parseIncrement(preset: TimePreset): number {
  if (preset === '∞') return 0;
  return parseInt(preset.split('+')[1] || '0');
}

export const PlayBoard: React.FC = () => {
  const [phase, setPhase] = useState<'setup' | 'playing'>('setup');
  const [colorChoice, setColorChoice] = useState<Color>('white');
  const [engineDepth, setEngineDepth] = useState(8);
  const [timePreset, setTimePreset] = useState<TimePreset>('5+3');
  const [playerColor, setPlayerColor] = useState<'w' | 'b'>('w');
  const [flipped, setFlipped] = useState(false);
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [legalSquares, setLegalSquares] = useState<string[]>([]);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);
  const [engineThinking, setEngineThinking] = useState(false);
  const [whiteTime, setWhiteTime] = useState<number | null>(null);
  const [blackTime, setBlackTime] = useState<number | null>(null);
  const [analysisResult, setAnalysisResult] = useState<any>(null);

  const game = useChessGame();
  const clockRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const engineDepthRef = useRef(engineDepth);
  const timePresetRef = useRef(timePreset);
  const playerColorRef = useRef(playerColor);
  const engineThinkingRef = useRef(false);

  useEffect(() => { engineDepthRef.current = engineDepth; }, [engineDepth]);
  useEffect(() => { timePresetRef.current = timePreset; }, [timePreset]);
  useEffect(() => { playerColorRef.current = playerColor; }, [playerColor]);

  const stopClock = useCallback(() => {
    if (clockRef.current) { clearInterval(clockRef.current); clockRef.current = null; }
  }, []);

  const startClock = useCallback((color: 'w' | 'b') => {
    stopClock();
    clockRef.current = setInterval(() => {
      if (color === 'w') {
        setWhiteTime(t => (t !== null && t > 0 ? t - 1 : t));
      } else {
        setBlackTime(t => (t !== null && t > 0 ? t - 1 : t));
      }
    }, 1000);
  }, [stopClock]);

  useEffect(() => () => stopClock(), [stopClock]);

  const triggerEngineMove = useCallback(async (fen: string, depth: number, engineColor: 'w' | 'b') => {
    setEngineThinking(true);
    engineThinkingRef.current = true;
    stopClock();
    try {
      const result = await api.analyzePosition(fen, depth);
      setAnalysisResult(result);
      if (result.bestmove && result.bestmove !== '(none)') {
        const from = result.bestmove.slice(0, 2);
        const to = result.bestmove.slice(2, 4);
        const promotion = result.bestmove[4];
        game.move(from, to, promotion);
        setLastMove({ from, to });
        const inc = parseIncrement(timePresetRef.current);
        if (engineColor === 'w') setWhiteTime(t => t !== null ? t + inc : null);
        else setBlackTime(t => t !== null ? t + inc : null);
      }
    } catch { /* engine error */ } finally {
      setEngineThinking(false);
      engineThinkingRef.current = false;
    }
  }, [game, stopClock]);

  const startGame = () => {
    const pc = colorChoice === 'random'
      ? (Math.random() > 0.5 ? 'w' : 'b')
      : colorChoice === 'white' ? 'w' : 'b';
    const secs = parseTime(timePreset);
    game.reset();
    setPlayerColor(pc);
    playerColorRef.current = pc;
    setFlipped(pc === 'b');
    setLastMove(null);
    setSelectedSquare(null);
    setLegalSquares([]);
    setWhiteTime(secs);
    setBlackTime(secs);
    setPhase('playing');
    if (pc === 'b') {
      triggerEngineMove(game.fen, engineDepth, 'w');
    } else if (secs !== null) {
      startClock('w');
    }
  };

  const handleSquareClick = (sq: string) => {
    if (engineThinking || game.turn !== playerColorRef.current || game.status !== 'playing') return;

    if (selectedSquare) {
      if (sq === selectedSquare) {
        setSelectedSquare(null); setLegalSquares([]);
      } else if (legalSquares.includes(sq)) {
        const san = game.move(selectedSquare, sq);
        if (san) {
          setLastMove({ from: selectedSquare, to: sq });
          const inc = parseIncrement(timePresetRef.current);
          if (playerColorRef.current === 'w') setWhiteTime(t => t !== null ? t + inc : null);
          else setBlackTime(t => t !== null ? t + inc : null);
          stopClock();
        }
        setSelectedSquare(null); setLegalSquares([]);
      } else {
        const moves = game.legalMoves(sq);
        setSelectedSquare(moves.length > 0 ? sq : null);
        setLegalSquares(moves);
      }
    } else {
      const moves = game.legalMoves(sq);
      if (moves.length > 0) { setSelectedSquare(sq); setLegalSquares(moves); }
    }
  };

  // Trigger engine move after player moves
  useEffect(() => {
    if (phase !== 'playing') return;
    if (game.status !== 'playing') { stopClock(); return; }
    const engineColor: 'w' | 'b' = playerColorRef.current === 'w' ? 'b' : 'w';
    if (game.turn === engineColor && !engineThinkingRef.current) {
      triggerEngineMove(game.fen, engineDepthRef.current, engineColor);
    } else if (game.turn === playerColorRef.current) {
      const secs = parseTime(timePresetRef.current);
      if (secs !== null) startClock(playerColorRef.current);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.fen, phase]);

  const handleTakeback = () => {
    game.takeback();
    setLastMove(null);
    setSelectedSquare(null);
    setLegalSquares([]);
    stopClock();
  };

  useKeyboardNav(
    { onFlip: () => setFlipped(f => !f), onTakeback: phase === 'playing' ? handleTakeback : undefined },
    [phase]
  );

  const formatTime = (secs: number | null) => {
    if (secs === null) return '∞';
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  if (phase === 'setup') {
    return (
      <div className="play-setup">
        <div className="setup-card">
          <div className="setup-title">Play vs Engine</div>

          <div className="setup-section">
            <div className="setup-label">PLAY AS</div>
            <div className="color-picker">
              {(['white', 'black', 'random'] as Color[]).map(c => (
                <button
                  key={c}
                  className={`color-btn ${colorChoice === c ? 'selected' : ''}`}
                  onClick={() => setColorChoice(c)}
                >
                  {c === 'white' ? '♔' : c === 'black' ? '♚' : '🎲'}
                  <span>{c.charAt(0).toUpperCase() + c.slice(1)}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="setup-section">
            <div className="setup-label">ENGINE DEPTH — {engineDepth}</div>
            <input
              type="range" min="1" max="20" value={engineDepth}
              onChange={e => setEngineDepth(parseInt(e.target.value))}
            />
            <div className="depth-hints"><span>Easy</span><span>Medium</span><span>Hard</span></div>
          </div>

          <div className="setup-section">
            <div className="setup-label">TIME CONTROL</div>
            <div className="time-presets">
              {(['3+0', '5+3', '10+0', '∞'] as TimePreset[]).map(t => (
                <button
                  key={t}
                  className={`preset-btn ${timePreset === t ? 'selected' : ''}`}
                  onClick={() => setTimePreset(t)}
                >{t}</button>
              ))}
            </div>
          </div>

          <button className="start-btn" onClick={startGame}>Start Game</button>
        </div>
      </div>
    );
  }

  const isPlayerTurn = game.turn === playerColor && game.status === 'playing' && !engineThinking;
  const engineLabel = `Engine (depth ${engineDepth})${engineThinking ? ' thinking…' : ''}`;

  return (
    <div className="play-active">
      <div className="play-board-area">
        <div className={`play-player ${game.turn !== playerColor && game.status === 'playing' ? 'active-turn' : ''}`}>
          <span>{engineLabel}</span>
          <span className={`clock ${game.turn !== playerColor ? 'clock-active' : ''}`}>
            {formatTime(playerColor === 'w' ? blackTime : whiteTime)}
          </span>
        </div>
        <div className="play-board-row">
          <EvalBar evaluation={analysisResult?.evaluation ?? null} mate={analysisResult?.mate ?? null} />
          <Chessboard
            fen={game.fen}
            selectedSquare={selectedSquare}
            legalSquares={isPlayerTurn ? legalSquares : []}
            lastMove={lastMove}
            flipped={flipped}
            onSquareClick={handleSquareClick}
          />
        </div>
        <div className={`play-player ${isPlayerTurn ? 'active-turn' : ''}`}>
          <span>You</span>
          <span className={`clock ${isPlayerTurn ? 'clock-active' : ''}`}>
            {formatTime(playerColor === 'w' ? whiteTime : blackTime)}
          </span>
        </div>
        {game.status !== 'playing' && (
          <div className="game-over-banner">
            {game.status === 'checkmate' ? 'Checkmate!' : 'Draw!'}
          </div>
        )}
      </div>

      <div className="play-sidebar">
        <div className="play-moves">
          <MoveList moves={game.history} currentIndex={game.history.length - 1} onSelect={() => {}} />
        </div>
        <div className="play-actions">
          <button onClick={handleTakeback} disabled={game.history.length < 2 || engineThinking}>
            Takeback
          </button>
          <button onClick={() => setPhase('setup')} className="resign-btn">Resign</button>
          <button onClick={() => { game.reset(); setPhase('setup'); }} className="new-game-btn">
            New Game
          </button>
        </div>
      </div>
    </div>
  );
};

export default PlayBoard;
