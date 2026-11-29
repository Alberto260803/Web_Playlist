import { useState } from 'react';
import './Principal.css';
import PlaylistSelector from '../principal/PlaylistSelector.jsx';
import ModeSelector from '../principal/ModeSelector.jsx';
import Tournament from '../principal/Tournament.jsx';
import Result from '../principal/Result.jsx';
import { useTournament } from '../contextos/TournamentContext.jsx';
import { PRESETS } from '../utils/presets.js';
import { extractPlaylistId } from '../utils/youtube.js';

const Principal = () => {
  const { finished, playlists, setPlaylists, setSettings } = useTournament();
  const started = playlists.length >= 2;

  // Pasos: 'source' (elegir botón o personalizada) -> 'playlists' (solo personalizada) -> 'mode'
  const [step, setStep] = useState('source');
  const [preset, setPreset] = useState(null); // preset elegido (null = personalizada)
  const [draft, setDraft] = useState(null);   // { count, entries } de la personalizada

  const choosePreset = (p) => {
    const bad = p.playlists.find((pl) => !extractPlaylistId(pl.url));
    if (bad) {
      alert(`Falta una URL válida para "${bad.name}". Edítala en utils/presets.js`);
      return;
    }
    setPreset(p);
    setStep('mode');
  };

  const chooseCustom = () => {
    setPreset(null);
    setStep('playlists');
  };

  const handlePlaylistsNext = (data) => {
    setDraft(data);
    setStep('mode');
  };

  const handleStart = ({ mode, matches }) => {
    const list = preset
      ? preset.playlists
      : draft.entries
          .slice(0, draft.count)
          .map((en) => ({ url: en.url.trim(), name: en.name.trim() }));

    setSettings({ mode, matches });
    setPlaylists(list);
    setStep('source');
    setPreset(null);
  };

  return (
    <div className="principal">
      {!started && (
        <main className="wizard">
          {step === 'source' && (
            <div className="wizard-panel">
              <h1 className="app-title">Music Royale</h1>
              <p className="app-subtitle">Enfrenta tus playlists canción contra canción.</p>

              <ul className="menu">
                {PRESETS.map((p) => (
                  <li key={p.id}>
                    <button className="menu-item" onClick={() => choosePreset(p)}>
                      <span>{p.label}</span>
                      <span className="menu-arrow">→</span>
                    </button>
                  </li>
                ))}
              </ul>

              <ul className="menu">
                <li>
                  <button className="menu-item" onClick={chooseCustom}>
                    <span>Crear una batalla</span>
                    <span className="menu-arrow">→</span>
                  </button>
                </li>
              </ul>
            </div>
          )}

          {step === 'playlists' && (
            <PlaylistSelector
              initial={draft}
              onBack={() => setStep('source')}
              onNext={handlePlaylistsNext}
            />
          )}

          {step === 'mode' && (
            <ModeSelector
              kicker={preset ? preset.label : 'Paso 2 de 2'}
              onBack={() => setStep(preset ? 'source' : 'playlists')}
              onStart={handleStart}
            />
          )}
        </main>
      )}

      {started && !finished && <Tournament playlists={playlists} />}
      {started && finished && <Result />}
    </div>
  );
};

export default Principal;