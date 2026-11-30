// Cada "ronda" (enfrentamiento) tiene esta forma:
// { label: 'Posición #12', songs: [ {id, title} | null, ... ] }   <- una canción por playlist

// ---------- helpers ----------
export const isUnavailable = (video) =>
  video.title === 'Private video' || video.title === 'Deleted video';

// "Blinding Lights!" y "blinding  lights" cuentan como el mismo título
export const normalizeTitle = (title = '') =>
  title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .normalize('NFC')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

// Claves con las que detectamos repetidas: por ID y por título
const keysOf = (video) => {
  const keys = [`id:${video.id}`];
  const title = normalizeTitle(video.title);
  if (title) keys.push(`t:${title}`);
  return keys;
};

const shuffle = (array) => {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

// ---------- modo POSICIONES ----------
// Va desde la posición más alta (la más baja en el ranking) hasta la 1
export const buildPositionRounds = (videosByPlaylist) => {
  const max = Math.max(...videosByPlaylist.map((v) => v.length));
  const rounds = [];
  for (let pos = max; pos >= 1; pos--) {
    rounds.push({
      number: pos,
      label: `Posición #${pos}`,
      songs: videosByPlaylist.map((videos) => videos[pos - 1] ?? null),
    });
  }
  return rounds;
};

// ---------- modo ALEATORIO ----------
// - Quita canciones no disponibles y repetidas dentro de cada playlist
// - Ninguna canción (ni por ID ni por título) aparece dos veces en TODA la batalla,
//   así que tampoco puede repetirse dentro de un mismo enfrentamiento
// - Si no hay canciones suficientes devuelve menos rondas de las pedidas
export const buildRandomRounds = (videosByPlaylist, requested) => {
  const pools = videosByPlaylist.map((list) => {
    const seen = new Set();
    const pool = [];
    for (const video of shuffle(list.filter((v) => !isUnavailable(v)))) {
      const keys = keysOf(video);
      if (keys.some((k) => seen.has(k))) continue;
      keys.forEach((k) => seen.add(k));
      pool.push(video);
    }
    return pool;
  });

  const used = new Set();
  const cursors = pools.map(() => 0);
  const rounds = [];
  let exhausted = false;

  while (rounds.length < requested && !exhausted) {
    const songs = [];
    for (let i = 0; i < pools.length; i++) {
      let song = null;
      while (cursors[i] < pools[i].length) {
        const candidate = pools[i][cursors[i]++];
        const keys = keysOf(candidate);
        if (!keys.some((k) => used.has(k))) {
          keys.forEach((k) => used.add(k));
          song = candidate;
          break;
        }
      }
      if (!song) {
        exhausted = true;
        break;
      }
      songs.push(song);
    }
    if (!exhausted) rounds.push({ songs });
  }

  return rounds.map((round, i) => ({
    ...round,
    number: i + 1,
    label: `Enfrentamiento ${i + 1} de ${rounds.length}`,
  }));
};

// ---------- SUSTITUCIÓN ----------
// Busca otra canción de la playlist para reemplazar una que no se puede reproducir:
// que no haya salido ya en la batalla (ni por ID ni por título) ni esté marcada como rota.
// Devuelve null si no queda ninguna.
export const pickReplacement = (list, rounds, brokenIds, roundPos) => {
  const played = new Set();
  rounds.forEach((round) =>
    round.songs.forEach((song) => song && keysOf(song).forEach((k) => played.add(k)))
  );

  // Canciones que ya están en ESTE enfrentamiento (no queremos duplicarlas dentro del mismo)
  const inThisRound = new Set();
  rounds[roundPos]?.songs.forEach((song) =>
    song && keysOf(song).forEach((k) => inThisRound.add(k))
  );

  const candidates = shuffle(
    list.filter((v) => !isUnavailable(v) && !brokenIds.has(v.id))
  );

  return (
    // 1º: una que no haya salido nunca
    candidates.find((v) => !keysOf(v).some((k) => played.has(k))) ??
    // 2º: una ya jugada en otra ronda, elegida al azar (la lista ya está barajada)
    candidates.find((v) => !keysOf(v).some((k) => inThisRound.has(k))) ??
    // 3º: ya no queda nada reproducible
    null
  );
};

// ---------- DESEMPATE ----------
// Una canción por playlist empatada, sin repetirse entre ellas y, si se puede,
// que no haya salido ya en la batalla
export const pickTieBreakSongs = (videosByPlaylist, tieIndices, rounds, brokenIds = new Set()) => {
  const alreadyPlayed = new Set();
  rounds.forEach((round) =>
    round.songs.forEach((song) => song && keysOf(song).forEach((k) => alreadyPlayed.add(k)))
  );

  const used = new Set();
  const result = {};

  tieIndices.forEach((i) => {
    const candidates = shuffle(
      videosByPlaylist[i].filter((v) => !isUnavailable(v) && !brokenIds.has(v.id))
    );
    const pick =
      candidates.find((v) => !keysOf(v).some((k) => used.has(k) || alreadyPlayed.has(k))) ??
      candidates.find((v) => !keysOf(v).some((k) => used.has(k)));
    if (pick) {
      result[i] = pick;
      keysOf(pick).forEach((k) => used.add(k));
    }
  });

  return result;
};