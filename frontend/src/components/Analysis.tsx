import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { EvalBar } from './EvalBar';
import { uciToSan, uciPvToSan } from '../hooks/useChessGame';
import '../styles/Analysis.css';

interface AnalysisProps {
  fen: string;
  depth?: number;
}

export const Analysis: React.FC<AnalysisProps> = ({ fen, depth = 15 }) => {
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!fen) return;
    setLoading(true);
    setError(null);
    const id = setTimeout(async () => {
      try {
        const analysis = await api.analyzePosition(fen, depth);
        setResult(analysis);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }, 500);
    return () => clearTimeout(id);
  }, [fen, depth]);

  if (loading) return <div className="analysis-placeholder">Analyzing...</div>;
  if (error) return <div className="analysis-placeholder analysis-error">Error: {error}</div>;
  if (!result) return <div className="analysis-placeholder">Waiting for analysis...</div>;

  const bestMoveSan = result.bestmove ? uciToSan(result.bestmove, fen) || result.bestmove : '?';
  const pvSan = result.pv?.length ? uciPvToSan(result.pv, fen) : [];
  const evalDisplay = result.mate != null
    ? `M${Math.abs(result.mate)}`
    : result.evaluation != null
    ? (result.evaluation >= 0 ? '+' : '') + (result.evaluation / 100).toFixed(2)
    : '0.00';

  return (
    <div className="analysis">
      <div className="analysis-eval-row">
        <EvalBar evaluation={result.evaluation} mate={result.mate} />
        <div className="analysis-cards">
          <div className="analysis-card">
            <div className="card-label">EVALUATION</div>
            <div className="card-value card-eval">{evalDisplay}</div>
          </div>
          <div className="analysis-card">
            <div className="card-label">BEST MOVE</div>
            <div className="card-value card-move">{bestMoveSan}</div>
          </div>
          {pvSan.length > 0 && (
            <div className="analysis-card analysis-card-wide">
              <div className="card-label">PRINCIPAL VARIATION</div>
              <div className="card-pv">
                {pvSan.map((san, i) => (
                  <span key={i} className={`pv-token ${i === 0 ? 'pv-best' : ''}`}>{san}</span>
                ))}
              </div>
            </div>
          )}
          <div className="analysis-card analysis-card-wide analysis-stats">
            <span>Nodes: {result.nodes?.toLocaleString()}</span>
            <span>NPS: {result.nps?.toLocaleString()}</span>
            <span>Depth: {result.depth}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analysis;
