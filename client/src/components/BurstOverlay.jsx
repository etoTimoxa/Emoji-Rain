import { useEffect, useState } from 'react';

export default function BurstOverlay({ active, onEnd }) {
  const [radius, setRadius] = useState(0);
  const [opacity, setOpacity] = useState(0);

  useEffect(() => {
    if (!active) return;

    setRadius(0);
    setOpacity(0.6);
    const start = performance.now();
    const duration = 800;

    let frame;
    const animate = (now) => {
      const t = Math.min((now - start) / duration, 1);
      const maxR = Math.max(window.innerWidth, window.innerHeight) * 1.2;
      setRadius(t * maxR);
      setOpacity(0.6 * (1 - t));

      if (t < 1) {
        frame = requestAnimationFrame(animate);
      } else {
        setOpacity(0);
        onEnd?.();
      }
    };

    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [active, onEnd]);

  if (!active && opacity === 0) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
        pointerEvents: 'none',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          width: radius * 2,
          height: radius * 2,
          borderRadius: '50%',
          background: `rgba(255, 255, 255, ${opacity})`,
          transition: 'none',
        }}
      />
    </div>
  );
}
