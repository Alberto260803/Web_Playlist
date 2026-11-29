import { useState } from 'react';
import './PlaylistSelector.css';
import { extractPlaylistId } from '../utils/youtube.js';

const MIN_PLAYLISTS = 2;
const MAX_PLAYLISTS = 6;
const COUNTS = Array.from({ length: MAX_PLAYLISTS - MIN_PLAYLISTS + 1 }, (_, i) => i + MIN_PLAYLISTS);

const emptyEntries = () => Array.from({ length: MAX_PLAYLISTS }, () => ({ url: '', name: '' }));

// Paso "Tus playlists" de la batalla personalizada
const PlaylistSelector = ({ initial, onBack, onNext }) => {
  const [count, setCount] = useState(initial?.count ?? 2);
  const [entries, setEntries] = useState(initial?.entries ?? emptyEntries());
  const [error, setError] = useState('');

  const updateEntry = (index, field, value) =>
    setEntries((prev) => prev.map((e, i) => (i === index ? { ...e, [field]: value } : e)));

  const handleSubmit = (e) => {
    e.preventDefault();
    const badIndex = entries
      .slice(0, count)
      .findIndex((en) => !extractPlaylistId(en.url.trim()));

    if (badIndex !== -1) {
      setError(`La playlist ${badIndex + 1} no tiene una URL válida (tiene que incluir "list=...").`);
      return;
    }
    setError('');
    onNext({ count, entries });
  };

  return (
    <form className="wizard-panel wide" onSubmit={handleSubmit}>
      <span className="step-kicker">Paso 1 de 2</span>
      <h2 className="step-title">Tus playlists</h2>

      <div className="field field-inline">
        <span className="field-label">Cantidad</span>
        <div className="segmented">
          {COUNTS.map((n) => (
            <button
              type="button"
              key={n}
              className={count === n ? 'selected' : ''}
              onClick={() => setCount(n)}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      <div className="entries">
        {entries.slice(0, count).map((entry, index) => (
          <div className="entry" key={index}>
            <span className="entry-num">{index + 1}</span>
            <input
              type="text"
              placeholder="URL de la playlist"
              value={entry.url}
              onChange={(e) => updateEntry(index, 'url', e.target.value)}
            />
            <input
              type="text"
              className="entry-name"
              placeholder="Nombre"
              value={entry.name}
              onChange={(e) => updateEntry(index, 'name', e.target.value)}
            />
          </div>
        ))}
      </div>
      <p className="hint">Si dejas el nombre vacío se usa el título de la playlist en YouTube.</p>

      {error && <p className="form-error">{error}</p>}

      <div className="wizard-actions">
        <button type="button" className="btn-secondary" onClick={onBack}>Atrás</button>
        <button type="submit" className="btn-primary">Siguiente</button>
      </div>
    </form>
  );
};

export default PlaylistSelector;