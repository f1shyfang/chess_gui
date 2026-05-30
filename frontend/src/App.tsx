import React, { useState } from 'react';
import { Chessboard } from './components/Chessboard';
import { Analysis } from './components/Analysis';
import { GameViewer } from './components/GameViewer';
import { PlayBoard } from './components/PlayBoard';
import { useChessGame } from './hooks/useChessGame';
import { useTheme } from './hooks/useTheme';
import { useKeyboardNav } from './hooks/useKeyboardNav';
import './styles/App.css';

type Tab = 'board' | 'games' | 'play';

export const App: React.FC = () => {
  const { theme, toggleTheme } = useTheme();
  const [tab, setTab] = useState<Tab>('board');
  const [depth, setDepth] = useState(15);
  const [flipped, setFlipped] = useState(false);
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [legalSquares, setLegalSquares] = useState<string[]>([]);
  const [lastMove, setLastMove] = useState<{ from: string; to: string } | null>(null);

  const game = useChessGame();

  const handleSquareClick = (sq: string) => {
    if (selectedSquare) {
      if (sq === selectedSquare) {
        setSelectedSquare(null);
        setLegalSquares([]);
      } else if (legalSquares.includes(sq)) {
        const toRank = sq[1];
        const promotion = toRank === '8' || toRank === '1' ? 'q' : undefined;
        game.move(selectedSquare, sq, promotion);
        setLastMove({ from: selectedSquare, to: sq });
        setSelectedSquare(null);
        setLegalSquares([]);
      } else {
        const moves = game.legalMoves(sq);
        if (moves.length > 0) {
          setSelectedSquare(sq);
          setLegalSquares(moves);
        } else {
          setSelectedSquare(null);
          setLegalSquares([]);
        }
      }
    } else {
      const moves = game.legalMoves(sq);
      if (moves.length > 0) {
        setSelectedSquare(sq);
        setLegalSquares(moves);
      }
    }
  };

  const handleReset = () => {
    game.reset();
    setSelectedSquare(null);
    setLegalSquares([]);
    setLastMove(null);
  };

  useKeyboardNav(
    {
      onFlip: () => setFlipped(f => !f),
      onReset: tab === 'board' ? handleReset : undefined,
      enabled: tab === 'board',
    },
    [tab]
  );

  return (
    <div className="app">
      <header className="app-header">
        <span className="app-logo">♟ Chess GUI</span>
        <nav className="app-nav">
          {(['board', 'games', 'play'] as Tab[]).map(t => (
            <button
              key={t}
              className={`nav-btn ${tab === t ? 'active' : ''}`}
              onClick={() => setTab(t)}
            >
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </nav>
        <button className="theme-toggle" onClick={toggleTheme}>
          {theme === 'dark' ? '☀ Light' : '🌙 Dark'}
        </button>
      </header>

      <main className="app-main">
        {tab === 'board' && (
          <div className="board-tab">
            <div className="board-center">
              <Chessboard
                fen={game.fen}
                selectedSquare={selectedSquare}
                legalSquares={legalSquares}
                lastMove={lastMove}
                flipped={flipped}
                onSquareClick={handleSquareClick}
              />
              <div className="board-controls">
                <button onClick={handleReset}>Reset</button>
                <button onClick={() => setFlipped(f => !f)}>⇅ Flip</button>
                <span className="shortcut-hint">R = reset · F = flip</span>
              </div>
              <div className="fen-display">
                <label>FEN</label>
                <input
                  type="text"
                  value={game.fen}
                  onChange={e => game.loadFEN(e.target.value)}
                  spellCheck={false}
                />
              </div>
            </div>
            <div className="board-sidebar">
              <div className="depth-control">
                <label>Engine Depth: {depth}</label>
                <input
                  type="range" min="1" max="20" value={depth}
                  onChange={e => setDepth(parseInt(e.target.value))}
                />
              </div>
              <Analysis fen={game.fen} depth={depth} />
            </div>
          </div>
        )}
        {tab === 'games' && <GameViewer />}
        {tab === 'play' && <PlayBoard />}
      </main>
    </div>
  );
};

export default App;
