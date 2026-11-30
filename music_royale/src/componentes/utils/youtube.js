// ---------- URL / ID ----------
export const extractPlaylistId = (url = '') => {
  const match = url.match(/[?&]list=([a-zA-Z0-9_-]+)/);
  if (match) return match[1];
  // También aceptamos que peguen directamente el ID de la playlist
  return /^[a-zA-Z0-9_-]{10,}$/.test(url.trim()) ? url.trim() : null;
};

// ---------- API de YouTube (datos) ----------
// Error con el motivo exacto que devuelve YouTube (quotaExceeded, playlistNotFound...)
export class YouTubeError extends Error {
  constructor(reason, status, playlistId) {
    super(reason);
    this.reason = reason;
    this.status = status;
    this.playlistId = playlistId;
  }
}

// Traduce el motivo del error a un mensaje que se entienda
export const describeYouTubeError = (error) => {
  const id = error.playlistId ? ` (ID: ${error.playlistId})` : '';
  switch (error.reason) {
    case 'playlistNotFound':
      return `YouTube no encuentra esa playlist${id}. Comprueba que el ID es el actual y que la playlist existe.`;
    case 'playlistForbidden':
    case 'forbidden':
      return `YouTube no deja leer esa playlist${id}. Normalmente es porque es privada.`;
    case 'quotaExceeded':
    case 'dailyLimitExceeded':
    case 'rateLimitExceeded':
      return 'Se ha agotado la cuota diaria de la API de YouTube. Se restablece a medianoche (hora del Pacífico).';
    case 'keyInvalid':
    case 'keyExpired':
    case 'ipRefererBlocked':
    case 'accessNotConfigured':
      return 'La API key no es válida o no tiene permiso para usarse desde esta web. Revisa la clave y sus restricciones en Google Cloud.';
    case 'network':
      return 'No se pudo conectar con YouTube. Puede que la red bloquee googleapis.com.';
    default:
      return `YouTube devolvió un error (${error.reason}).`;
  }
};

// Devuelve [{ id, title }, ...] en el orden de la playlist. Si falla, lanza un YouTubeError.
export const fetchPlaylistVideos = async (playlistId, apiKey) => {
  let videos = [];
  let nextPageToken = '';

  do {
    const url = `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&playlistId=${playlistId}&maxResults=50&pageToken=${nextPageToken}&key=${apiKey}`;

    let res;
    try {
      res = await fetch(url);
    } catch {
      throw new YouTubeError('network', 0, playlistId);
    }

    const data = await res.json().catch(() => ({}));

    if (!data.items) {
      console.error('❌ Error en la API:', data);
      const reason = data.error?.errors?.[0]?.reason || data.error?.status || 'desconocido';
      throw new YouTubeError(reason, data.error?.code ?? res.status, playlistId);
    }

    const items = data.items
      .filter((item) => item.snippet?.resourceId?.videoId)
      .map((item) => ({
        id: item.snippet.resourceId.videoId,
        title: item.snippet.title || '',
      }));

    videos = videos.concat(items);
    nextPageToken = data.nextPageToken || '';
  } while (nextPageToken);

  return videos;
};

// Devuelve el título de la playlist (o null si no se puede leer)
export const fetchPlaylistTitle = async (playlistId, apiKey) => {
  try {
    const url = `https://www.googleapis.com/youtube/v3/playlists?part=snippet&id=${playlistId}&key=${apiKey}`;
    const res = await fetch(url);
    const data = await res.json();
    return data.items?.[0]?.snippet?.title || null;
  } catch (error) {
    console.error('🔥 Error al cargar el título de la playlist:', error);
    return null;
  }
};

// Comprueba qué vídeos se pueden reproducir de verdad: públicos y con la inserción permitida.
// Los borrados o privados ni siquiera aparecen en la respuesta de YouTube.
// Devuelve un Set con los IDs válidos, o null si no se pudo comprobar (entonces no se filtra nada).
export const fetchPlayableIds = async (ids, apiKey) => {
  const playable = new Set();
  try {
    for (let i = 0; i < ids.length; i += 50) {
      const batch = ids.slice(i, i + 50).join(',');
      const url = `https://www.googleapis.com/youtube/v3/videos?part=status&id=${batch}&key=${apiKey}`;
      const res = await fetch(url);
      const data = await res.json();

      if (!data.items) return null;

      data.items.forEach((item) => {
        const status = item.status || {};
        const ok =
          status.embeddable !== false &&
          status.privacyStatus !== 'private' &&
          !['deleted', 'rejected', 'failed'].includes(status.uploadStatus);
        if (ok) playable.add(item.id);
      });
    }
    return playable;
  } catch (error) {
    console.error('🔥 No se pudo comprobar la disponibilidad de los vídeos:', error);
    return null;
  }
};

// ---------- API del reproductor (iframe) ----------
// Carga el script de YouTube UNA sola vez y devuelve una promesa con window.YT
let apiPromise = null;

export const loadYouTubeApi = () => {
  if (window.YT?.Player) return Promise.resolve(window.YT);

  if (!apiPromise) {
    apiPromise = new Promise((resolve) => {
      const previous = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        previous?.();
        resolve(window.YT);
      };
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      document.body.appendChild(tag);
    });
  }
  return apiPromise;
};