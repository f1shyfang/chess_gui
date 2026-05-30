import React, { useState, useRef } from 'react';
import api from '../services/api';
import { Chessboard } from './Chessboard';
import { EvalBar } from './EvalBar';
import { MoveList } from './MoveList';
import { GameCard } from './GameCard';
import { useKeyboardNav } from '../hooks/useKeyboardNav';
import '../styles/GameViewer.css';

interface ParsedGame {
  white: string;
  black: string;
  result: string;
  timeControl: string;
  date: string;
  moves: string[];
  positions: string[];
}

interface GameEntry {
  white: { username: string };
  black: { username: string };
  parsed: ParsedGame;
}

export const GameViewer: React.FC = () => {
  const [username, setUsername] = useState('');
  const [games, setGames] = useState<GameEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [moveIndex, setMoveIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  const current = selectedIdx !== null ? games[selectedIdx] : null;
  const positions = current?.parsed.positions ?? [];
  const moves = current?.parsed.moves ?? [];
  const maxIndex = positions.length - 1;

  // Use a ref so keyboard callbacks always read the latest maxIndex without re-registering
  const maxIndexRef = useRef(maxIndex);
  maxIndexRef.current = maxIndex;
  const moveIndexRef = useRef(moveIndex);
  moveIndexRef.current = moveIndex;

  const fetchGames = async () => {
    if (!username.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.getUserRecentGames(username, 10);
      setGames(data);
      if (data.length > 0) { setSelectedIdx(0); setMoveIndex(0); }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const selectGame = (idx: number) => { setSelectedIdx(idx); setMoveIndex(0); };
  const prev  = () => setMoveIndex(i => Math.max(0, i - 1));
  const next  = () => setMoveIndex(i => Math.min(maxIndexRef.current, i + 1));
  const first = () => setMoveIndex(0);
  const last  = () => setMoveIndex(maxIndexRef.current);

  useKeyboardNav(
    { onPrev: prev, onNext: next, onFirst: first, onLast: last, onFlip: () => setFlipped(f => !f) },
    []
  );

  return (
    <div className="game-viewer">
      <div className="viewer-list">
        <div className="username-row">
          <input
            value={username}
            onChange={e => setUsername(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && fetchGames()}
            placeholder="chess.com username"
          />
          <button onClick={fetchGames} disabled={loading}>
            {loading ? '…' : 'Fetch'}
          </button>
        </div>
        {error && <div className="viewer-error">{error}</div>}
        <div className="game-list-scroll">
          {games.map((g, i) => (
            <GameCard
              key={i}
              game={g.parsed}
              isActive={i === selectedIdx}
              onClick={() => selectGame(i)}
            />
          ))}
        </div>
      </div>

      {current && (
        <div className="viewer-board-area">
          <div className="viewer-board-row">
            <EvalBar evaluation={null} mate={null} />
            <Chessboard
              fen={positions[moveIndex] ?? positions[0]}
              flipped={flipped}
              onSquareClick={() => {}}
            />
          </div>
          <div className="viewer-nav">
            <button onClick={first}  disabled={moveIndex === 0}>|◀</button>
            <button onClick={prev}   disabled={moveIndex === 0}>◀</button>
            <span className="move-counter">Move {moveIndex} / {maxIndex}</span>
            <button onClick={next}   disabled={moveIndex >= maxIndex}>▶</button>
            <button onClick={last}   disabled={moveIndex >= maxIndex}>▶|</button>
            <button onClick={() => setFlipped(f => !f)}>⇅</button>
          </div>
          <div className="shortcut-hint">← → Home End · F = flip</div>
        </div>
      )}

      {current && (
        <div className="viewer-sidebar">
          <div className="game-result-card">
            <div className="result-players">
              {current.parsed.white} vs {current.parsed.black}
            </div>
            <div className="result-value">{current.parsed.result}</div>
            <div className="result-meta">{current.parsed.timeControl} · {current.parsed.date}</div>
          </div>
          <MoveList
            moves={moves}
            currentIndex={moveIndex - 1}
            onSelect={i => setMoveIndex(i + 1)}
          />
        </div>
      )}
    </div>
  );
};

export default GameViewer;
