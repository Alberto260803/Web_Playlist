import './Result.css';
import { useState } from 'react';
import { useTournament } from '../contextos/TournamentContext.jsx';
import VideoBattle from '../torneo/VideoBattle.jsx';
import CardTabs from './CardTabs.jsx';
import { pickTieBreakSongs } from '../utils/rounds.js';

const Result = () => {
  const {
    names, scores, rounds, videosByPlaylist,
    winner, tieIndices, wonByTiebreak,
    finalizeWinner, activateIndex, hoverIndex, getBrokenIds, goHome, rematch,
  } = useTournament();

  const [selected, setSelected] = useState(0); // pestaña visible en pantallas estrechas

  // Las canciones del desempate se eligen una sola vez, al entrar
  const [tieSongs] = useState(() =>
    tieIndices.length > 1 ? pickTieBreakSongs(videosByPlaylist, tieIndices, rounds, getBrokenIds()) : {}
  );

  // ---------- EMPATE ----------
  if (tieIndices.length > 1) {
    return (
      <div className="result">
        <div className="topbar">
          <button className="home-btn" onClick={goHome}>← Inicio</button>
          <div className="round-title"><h2>Empate</h2></div>
          <span />
        </div>
        <p className="result-sub">Una canción al azar de cada playlist empatada. Elige la que más te guste.</p>

        <CardTabs
          items={tieIndices.map((idx) => ({ idx, label: names[idx] }))}
          selected={selected}
          onSelect={(position) => {
            setSelected(position);
            activateIndex(tieIndices[position]);
          }}
        />

        <div className="battle-grid tabbed" data-count={tieIndices.length}>
          {tieIndices.map((idx, position) => (
            <div key={idx} className={`battle-cell${selected === position ? ' is-selected' : ''}`}>
              <div data-idx={idx} className="battle-item" onMouseEnter={() => hoverIndex(idx)}>
                <h3>{names[idx]}</h3>
                {tieSongs[idx] ? (
                  <>
                    <VideoBattle videoId={tieSongs[idx].id} index={idx} />
                    <div className="card-footer">
                      <button className="vote-btn" onClick={() => finalizeWinner(idx)}>Votar</button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="empty-slot">Sin canción</div>
                    <div className="card-footer" />
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ---------- GANADORA ----------
  const ranking = names
    .map((name, i) => ({ name, i, score: scores[i] }))
    .sort((a, b) => b.score - a.score || Number(b.i === winner) - Number(a.i === winner));
  const maxScore = Math.max(...scores, 1);

  return (
    <div className="result">
      <div className="topbar">
        <button className="home-btn" onClick={goHome}>← Inicio</button>
        <span />
        <span />
      </div>

      <div className="winner-card">
        <div className="trophy">🏆</div>
        <span className="winner-label">Playlist ganadora</span>
        <h2 className="winner-name">{names[winner]}</h2>
        <p className="winner-score">
          {scores[winner]} de {rounds.length} enfrentamientos
          {wonByTiebreak && ' · decidido en el desempate'}
        </p>
      </div>

      <div className="ranking">
        <h3>Clasificación final</h3>
        {ranking.map((row, pos) => (
          <div
            key={row.i}
            data-idx={row.i}
            className={`rank-row${row.i === winner ? ' is-winner' : ''}`}
          >
            <span className="rank-pos">{pos + 1}</span>
            <span className="rank-name">{row.name}</span>
            <div className="rank-bar">
              <div className="rank-fill" style={{ width: `${(row.score / maxScore) * 100}%` }} />
            </div>
            <span className="rank-score">{row.score}</span>
          </div>
        ))}
      </div>

      <div className="result-actions">
        <button className="btn-primary" onClick={rematch}>Revancha</button>
        <button className="btn-secondary" onClick={goHome}>Nueva batalla</button>
      </div>
    </div>
  );
};

export default Result;