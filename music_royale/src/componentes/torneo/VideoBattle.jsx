import { useEffect, useRef } from 'react';
import { useTournament } from '../contextos/TournamentContext.jsx';
import { loadYouTubeApi } from '../utils/youtube.js';
import './VideoBattle.css';

const PLAYING = 1; // YT.PlayerState.PLAYING

// Errores de YouTube que significan "este vídeo no se puede reproducir aquí"
const UNPLAYABLE_ERRORS = [2, 100, 101, 150];

const VideoBattle = ({ videoId, index, onUnavailable }) => {
  const { activeIndex, activateIndex } = useTournament();
  const wantPlayRef = useRef(false);
  const containerRef = useRef(null);
  const playerRef = useRef(null);
  const readyRef = useRef(false);
  const videoIdRef = useRef(videoId);
  const initialIdRef = useRef(videoId);
  const indexRef = useRef(index);
  const activateRef = useRef(activateIndex);
  const unavailableRef = useRef(onUnavailable);

  useEffect(() => {
    indexRef.current = index;
    activateRef.current = activateIndex;
    unavailableRef.current = onUnavailable;
  }, [index, activateIndex, onUnavailable]);

  // Crear el reproductor (una vez por componente)
  useEffect(() => {
    let cancelled = false;
    const container = containerRef.current;

    loadYouTubeApi().then((YT) => {
      if (cancelled || !container) return;
      const target = document.createElement('div');
      container.appendChild(target);

      playerRef.current = new YT.Player(target, {
        videoId: initialIdRef.current,
        playerVars: { autoplay: 0, mute: 1, enablejsapi: 1, playsinline: 1 },
        events: {
          onReady: (event) => {
            readyRef.current = true;
            event.target.mute();
            event.target.setVolume(50);
            // Si ya se había pedido reproducir este vídeo antes de que estuviera listo
            if (wantPlayRef.current) {
              event.target.unMute();
              event.target.playVideo();
            }
            // Si el vídeo cambió mientras el reproductor se estaba creando
            if (videoIdRef.current !== initialIdRef.current) {
              event.target.cueVideoById(videoIdRef.current);
            }
          },
          // Cuando este vídeo empieza a sonar (le das a play tú, con el dedo o el ratón),
          // pasa a ser el "activo" y los demás se pausan solos
          onStateChange: (event) => {
            if (event.data === PLAYING) activateRef.current(indexRef.current);
          },
          // El vídeo no se puede reproducir: avisamos para que se sustituya por otro
          onError: (event) => {
            if (UNPLAYABLE_ERRORS.includes(event.data)) unavailableRef.current?.();
          },
        },
      });
    });

    return () => {
      cancelled = true;
      readyRef.current = false;
      playerRef.current?.destroy?.();
      playerRef.current = null;
      if (container) container.innerHTML = '';
    };
  }, []);

  // Cambiar de vídeo cuando cambia el enfrentamiento
  useEffect(() => {
    videoIdRef.current = videoId;
    if (readyRef.current && playerRef.current) {
      playerRef.current.cueVideoById(videoId);
    }
  }, [videoId]);

  // Solo suena el activo; el resto se pausa y se silencia
  useEffect(() => {
    wantPlayRef.current = activeIndex === index;
    if (!readyRef.current || !playerRef.current) return;
    if (activeIndex === index) {
      playerRef.current.unMute();
      playerRef.current.setVolume(50);
      playerRef.current.playVideo();
    } else {
      playerRef.current.pauseVideo();
      playerRef.current.mute();
    }
  }, [activeIndex, index]);

  return (
    <div className="video-area">
      <div className="video-container" ref={containerRef} />
    </div>
  );
};

export default VideoBattle;