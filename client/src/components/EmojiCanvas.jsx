import { useEffect, useRef } from 'react';
import { useEmojiRain } from '../hooks/useEmojiRain';

export default function EmojiCanvas({ onReady }) {
  const canvasRef = useRef(null);
  const rain = useEmojiRain();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const cleanup = rain.startAnimation(canvas);
    onReady?.(rain);
    return cleanup;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="emoji-canvas"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        zIndex: 10,
      }}
    />
  );
}
