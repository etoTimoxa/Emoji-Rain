import { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import EmojiGrid from '../components/EmojiGrid';
import EmojiHistory from '../components/EmojiHistory';
import RoomClosed from '../components/RoomClosed';
import { useSocket } from '../hooks/useSocket';

export default function ReactPanel() {
  const { roomId } = useParams();
  const { connected, roomError, status, sendEmoji, onEmojiAck, onEmojiError } = useSocket(roomId);
  const [sentCount, setSentCount] = useState(0);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState('');

  const handleSend = useCallback(
    (emoji, id) => sendEmoji(emoji, id),
    [sendEmoji]
  );

  useEffect(() => {
    const unsubAck = onEmojiAck((data) => {
      setSentCount((c) => c + 1);
      setHistory((prev) => [
        { emoji: data.emoji, time: Date.now() },
        ...prev.slice(0, 4),
      ]);
      setError('');
    });
    const unsubErr = onEmojiError((data) => {
      setError(data.message);
      setTimeout(() => setError(''), 2000);
    });
    return () => {
      unsubAck();
      unsubErr();
    };
  }, [onEmojiAck, onEmojiError]);

  if (roomError) {
    return (
      <div className="viewer-page">
        <RoomClosed reason={roomError} roomId={roomId} className="room-closed--light" />
      </div>
    );
  }

  return (
    <div className="viewer-page">
      <header className="viewer-header">
        <h1>Реагируйте!</h1>
        <p className="speaker-subtitle">{status.speaker}</p>
        <p className="viewer-room-code">Комната: {roomId}</p>
        {!connected && <span className="viewer-status">Подключение...</span>}
      </header>

      <EmojiGrid onSend={handleSend} disabled={!connected} />

      <EmojiHistory history={history} />

      <div className="viewer-counter">
        Вы отправили <strong>{sentCount}</strong> {pluralize(sentCount, 'реакцию', 'реакции', 'реакций')}
      </div>

      {error && <div className="viewer-error">{error}</div>}

      <p className="viewer-hint">
        Отправьте 🚀🚀🚀 три раза подряд — и на экране случится шквал!
      </p>
    </div>
  );
}

function pluralize(n, one, few, many) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 19) return many;
  if (mod10 === 1) return one;
  if (mod10 >= 2 && mod10 <= 4) return few;
  return many;
}
