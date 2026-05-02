import React, { useState } from 'react';
import api from '../services/api';
import Chessboard from './Chessboard';
import '../../styles/GameViewer.css';

interface Game {
  url: string;
  pgn: string;
  moves: string[];
}

export const GameViewer: React.FC = () => {
  const [username, setUsername] = useState('');
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedGameIndex, setSelectedGameIndex] = useState<number | null>(null);
  const [moveIndex, setMoveIndex] = useState(0);

  const handleFetchGames = async () => {
    if (!username.trim()) {
      setError('Please enter a username');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const fetchedGames = await api.getUserRecentGames(username, 10);
      setGames(fetchedGames);
      if (fetchedGames.length > 0) {
        setSelectedGameIndex(0);
        setMoveIndex(0);
      }
    } catch (err: any) {
      setError(`Failed to fetch games: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  const currentGame = selectedGameIndex !== null ? games[selectedGameIndex] : null;

  return (
    <div className="game-viewer">
      <h2>Chess.com Games</h2>

      <div className="game-controls">
        <div className="username-input">
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Enter chess.com username"
            onKeyDown={(e) => e.key === 'Enter' && handleFetchGames()}
          />
          <button onClick={handleFetchGames} disabled={loading}>
            {loading ? 'Loading...' : 'Fetch Games'}
          </button>
        </div>

        {error && <div className="error-message">{error}</div>}

        {games.length > 0 && (
          <div className="game-list">
            <h3>Recent Games ({games.length})</h3>
            <div className="games-grid">
              {games.map((game, idx) => (
                <div
                  key={idx}
                  className={`game-card ${selectedGameIndex === idx ? 'active' : ''}`}
                  onClick={() => {
                    setSelectedGameIndex(idx);
                    setMoveIndex(0);
                  }}
                >
                  <div className="game-info">Game {idx + 1}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {currentGame && (
        <div className="game-viewer-board">
          <Chessboard />
          <div className="game-replay">
            <div className="moves-display">
              <h3>Moves</h3>
              <div className="moves-list">
                {currentGame.moves.map((move, idx) => (
                  <span
                    key={idx}
                    className={`move ${idx === moveIndex ? 'current' : ''}`}
                    onClick={() => setMoveIndex(idx)}
                  >
                    {idx % 2 === 0 ? `${Math.floor(idx / 2) + 1}.` : ''} {move}
                  </span>
                ))}
              </div>
            </div>

            <div className="replay-controls">
              <button
                onClick={() => setMoveIndex(Math.max(0, moveIndex - 1))}
                disabled={moveIndex === 0}
              >
                ← Back
              </button>
              <span className="move-counter">
                Move {moveIndex + 1} of {currentGame.moves.length}
              </span>
              <button
                onClick={() => setMoveIndex(Math.min(currentGame.moves.length - 1, moveIndex + 1))}
                disabled={moveIndex >= currentGame.moves.length - 1}
              >
                Next →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GameViewer;
