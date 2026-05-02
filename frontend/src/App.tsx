import React, { useState } from 'react';
import Chessboard from './components/Chessboard';
import Analysis from './components/Analysis';
import GameViewer from './components/GameViewer';
import '../styles/App.css';

type View = 'board' | 'games';

export const App: React.FC = () => {
  const [currentFen, setCurrentFen] = useState(
    'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
  );
  const [currentView, setCurrentView] = useState<View>('board');
  const [depth, setDepth] = useState(15);

  return (
    <div className="app">
      <header className="app-header">
        <h1>♟ Chess GUI</h1>
        <nav className="app-nav">
          <button 
            className={`nav-btn ${currentView === 'board' ? 'active' : ''}`}
            onClick={() => setCurrentView('board')}
          >
            Board
          </button>
          <button 
            className={`nav-btn ${currentView === 'games' ? 'active' : ''}`}
            onClick={() => setCurrentView('games')}
          >
            Games
          </button>
        </nav>
      </header>

      <main className="app-main">
        {currentView === 'board' && (
          <div className="board-view">
            <div className="board-section">
              <Chessboard 
                fen={currentFen}
                onMoveClick={(from, to) => {
                  console.log(`Move: ${from} -> ${to}`);
                }}
              />
            </div>
            <div className="controls-section">
              <div className="depth-control">
                <label>Engine Depth: {depth}</label>
                <input
                  type="range"
                  min="1"
                  max="20"
                  value={depth}
                  onChange={(e) => setDepth(parseInt(e.target.value))}
                />
              </div>
              <div className="fen-input">
                <label>FEN Position:</label>
                <input
                  type="text"
                  value={currentFen}
                  onChange={(e) => setCurrentFen(e.target.value)}
                  placeholder="Enter FEN position"
                />
              </div>
              <button 
                className="btn btn-primary"
                onClick={() => setCurrentFen('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1')}
              >
                Reset Board
              </button>
            </div>
          </div>
        )}

        {currentView === 'board' && (
          <div className="analysis-section">
            <Analysis fen={currentFen} depth={depth} />
          </div>
        )}

        {currentView === 'games' && (
          <div className="games-view">
            <GameViewer />
          </div>
        )}
      </main>

      <footer className="app-footer">
        <p>Chess GUI v1.0 • UCI Engine Analysis</p>
      </footer>
    </div>
  );
};

export default App;
