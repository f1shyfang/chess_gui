import React from 'react';
import '../styles/GameCard.css';

interface GameCardProps {
  game: {
    white: string;
    black: string;
    result: string;
    timeControl?: string;
    date?: string;
  };
  isActive: boolean;
  onClick: () => void;
}

function formatResult(result: string): string {
  if (result === '1-0') return '1–0';
  if (result === '0-1') return '0–1';
  if (result === '1/2-1/2') return '½–½';
  return result;
}

function formatDate(date?: string): string {
  if (!date || date === 'Unknown') return '';
  return date.replace(/\./g, '-');
}

export const GameCard: React.FC<GameCardProps> = ({ game, isActive, onClick }) => (
  <div className={`game-card ${isActive ? 'active' : ''}`} onClick={onClick}>
    <div className="game-card-players">
      <span className="player white-player">{game.white}</span>
      <span className="game-result">{formatResult(game.result)}</span>
      <span className="player black-player">{game.black}</span>
    </div>
    <div className="game-card-meta">
      {game.timeControl && <span>{game.timeControl}</span>}
      {game.date && <span>{formatDate(game.date)}</span>}
    </div>
  </div>
);

export default GameCard;
