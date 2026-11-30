import { createContext, useContext, useState, useMemo, useCallback, useRef } from 'react';
import { pickReplacement } from '../utils/rounds.js';

const TournamentContext = createContext();

// ¿El dispositivo tiene ratón real? (en móvil/tablet no existe "pasar el ratón por encima")
const CAN_HOVER =
  typeof window !== 'undefined' &&
  window.matchMedia?.('(hover: hover) and (pointer: fine)').matches === true;

export const useTournament = () => useContext(TournamentContext);

export const TournamentProvider = ({ children }) => {
  const [playlists, setPlaylists] = useState([]); // [{ url, name }]
  const [settings, setSettings] = useState({ mode: 'positions', matches: 20 });

  const [names, setNames] = useState([]);                       // nombre final de cada playlist
  const [videosByPlaylist, setVideosByPlaylist] = useState([]); // [[{id,title}, ...], ...]
  const [rounds, setRounds] = useState([]);                     // [{ label, songs: [...] }, ...]
  const [roundIndex, setRoundIndex] = useState(null);           // null = cargando
  const [votes, setVotes] = useState([]);                       // votes[ronda] = índice de playlist | null
  const [activeIndex, setActiveIndex] = useState(null);
  const [finished, setFinished] = useState(false);
  const [winnerIndex, setWinnerIndex] = useState(null);         // solo se usa si se decide en el desempate
  const brokenRef = useRef(new Set());                            // IDs que han fallado al reproducirse

  const resetActive = useCallback(() => setActiveIndex(null), []);
  const activateIndex = useCallback((index) => setActiveIndex(index), []);
  // Pasar el ratón por encima: solo activa si el dispositivo tiene ratón
  const hoverIndex = useCallback((index) => {
    if (CAN_HOVER) setActiveIndex(index);
  }, []);

  const resetBattle = useCallback(() => {
    setNames([]);
    setVideosByPlaylist([]);
    setRounds([]);
    setRoundIndex(null);
    setVotes([]);
    setActiveIndex(null);
    setFinished(false);
    setWinnerIndex(null);
    brokenRef.current = new Set();
  }, []);

  const startTournament = useCallback((data) => {
    setNames(data.names);
    setVideosByPlaylist(data.videosByPlaylist);
    setRounds(data.rounds);
    setVotes(data.rounds.map(() => null));
    setRoundIndex(0);
    setActiveIndex(null);
    setFinished(false);
    setWinnerIndex(null);
  }, []);

  const next = () => {
    if (roundIndex === null) return;
    setActiveIndex(null);
    if (roundIndex + 1 >= rounds.length) setFinished(true);
    else setRoundIndex(roundIndex + 1);
  };

  const back = () => {
    if (roundIndex === null || roundIndex === 0) return;
    setActiveIndex(null);
    setRoundIndex(roundIndex - 1);
  };

  // Salta directamente a un enfrentamiento por su número (posición en modo posiciones)
  const goTo = (number) => {
    const index = rounds.findIndex((r) => r.number === number);
    if (index === -1) return false;
    setActiveIndex(null);
    setRoundIndex(index);
    return true;
  };

  // Una canción no se puede reproducir (borrada, bloqueada, sin permiso de inserción...):
  // en modo aleatorio se sustituye por otra de la misma playlist que no haya salido ya
  const replaceSong = (roundPos, playlistIndex) => {
    if (settings.mode !== 'random') return;
    const bad = rounds[roundPos]?.songs[playlistIndex];
    if (!bad) return;

    brokenRef.current.add(bad.id);
    const replacement = pickReplacement(
      videosByPlaylist[playlistIndex],
      rounds,
      brokenRef.current,
      roundPos
    );

    setRounds((prev) =>
      prev.map((r, i) =>
        i !== roundPos
          ? r
          : { ...r, songs: r.songs.map((s, j) => (j === playlistIndex ? replacement : s)) }
      )
    );
  };

  const getBrokenIds = () => brokenRef.current;

  // Guarda el voto de la ronda actual (si vuelves atrás y votas otra vez, se sustituye) y avanza
  const vote = (playlistIndex) => {
    setVotes((prev) => prev.map((v, i) => (i === roundIndex ? playlistIndex : v)));
    next();
  };

  // Puntuaciones calculadas a partir de los votos
  const scores = useMemo(() => {
    const result = Array(playlists.length).fill(0);
    votes.forEach((v) => {
      if (v !== null) result[v] += 1;
    });
    return result;
  }, [votes, playlists.length]);

  const leaders = useMemo(() => {
    if (!finished) return [];
    const max = Math.max(...scores);
    return scores.flatMap((s, i) => (s === max ? [i] : []));
  }, [finished, scores]);

  const winner = winnerIndex ?? (leaders.length === 1 ? leaders[0] : null);
  const tieIndices = winner === null ? leaders : [];
  const wonByTiebreak = winnerIndex !== null;

  const finalizeWinner = (index) => setWinnerIndex(index);

  const goHome = () => {
    resetBattle();
    setPlaylists([]);
  };

  // Misma configuración, nueva batalla (en modo aleatorio salen otras canciones)
  const rematch = () => {
    resetBattle();
    setPlaylists((prev) => [...prev]);
  };

  return (
    <TournamentContext.Provider
      value={{
        playlists, setPlaylists,
        settings, setSettings,
        names, videosByPlaylist, rounds, roundIndex, votes,
        activeIndex, scores, finished,
        winner, tieIndices, wonByTiebreak,
        resetActive, activateIndex, hoverIndex,
        startTournament, vote, next, back, goTo,
        replaceSong, getBrokenIds,
        finalizeWinner, goHome, rematch,
      }}
    >
      {children}
    </TournamentContext.Provider>
  );
};