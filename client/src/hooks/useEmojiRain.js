import { useRef, useCallback, useEffect, useMemo } from 'react';
import { SPEED_MULTIPLIERS } from '../constants';

let particleId = 0;

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function randomInt(min, max) {
  return Math.floor(randomBetween(min, max + 1));
}

function createRainParticle(emoji, w, h, speedMult, scale) {
  return {
    id: particleId++,
    emoji,
    x: randomBetween(0, w),
    y: -50,
    vx: 0,
    vy: randomBetween(2, 5) * speedMult,
    baseY: 0,
    rotation: randomBetween(0, Math.PI * 2),
    rotationSpeed: 0.02,
    opacity: 1,
    scale: scale * randomBetween(0.8, 1.2),
    age: 0,
    swayOffset: randomBetween(0, Math.PI * 2),
  };
}

function createFireworkParticle(emoji, w, h, speedMult, scale, originX, originY) {
  return {
    id: particleId++,
    emoji,
    x: originX,
    y: originY,
    vx: randomBetween(-3, 3) * speedMult,
    vy: randomBetween(-15, -8) * speedMult,
    baseY: originY,
    rotation: randomBetween(0, Math.PI * 2),
    rotationSpeed: randomBetween(-0.05, 0.05),
    opacity: 1,
    scale: scale * randomBetween(0.8, 1.2),
    age: 0,
    gravity: 0.3 * speedMult,
  };
}

function createWaveParticle(emoji, w, h, speedMult, scale) {
  return {
    id: particleId++,
    emoji,
    x: -50,
    y: randomBetween(50, h - 50),
    vx: randomBetween(3, 6) * speedMult,
    vy: 0,
    baseY: randomBetween(50, h - 50),
    rotation: 0,
    rotationSpeed: 0,
    opacity: 1,
    scale: scale * randomBetween(0.8, 1.2),
    age: 0,
    wavePhase: randomBetween(0, Math.PI * 2),
  };
}

function createChaosParticle(emoji, w, h, speedMult, scale) {
  const side = randomInt(0, 3);
  let x, y;
  switch (side) {
    case 0: x = randomBetween(0, w); y = -20; break;
    case 1: x = w + 20; y = randomBetween(0, h); break;
    case 2: x = randomBetween(0, w); y = h + 20; break;
    default: x = -20; y = randomBetween(0, h); break;
  }

  const cx = w / 2;
  const cy = h / 2;
  const angle = Math.atan2(cy - y, cx - x) + randomBetween(-0.7, 0.7);
  const speed = randomBetween(2, 7) * speedMult;

  return {
    id: particleId++,
    emoji,
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    baseY: y,
    rotation: randomBetween(0, Math.PI * 2),
    rotationSpeed: randomBetween(-0.05, 0.05),
    opacity: 1,
    scale: scale * randomBetween(0.8, 1.2),
    age: 0,
    maxAge: 300,
  };
}

export function useEmojiRain() {
  const particlesRef = useRef([]);
  const canvasRef = useRef(null);
  const sizeRef = useRef({ w: 0, h: 0 });
  const modeRef = useRef('rain');
  const speedRef = useRef('normal');
  const frameRef = useRef(null);
  const timeRef = useRef(0);

  const getScale = useCallback((w) => {
    return Math.max(40, Math.min(80, w / 25));
  }, []);

  const addEmojis = useCallback((emojis, mode, speed) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let w = sizeRef.current.w;
    let h = sizeRef.current.h;
    if (w <= 0 || h <= 0) {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      w = rect.width || window.innerWidth;
      h = rect.height || window.innerHeight;
      sizeRef.current = { w, h };
    }

    const speedMult = SPEED_MULTIPLIERS[speed] || 1;
    const scale = getScale(w);
    const currentMode = mode || modeRef.current;

    if (currentMode === 'firework') {
      const originX = randomBetween(w * 0.2, w * 0.8);
      const originY = h;
      for (const emoji of emojis) {
        particlesRef.current.push(
          createFireworkParticle(emoji, w, h, speedMult, scale, originX, originY)
        );
      }
    } else {
      for (const emoji of emojis) {
        let particle;
        switch (currentMode) {
          case 'wave':
            particle = createWaveParticle(emoji, w, h, speedMult, scale);
            break;
          case 'chaos':
            particle = createChaosParticle(emoji, w, h, speedMult, scale);
            break;
          default:
            particle = createRainParticle(emoji, w, h, speedMult, scale);
        }
        particlesRef.current.push(particle);
      }
    }
  }, [getScale]);

  const clearParticles = useCallback(() => {
    particlesRef.current = [];
  }, []);

  const setMode = useCallback((mode) => {
    modeRef.current = mode;
  }, []);

  const setSpeed = useCallback((speed) => {
    speedRef.current = speed;
  }, []);

  const animate = useCallback((ctx, w, h) => {
    timeRef.current += 1;

    ctx.clearRect(0, 0, w, h);

    const particles = particlesRef.current;
    const count = particles.length;

    if (count > 200) {
      const fadeStart = count - 200;
      particles.forEach((p, i) => {
        if (i < fadeStart) {
          p.opacity = Math.max(0.15, p.opacity - 0.005);
        }
      });
    }

    const mode = modeRef.current;
    const alive = [];

    for (const p of particles) {
      p.age++;

      switch (mode) {
        case 'rain':
          p.y += p.vy;
          p.x += Math.sin(p.y * 0.05 + p.swayOffset) * 1.5;
          p.rotation += p.rotationSpeed;
          if (p.y > h + 50) continue;
          break;

        case 'firework':
          p.vy += p.gravity || 0.3;
          p.x += p.vx;
          p.y += p.vy;
          p.rotation += p.rotationSpeed;
          if (p.x < -50 || p.x > w + 50 || p.y < -50 || p.y > h + 50) continue;
          break;

        case 'wave':
          p.x += p.vx;
          p.y = p.baseY + Math.sin(p.x * 0.02 + timeRef.current * 0.005 + p.wavePhase) * 80;
          if (p.x > w + 50) continue;
          break;

        case 'chaos':
          p.x += p.vx;
          p.y += p.vy;
          p.rotation += p.rotationSpeed;
          if (p.age > p.maxAge) continue;
          if (p.x < -50 || p.x > w + 50 || p.y < -50 || p.y > h + 50) continue;
          break;

        default:
          p.y += p.vy;
          if (p.y > h + 50) continue;
      }

      alive.push(p);

      ctx.save();
      ctx.globalAlpha = p.opacity;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.font = `${p.scale}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(p.emoji, 0, 0);
      ctx.restore();
    }

    particlesRef.current = alive;
  }, []);

  const startAnimation = useCallback((canvas) => {
    canvasRef.current = canvas;
    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width || window.innerWidth;
      const h = rect.height || window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sizeRef.current = { w, h };
    };

    resize();
    window.addEventListener('resize', resize);

    const ro = new ResizeObserver(() => resize());
    ro.observe(canvas);

    const loop = () => {
      const w = sizeRef.current.w || canvas.getBoundingClientRect().width;
      const h = sizeRef.current.h || canvas.getBoundingClientRect().height;
      animate(ctx, w, h);
      frameRef.current = requestAnimationFrame(loop);
    };

    frameRef.current = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('resize', resize);
      ro.disconnect();
      canvasRef.current = null;
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, [animate]);

  useEffect(() => {
    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
  }, []);

  return useMemo(
    () => ({
      addEmojis,
      clearParticles,
      setMode,
      setSpeed,
      startAnimation,
      getParticleCount: () => particlesRef.current.length,
    }),
    [addEmojis, clearParticles, setMode, setSpeed, startAnimation]
  );
}
