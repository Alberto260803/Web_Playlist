import { useEffect, useState } from 'react';
import VideoBattle from '../torneo/VideoBattle.jsx';
import CardTabs from './CardTabs.jsx';
import {
  fetchPlaylistVideos,
  fetchPlaylistTitle,
  extractPlaylistId,
  fetchPlayableIds,
  YouTubeError,
  describeYouTubeError,
} from '../utils/youtube.js';
import { buildPositionRounds, buildRandomRounds } from '../utils/rounds.js';
import './Tournament.css';
import { useTournament } from '../contextos/TournamentContext.jsx';

const Tournament = ({ playlists }) => {
  const {
    settings, names, rounds, roundIndex, votes, scores,
    activateIndex, hoverIndex, startTournament, replaceSong, vote, next, back, goTo, goHome,
  } = useTournament();

  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [jump, setJump] = useState('');
  const [jumpError, setJumpError] = useState('');
  const [tab, setTab] = useState({ round: null, index: 0 }); // pestaña elegida (por enfrentamiento)
  const apiKey = import.meta.env.VITE_YOUTUBE_API_KEY;

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      let infos;
      try {
        infos = await Promise.all(
          playlists.map(async (pl, i) => {
            const id = extractPlaylistId(pl.url);
            const [allVideos, title] = await Promise.all([
              fetchPlaylistVideos(id, apiKey),
              pl.name ? Promise.resolve(null) : fetchPlaylistTitle(id, apiKey),
            ]);

            // En modo aleatorio descartamos de antemano lo que no se puede reproducir.
            // (En modo posiciones no: quitar canciones desplazaría las posiciones.)
            let videos = allVideos;
            if (settings.mode === 'random') {
              const playable = await fetchPlayableIds(allVideos.map((v) => v.id), apiKey);
              if (playable) videos = allVideos.filter((v) => playable.has(v.id));
            }

            return { videos, name: pl.name || title || `Playlist ${i + 1}` };
          })
        );
      } catch (err) {
        if (cancelled) return;
        setError(
          err instanceof YouTubeError
            ? describeYouTubeError(err)
            : 'Ha ocurrido un error inesperado al cargar las playlists.'
        );
        return;
      }
      if (cancelled) return;

      const emptyIndex = infos.findIndex((info) => info.videos.length === 0);
      if (emptyIndex !== -1) {
        setError(`La playlist "${infos[emptyIndex].name}" no tiene ninguna canción que se pueda usar.`);
        return;
      }

      // Si dos playlists tienen el mismo nombre, las diferenciamos
      const rawNames = infos.map((info) => info.name);
      const finalNames = rawNames.map((n, i) => (rawNames.indexOf(n) !== i ? `${n} (${i + 1})` : n));

      const videosByPlaylist = infos.map((info) => info.videos);
      let newRounds;

      if (settings.mode === 'random') {
        newRounds = buildRandomRounds(videosByPlaylist, settings.matches);
        if (newRounds.length > 0 && newRounds.length < settings.matches) {
          setNotice(`Solo ${newRounds.length} enfrentamientos sin repetir (pediste ${settings.matches}).`);
        }
      } else {
        newRounds = buildPositionRounds(videosByPlaylist);
      }

      if (newRounds.length === 0) {
        setError('No hay canciones suficientes para crear enfrentamientos.');
        return;
      }

      startTournament({ names: finalNames, videosByPlaylist, rounds: newRounds });
    };

    load();
    return () => { cancelled = true; };
  }, [playlists, settings, apiKey, startTournament]);

  if (error) {
    return (
      <div className="tournament status-box">
        <p>{error}</p>
        <button className="btn-primary" onClick={goHome}>Volver</button>
      </div>
    );
  }

  if (roundIndex === null) {
    return (
      <div className="tournament status-box">
        <div className="spinner" />
        <p>Cargando playlists...</p>
      </div>
    );
  }

  const round = rounds[roundIndex];
  const progress = (roundIndex / rounds.length) * 100;
  const numbers = rounds.map((r) => r.number);
  const minNumber = Math.min(...numbers);
  const maxNumber = Math.max(...numbers);
  const jumpLabel = settings.mode === 'random' ? 'Ir al enfrentamiento' : 'Ir a la posición';

  // En pantallas estrechas solo se ve una playlist a la vez; en cada enfrentamiento se empieza por la primera
  const selected = tab.round === roundIndex ? tab.index : 0;
  const selectTab = (index) => {
    setTab({ round: roundIndex, index });
    activateIndex(index);
  };

  const handleJump = (e) => {
    e.preventDefault();
    if (goTo(Number(jump))) {
      setJump('');
      setJumpError('');
    } else {
      setJumpError(`No existe (de ${minNumber} a ${maxNumber}).`);
    }
  };

  return (
    <div className="tournament">
      <div className="topbar">
        <button className="home-btn" onClick={goHome}>← Inicio</button>
        <div className="round-title">
          <h2>{round.label}</h2>
          <span className="round-counter">{roundIndex + 1} / {rounds.length}</span>
        </div>
        <span className="notice">{notice}</span>
      </div>

      <div className="progress"><div className="progress-fill" style={{ width: `${progress}%` }} /></div>

      <CardTabs
        items={round.songs.map((_, index) => ({ idx: index, label: names[index] }))}
        selected={selected}
        onSelect={selectTab}
      />

      <div className="battle-grid tabbed" data-count={round.songs.length}>
        {round.songs.map((song, index) => (
          <div key={index} className={`battle-cell${selected === index ? ' is-selected' : ''}`}>
            <div
              data-idx={index}
              className={`battle-item${votes[roundIndex] === index ? ' voted' : ''}`}
              onMouseEnter={() => hoverIndex(index)}
            >
              <h3>{names[index]}</h3>
              {song ? (
                <>
                  <VideoBattle
                    videoId={song.id}
                    index={index}
                    onUnavailable={() => replaceSong(roundIndex, index)}
                  />
                  <div className="card-footer">
                    <button className="vote-btn" onClick={() => vote(index)}>Votar</button>
                    <span className="vote-counter">Votos: {scores[index]}</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="empty-slot">Sin canción</div>
                  <div className="card-footer">
                    <span className="vote-counter">Votos: {scores[index]}</span>
                  </div>
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="bottombar">
        <div className="nav-buttons">
          <button className="btn-secondary" onClick={back} disabled={roundIndex === 0}>◀ Anterior</button>
          <button className="btn-secondary" onClick={() => vote(null)}>NS/NC</button>
          <button className="btn-secondary" onClick={next}>Saltar ▶</button>
        </div>

        <form className="jump-form" onSubmit={handleJump}>
          <label htmlFor="jump">{jumpLabel}</label>
          <input
            id="jump"
            type="number"
            min={minNumber}
            max={maxNumber}
            value={jump}
            onChange={(e) => setJump(e.target.value)}
            placeholder={`${minNumber}-${maxNumber}`}
          />
          <button type="submit" className="btn-secondary" disabled={jump === ''}>Ir</button>
          {jumpError && <span className="jump-error">{jumpError}</span>}
        </form>
      </div>
    </div>
  );
};

export default Tournament;