import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { FiCopy, FiExternalLink, FiMonitor, FiTrash2, FiTrash, FiZap, FiPause, FiPlay } from 'react-icons/fi';
import { useSocket, apiPostRoom, apiGetRoom } from '../hooks/useSocket';
import { MODES, SPEEDS } from '../constants';
import QRCode from '../components/QRCode';
import RoomClosed from '../components/RoomClosed';
import './HostPage.css';

export default function HostPage() {
  const { roomId, hostToken } = useParams();
  const navigate = useNavigate();
  const { connected, roomError, status } = useSocket(roomId);
  const [speaker, setSpeaker] = useState('');
  const [paused, setPaused] = useState(false);
  const [stats, setStats] = useState(null);
  const [copied, setCopied] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const displayUrl = `${window.location.origin}/room/${roomId}`;
  const inputUrl = `${window.location.origin}/room/${roomId}/input`;

  useEffect(() => {
    setSpeaker(status.speaker || '');
    setPaused(status.paused || false);
  }, [status.speaker, status.paused]);

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const data = await apiGetRoom(roomId, '/stats');
        if (data.totalSent !== undefined) setStats(data);
      } catch {
        // ignore
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [roomId]);

  const copy = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      setTimeout(() => setCopied(''), 2000);
    } catch {
      setMessage('Не удалось скопировать');
    }
  };

  const hostApi = (endpoint, body) =>
    apiPostRoom(roomId, endpoint, { ...body, hostToken });

  const handleMode = async (mode) => {
    await hostApi('/mode', { mode });
  };

  const handleSpeed = async (speed) => {
    await hostApi('/speed', { speed });
  };

  const handleClear = async () => {
    await hostApi('/clear', {});
    setMessage('Экран очищен');
  };

  const handleBurst = async () => {
    await hostApi('/burst', {});
    setMessage('Шквал запущен!');
  };

  const handlePause = async () => {
    const newPaused = !paused;
    setPaused(newPaused);
    await hostApi('/pause', { paused: newPaused });
  };

  const handleSpeaker = async (e) => {
    e.preventDefault();
    setLoading(true);
    const res = await hostApi('/speaker', { name: speaker });
    setMessage(res.ok ? 'Спикер сохранён' : 'Ошибка');
    setLoading(false);
  };

  const handleDelete = async () => {
    if (!confirm('Закрыть комнату? Все участники будут отключены.')) return;
    setLoading(true);
    const res = await hostApi('/delete', {});
    if (res.success) {
      navigate('/');
    } else {
      setMessage('Не удалось закрыть комнату');
      setLoading(false);
    }
  };

  if (roomError) {
    return (
      <div className="host-page">
        <RoomClosed reason={roomError} roomId={roomId} className="room-closed--light" />
      </div>
    );
  }

  return (
    <div className="host-page">
      <div className="host-container">
        <header className="host-header">
          <h1>Панель организатора</h1>
          <div className="host-room-badge">
            Комната: <strong>{roomId}</strong>
            <button type="button" onClick={() => copy(roomId, 'code')} title="Копировать код">
              <FiCopy size={14} />
            </button>
            {copied === 'code' && <span className="host-copied">Скопировано!</span>}
          </div>
          {!connected && <span className="host-status">Подключение...</span>}
        </header>

        <section className="host-section">
          <h2><FiMonitor size={18} /> Ссылки</h2>
          <div className="host-links">
            <div className="host-link-row">
              <span>Главный экран (проектор)</span>
              <div className="host-link-actions">
                <button type="button" onClick={() => copy(displayUrl, 'display')}>
                  <FiCopy size={14} />
                </button>
                <a href={displayUrl} target="_blank" rel="noreferrer">
                  <FiExternalLink size={14} />
                </a>
              </div>
            </div>
            <div className="host-link-row">
              <span>Зрители (смартфоны)</span>
              <div className="host-link-actions">
                <button type="button" onClick={() => copy(inputUrl, 'input')}>
                  <FiCopy size={14} />
                </button>
                <a href={inputUrl} target="_blank" rel="noreferrer">
                  <FiExternalLink size={14} />
                </a>
              </div>
            </div>
          </div>
          {copied === 'display' && <p className="host-msg">Ссылка на экран скопирована!</p>}
          {copied === 'input' && <p className="host-msg">Ссылка для зрителей скопирована!</p>}

          <div className="host-qr">
            <QRCode url={inputUrl} size={140} />
            <p>QR-код для зрителей</p>
          </div>
        </section>

        <section className="host-section">
          <h3>Режим</h3>
          <div className="host-mode-grid">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`host-mode-btn ${status.mode === m.id ? 'active' : ''}`}
                onClick={() => handleMode(m.id)}
              >
                <span>{m.icon}</span> {m.label}
              </button>
            ))}
          </div>
        </section>

        <section className="host-section">
          <h3>Скорость</h3>
          <div className="host-speed-row">
            {SPEEDS.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`host-speed-btn ${status.speed === s.id ? 'active' : ''}`}
                onClick={() => handleSpeed(s.id)}
              >
                {s.label}
              </button>
            ))}
          </div>
        </section>

        <section className="host-section host-actions">
          <button type="button" className="host-burst-btn" onClick={handleBurst}>
            <FiZap /> Шквал!
          </button>
          <button type="button" className="host-action-btn" onClick={handleClear}>
            <FiTrash /> Очистить
          </button>
          <button type="button" className="host-action-btn" onClick={handlePause}>
            {paused ? <FiPlay /> : <FiPause />}
            {paused ? 'Продолжить' : 'Пауза'}
          </button>
        </section>

        <section className="host-section">
          <h3>Спикер</h3>
          <form onSubmit={handleSpeaker} className="host-speaker-form">
            <input
              type="text"
              value={speaker}
              onChange={(e) => setSpeaker(e.target.value)}
              placeholder="Имя спикера"
            />
            <button type="submit" disabled={loading}>Сохранить</button>
          </form>
        </section>

        {stats && (
          <section className="host-section">
            <h3>Статистика</h3>
            <p>Всего эмодзи: <strong>{stats.totalSent}</strong></p>
            {stats.top5LastMinute?.length > 0 && (
              <div className="host-top">
                {stats.top5LastMinute.map((t) => (
                  <span key={t.emoji}>{t.emoji} ×{t.count}</span>
                ))}
              </div>
            )}
          </section>
        )}

        {message && <p className="host-msg">{message}</p>}

        <section className="host-section host-danger">
          <button type="button" className="host-delete-btn" onClick={handleDelete} disabled={loading}>
            <FiTrash2 /> Закрыть комнату
          </button>
        </section>

        <p className="host-hint">
          <Link to={`/room/${roomId}`} target="_blank">Открыть главный экран →</Link>
        </p>
      </div>
    </div>
  );
}
