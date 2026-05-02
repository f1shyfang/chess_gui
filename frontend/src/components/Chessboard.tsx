import React, { useState, useEffect } from 'react';
import '../../../styles/Chessboard.css';

interface ChessboardProps {
  fen?: string;
  onMoveClick?: (fromSquare: string, toSquare: string) => void;
}

const PIECES: Record<string, string> = {
  'P': '♙', 'N': '♘', 'B': '♗', 'R': '♖', 'Q': '♕', 'K': '♔',
  'p': '♟', 'n': '♞', 'b': '♝', 'r': '♜', 'q': '♛', 'k': '♚'
};

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

interface Square {
  file: number;
  rank: number;
}

/**
 * Interactive chessboard component
 */
export const Chessboard: React.FC<ChessboardProps> = ({ 
  fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  onMoveClick 
}) => {
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [board, setBoard] = useState<(string | null)[][]>([]);
  const [validMoves, setValidMoves] = useState<Set<string>>(new Set());

  useEffect(() => {
    // Parse FEN and set board state
    const boardArray = fenToBoard(fen);
    setBoard(boardArray);
    setSelectedSquare(null);
    setValidMoves(new Set());
  }, [fen]);

  const fenToBoard = (fen: string): (string | null)[][] => {
    const boardPart = fen.split(' ')[0];
    const rows = boardPart.split('/');
    const board: (string | null)[][] = [];

    for (const row of rows) {
      const boardRow: (string | null)[] = [];
      for (const char of row) {
        if (/\d/.test(char)) {
          for (let i = 0; i < parseInt(char); i++) {
            boardRow.push(null);
          }
        } else {
          boardRow.push(char);
        }
      }
      board.push(boardRow);
    }
    return board;
  };

  const squareToCoords = (square: string): Square | null => {
    if (square.length !== 2) return null;
    const file = square.charCodeAt(0) - 'a'.charCodeAt(0);
    const rank = 8 - parseInt(square[1]);
    if (file < 0 || file > 7 || rank < 0 || rank > 7) return null;
    return { file, rank };
  };

  const coordsToSquare = (file: number, rank: number): string => {
    return String.fromCharCode('a'.charCodeAt(0) + file) + (8 - rank);
  };

  const handleSquareClick = (file: number, rank: number) => {
    const square = coordsToSquare(file, rank);

    if (selectedSquare) {
      const fromSquare = coordsToSquare(selectedSquare.file, selectedSquare.rank);
      if (fromSquare === square) {
        setSelectedSquare(null);
      } else {
        onMoveClick?.(fromSquare, square);
        setSelectedSquare(null);
      }
    } else {
      setSelectedSquare({ file, rank });
    }
  };

  return (
    <div className="chessboard">
      {board.map((row, rank) => (
        <div key={rank} className="board-row">
          {row.map((piece, file) => {
            const isLight = (file + rank) % 2 === 0;
            const isSelected = selectedSquare?.file === file && selectedSquare?.rank === rank;
            const square = coordsToSquare(file, rank);
            const isValid = validMoves.has(square);

            return (
              <div
                key={`${file}-${rank}`}
                className={`square ${isLight ? 'light' : 'dark'} ${isSelected ? 'selected' : ''} ${isValid ? 'valid' : ''}`}
                onClick={() => handleSquareClick(file, rank)}
              >
                <span className="coordinate">
                  {rank === 7 && <span className="file">{FILES[file]}</span>}
                  {file === 0 && <span className="rank">{RANKS[rank]}</span>}
                </span>
                {piece && <span className="piece">{PIECES[piece]}</span>}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
};

export default Chessboard;
