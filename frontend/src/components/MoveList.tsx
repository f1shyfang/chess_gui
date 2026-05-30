import React, { useEffect, useRef } from 'react';
import '../styles/MoveList.css';

interface MoveListProps {
  moves: string[];
  currentIndex: number; // half-move index (0-based); -1 = before any move
  onSelect: (index: number) => void;
}

export const MoveList: React.FC<MoveListProps> = ({ moves, currentIndex, onSelect }) => {
  const activeRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (activeRef.current && activeRef.current.scrollIntoView) {
      activeRef.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [currentIndex]);

  const pairs: [string, string | undefined][] = [];
  for (let i = 0; i < moves.length; i += 2) {
    pairs.push([moves[i], moves[i + 1]]);
  }

  return (
    <div className="move-list">
      {pairs.map((pair, pairIdx) => (
        <span key={pairIdx} className="move-pair">
          <span className="move-number">{pairIdx + 1}.</span>
          {pair.map((san, half) => {
            if (san === undefined) return null;
            const idx = pairIdx * 2 + half;
            const isCurrent = idx === currentIndex;
            return (
              <span
                key={half}
                ref={isCurrent ? activeRef : null}
                className={`move-token ${isCurrent ? 'current' : ''}`}
                onClick={() => onSelect(idx)}
              >
                {san}
              </span>
            );
          })}
        </span>
      ))}
    </div>
  );
};

export default MoveList;
