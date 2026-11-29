// ---------- URL / ID ----------
export const extractPlaylistId = (url = '') => {
  const match = url.match(/[?&]list=([a-zA-Z0-9_-]+)/);
  if (match) return match[1];
  // También aceptamos que peguen directamente el ID de la playlist
  return /^[a-zA-Z0-9_-]{10,}$/.test(url.trim()) ? url.trim() : null;
};

// ---------- API de YouTube (datos) ----------
// Devuelve [{ id, title }, ...] en el orden de la playlist
export const fetchPlaylistVideos = async (playlistId, apiKey) => {
  let videos = [];
  let nextPageToken = '';

  try {
    do {
      const url = `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&playlistId=${playlistId}&maxResults=50&pageToken=${nextPageToken}&key=${apiKey}`;
      const res = await fetch(url);
      const data = await res.json();

      if (!data.items) {
        console.error('❌ Error en la API:', data);
        break;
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
  } catch (error) {
    console.error('🔥 Error al cargar la playlist:', error);
    return [];
  }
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