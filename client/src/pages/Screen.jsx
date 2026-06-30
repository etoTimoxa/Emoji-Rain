import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { FiSmartphone } from 'react-icons/fi';
import EmojiCanvas from '../components/EmojiCanvas';
import BurstOverlay from '../components/BurstOverlay';
import QRCode from '../components/QRCode';
import RoomClosed from '../components/RoomClosed';
import { useSocket } from '../hooks/useSocket';

export default function Screen() {
  const { roomId } = useParams();
  const { connected, roomError, status, onBatch, onClear, onBurst } = useSocket(roomId);
  const rainRef = useRef(null);
  const [burstActive, setBurstActive] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);

  const handleRainReady = useCallback((rain) => {
    rainRef.current = rain;
    rain.setMode(status.mode);
    rain.setSpeed(status.speed);
  }, [status.mode, status.speed]);

  useEffect(() => {
    const unsub = onBatch((batch) => {
      if (status.paused) return;
      const apply = () => {
        rainRef.current?.addEmojis(batch.emojis, batch.mode, batch.speed);
        rainRef.current?.setMode(batch.mode);
        rainRef.current?.setSpeed(batch.speed);
      };
      if (rainRef.current) apply();
      else requestAnimationFrame(apply);
    });
    return unsub;
  }, [onBatch, status.paused]);

  useEffect(() => {
    const unsub = onClear(() => rainRef.current?.clearParticles());
    return unsub;
  }, [onClear]);

  useEffect(() => {
    const unsub = onBurst(() => setBurstActive(true));
    return unsub;
  }, [onBurst]);

  useEffect(() => {
    rainRef.current?.setMode(status.mode);
    rainRef.current?.setSpeed(status.speed);
  }, [status.mode, status.speed]);

  if (roomError) {
    return (
      <div className="screen-page">
        <RoomClosed reason={roomError} roomId={roomId} />
      </div>
    );
  }

  const inputUrl = `${window.location.origin}/room/${roomId}/input`;

  return (
    <div className="screen-page">
      <div className="screen-bg" />

      <EmojiCanvas onReady={handleRainReady} />

      <BurstOverlay active={burstActive} onEnd={() => setBurstActive(false)} />

      <button
        type="button"
        className={`screen-qr-toggle ${qrOpen ? 'open' : ''}`}
        onClick={() => setQrOpen((v) => !v)}
        aria-label={qrOpen ? 'Скрыть QR-код' : 'Показать QR-код'}
        title={qrOpen ? 'Скрыть QR' : 'QR для зрителей'}
      >
        <FiSmartphone size={20} />
      </button>

      {qrOpen && (
        <div className="screen-qr-panel">
          <QRCode url={inputUrl} size={120} />
          <span className="screen-qr-hint">Сканируйте для реакций</span>
        </div>
      )}

      {status.speaker && status.speaker !== 'Спикер' && (
        <div className="screen-footer">
          <span className="speaker-name">{status.speaker}</span>
        </div>
      )}

      {!connected && (
        <span className="screen-offline">Нет связи</span>
      )}
    </div>
  );
}
