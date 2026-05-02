import React, { useState, useEffect } from 'react';
import api from '../services/api';
import '../../styles/Analysis.css';

interface AnalysisProps {
  fen: string;
  depth?: number;
}

export const Analysis: React.FC<AnalysisProps> = ({ fen, depth = 15 }) => {
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!fen) return;

    const analyze = async () => {
      setLoading(true);
      setError(null);
      try {
        const analysis = await api.analyzePosition(fen, depth);
        setResult(analysis);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    // Debounce analysis to avoid too many requests
    const timeoutId = setTimeout(analyze, 500);
    return () => clearTimeout(timeoutId);
  }, [fen, depth]);

  if (loading) return <div className="analysis loading">Analyzing...</div>;
  if (error) return <div className="analysis error">Error: {error}</div>;
  if (!result) return <div className="analysis">Waiting for analysis...</div>;

  const evalDisplay = result.mate !== null 
    ? `Mate in ${result.mate}` 
    : `${result.evaluation?.toFixed(2) || '?'}`;

  return (
    <div className="analysis">
      <div className="analysis-header">
        <h3>Engine Analysis (Depth {result.depth})</h3>
      </div>
      <div className="analysis-content">
        <div className="eval-box">
          <div className="eval-label">Evaluation</div>
          <div className="eval-value">{evalDisplay}</div>
        </div>
        <div className="best-move-box">
          <div className="move-label">Best Move</div>
          <div className="move-value">{result.bestmove || '?'}</div>
        </div>
        {result.pv && result.pv.length > 0 && (
          <div className="pv-box">
            <div className="pv-label">Variation</div>
            <div className="pv-value">{result.pv.slice(0, 5).join(' ')}</div>
          </div>
        )}
        <div className="stats">
          <div>Nodes: {result.nodes?.toLocaleString() || '?'}</div>
          <div>NPS: {result.nps?.toLocaleString() || '?'}</div>
        </div>
      </div>
    </div>
  );
};

export default Analysis;
