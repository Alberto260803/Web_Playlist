import { useState } from 'react';
import { useTournament } from '../contextos/TournamentContext.jsx';

// Paso "Modo de batalla" (se usa tanto con los botones por defecto como con la personalizada)
const ModeSelector = ({ kicker, onBack, onStart }) => {
  const { settings } = useTournament();
  const [mode, setMode] = useState(settings.mode);
  const [matches, setMatches] = useState(settings.matches);
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const n = Math.floor(Number(matches));
    if (mode === 'random' && (!n || n < 1)) {
      setError('Indica cuántos enfrentamientos quieres (mínimo 1).');
      return;
    }
    setError('');
    onStart({ mode, matches: n || 20 });
  };

  return (
    <form className="wizard-panel" onSubmit={handleSubmit}>
      <span className="step-kicker">{kicker}</span>
      <h2 className="step-title">Modo de batalla</h2>

      <div className="options">
        <label className={`option${mode === 'positions' ? ' selected' : ''}`}>
          <input
            type="radio"
            name="mode"
            checked={mode === 'positions'}
            onChange={() => setMode('positions')}
          />
          <strong>Por posiciones</strong>
          <span>Puesto contra puesto, empezando por el último de la lista.</span>
        </label>

        <label className={`option${mode === 'random' ? ' selected' : ''}`}>
          <input
            type="radio"
            name="mode"
            checked={mode === 'random'}
            onChange={() => setMode('random')}
          />
          <strong>Aleatorio</strong>
          <span>Canciones al azar de cada playlist, sin repetir ninguna.</span>
        </label>
      </div>

      {mode === 'random' && (
        <div className="field">
          <label className="field-label" htmlFor="matches">Número de enfrentamientos</label>
          <input
            id="matches"
            type="number"
            min="1"
            className="short"
            value={matches}
            onChange={(e) => setMatches(e.target.value)}
          />
          <p className="hint">
            No se repite ninguna canción (mismo ID o mismo título). Si pides más de las que hay,
            se hacen todos los enfrentamientos posibles.
          </p>
        </div>
      )}

      {error && <p className="form-error">{error}</p>}

      <div className="wizard-actions">
        <button type="button" className="btn-secondary" onClick={onBack}>Atrás</button>
        <button type="submit" className="btn-primary">Empezar batalla</button>
      </div>
    </form>
  );
};

export default ModeSelector;