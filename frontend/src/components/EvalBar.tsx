import React from 'react';
import '../styles/EvalBar.css';

interface EvalBarProps {
  evaluation: number | null; // centipawns, positive = white advantage
  mate: number | null;       // positive = white wins, negative = black wins
}

function toWhitePct(evaluation: number | null, mate: number | null): number {
  if (mate !== null) return mate > 0 ? 95 : 5;
  if (evaluation === null) return 50;
  const pawns = evaluation / 100;
  return 50 + (pawns / (Math.abs(pawns) + 4)) * 50;
}

function evalLabel(evaluation: number | null, mate: number | null): string {
  if (mate !== null) return `M${Math.abs(mate)}`;
  if (evaluation === null) return '0.00';
  const sign = evaluation >= 0 ? '+' : '';
  return sign + (evaluation / 100).toFixed(2);
}

export const EvalBar: React.FC<EvalBarProps> = ({ evaluation, mate }) => {
  const whitePct = toWhitePct(evaluation, mate);
  const blackPct = 100 - whitePct;

  return (
    <div className="eval-bar">
      <div className="eval-label-top">{whitePct < 50 ? evalLabel(evaluation, mate) : ''}</div>
      <div className="eval-track">
        <div className="eval-black" style={{ flexGrow: blackPct }} />
        <div className="eval-white" style={{ flexGrow: whitePct }} />
      </div>
      <div className="eval-label-bottom">{whitePct >= 50 ? evalLabel(evaluation, mate) : ''}</div>
    </div>
  );
};

export default EvalBar;
