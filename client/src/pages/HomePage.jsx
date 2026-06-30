import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiPlus, FiLogIn } from 'react-icons/fi';
import { createRoom } from '../hooks/useSocket';
import { DEFAULT_SPEAKER } from '../constants';
import './HomePage.css';

export default function HomePage() {
  const navigate = useNavigate();
  const [speaker, setSpeaker] = useState(DEFAULT_SPEAKER);
  const [roomCode, setRoomCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await createRoom(speaker.trim() || DEFAULT_SPEAKER);
      if (res.success) {
        navigate(`/room/${res.roomId}/host/${res.hostToken}`);
      } else {
        setError('Не удалось создать комнату');
      }
    } catch {
      setError('Ошибка сети');
    }
    setLoading(false);
  };

  const handleJoin = (e) => {
    e.preventDefault();
    const code = roomCode.trim().toLowerCase();
    if (code.length >= 4) {
      navigate(`/room/${code}/input`);
    }
  };

  return (
    <div className="home-page">
      <div className="home-container">
        <h1 className="home-title">Экран-реактор</h1>
        <p className="home-subtitle">Создайте комнату для мероприятия или присоединитесь по коду</p>

        <form className="home-card" onSubmit={handleCreate}>
          <h2 className="home-card-title">
            <FiPlus size={20} />
            Создать комнату
          </h2>
          <label htmlFor="home-speaker">Имя спикера / название</label>
          <input
            id="home-speaker"
            type="text"
            value={speaker}
            onChange={(e) => setSpeaker(e.target.value)}
            placeholder="Иван Иванов"
            maxLength={100}
          />
          <button type="submit" className="home-btn home-btn--primary" disabled={loading}>
            {loading ? 'Создание…' : 'Создать комнату'}
          </button>
        </form>

        <form className="home-card home-card--secondary" onSubmit={handleJoin}>
          <h2 className="home-card-title">
            <FiLogIn size={20} />
            Присоединиться
          </h2>
          <label htmlFor="home-code">Код комнаты</label>
          <input
            id="home-code"
            type="text"
            value={roomCode}
            onChange={(e) => setRoomCode(e.target.value.toLowerCase())}
            placeholder="abc123"
            maxLength={6}
          />
          <button type="submit" className="home-btn home-btn--secondary">
            Отправить реакцию
          </button>
        </form>

        {error && <p className="home-error">{error}</p>}
      </div>
    </div>
  );
}
