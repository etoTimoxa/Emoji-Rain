import { useState, useEffect } from 'react';
import { FiX, FiTrash2, FiZap, FiPause, FiPlay } from 'react-icons/fi';
import { MODES, SPEEDS, ADMIN_PASSWORD } from '../constants';
import { apiPost } from '../hooks/useSocket';

export default function AdminPanel({ visible, onClose, status, stats, onBurst }) {
  const [password, setPassword] = useState('');
  const [authenticated, setAuthenticated] = useState(false);
  const [speaker, setSpeaker] = useState(status.speaker || '');
  const [paused, setPaused] = useState(status.paused || false);
  const [error, setError] = useState('');

  useEffect(() => {
    setSpeaker(status.speaker || '');
    setPaused(status.paused || false);
  }, [status.speaker, status.paused]);

  const handleAuth = (e) => {
    e.preventDefault();
    if (password === ADMIN_PASSWORD) {
      setAuthenticated(true);
      setError('');
    } else {
      setError('Неверный пароль');
    }
  };

  const setMode = async (mode) => {
    await apiPost('/mode', { mode });
  };

  const setSpeed = async (speed) => {
    await apiPost('/speed', { speed });
  };

  const handleClear = async () => {
    await apiPost('/clear', {});
  };

  const handleBurst = async () => {
    await apiPost('/burst', {});
    onBurst?.();
  };

  const handlePause = async () => {
    const newPaused = !paused;
    setPaused(newPaused);
    await apiPost('/pause', { paused: newPaused });
  };

  const handleSpeaker = async (e) => {
    e.preventDefault();
    await apiPost('/speaker', { name: speaker });
  };

  if (!visible) return null;

  return (
    <div className="admin-overlay" onClick={onClose}>
      <div className="admin-panel" onClick={(e) => e.stopPropagation()}>
        <div className="admin-header">
          <h2>Пульт управления</h2>
          <button className="admin-close" onClick={onClose} aria-label="Закрыть">
            <FiX size={24} />
          </button>
        </div>

        {!authenticated ? (
          <form onSubmit={handleAuth} className="admin-auth">
            <input
              type="password"
              placeholder="Пароль"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoFocus
            />
            <button type="submit">Войти</button>
            {error && <p className="admin-error">{error}</p>}
          </form>
        ) : (
          <div className="admin-content">
            <section>
              <h3>Режим</h3>
              <div className="mode-buttons">
                {MODES.map((m) => (
                  <button
                    key={m.id}
                    className={`mode-btn ${status.mode === m.id ? 'active' : ''}`}
                    onClick={() => setMode(m.id)}
                  >
                    <span className="mode-icon">{m.icon}</span>
                    <span>{m.label}</span>
                  </button>
                ))}
              </div>
            </section>

            <section>
              <h3>Скорость</h3>
              <div className="speed-buttons">
                {SPEEDS.map((s) => (
                  <button
                    key={s.id}
                    className={`speed-btn ${status.speed === s.id ? 'active' : ''}`}
                    onClick={() => setSpeed(s.id)}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </section>

            <section className="admin-actions">
              <button className="burst-btn" onClick={handleBurst}>
                <FiZap /> Шквал!
              </button>
              <button className="action-btn" onClick={handleClear}>
                <FiTrash2 /> Очистить
              </button>
              <button className="action-btn" onClick={handlePause}>
                {paused ? <FiPlay /> : <FiPause />}
                {paused ? 'Продолжить' : 'Пауза'}
              </button>
            </section>

            <section>
              <h3>Спикер</h3>
              <form onSubmit={handleSpeaker} className="speaker-form">
                <input
                  type="text"
                  value={speaker}
                  onChange={(e) => setSpeaker(e.target.value)}
                  placeholder="Имя спикера"
                />
                <button type="submit">Сохранить</button>
              </form>
            </section>

            {stats && (
              <section className="admin-stats">
                <h3>Статистика</h3>
                <p>Всего эмодзи: <strong>{stats.totalSent}</strong></p>
                {stats.top5LastMinute?.length > 0 && (
                  <div className="top-emojis">
                    <span>Топ за минуту:</span>
                    {stats.top5LastMinute.map((t) => (
                      <span key={t.emoji} className="top-emoji">
                        {t.emoji} ×{t.count}
                      </span>
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
