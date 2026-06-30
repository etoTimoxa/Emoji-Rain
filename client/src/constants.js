export const DEFAULT_SPEAKER = 'Спикер';

export const EMOJI_LIST = [
  '😂', '👏', '🔥', '❤️', '😍', '💯',
  '🎉', '🤔', '😱', '🙌', '✨', '🚀',
];

export const MODES = [
  { id: 'rain', label: 'Дождь', icon: '🌧️', description: 'Падают сверху вниз' },
  { id: 'firework', label: 'Салют', icon: '🎆', description: 'Взрыв снизу вверх' },
  { id: 'wave', label: 'Волна', icon: '🌊', description: 'Горизонтальная волна' },
  { id: 'chaos', label: 'Хаос', icon: '💥', description: 'Случайные направления' },
];

export const SPEEDS = [
  { id: 'slow', label: 'Медленно', multiplier: 0.5 },
  { id: 'normal', label: 'Нормально', multiplier: 1.0 },
  { id: 'fast', label: 'Быстро', multiplier: 1.8 },
  { id: 'insane', label: 'Безумие', multiplier: 3.0 },
];

export const SPEED_MULTIPLIERS = {
  slow: 0.5,
  normal: 1.0,
  fast: 1.8,
  insane: 3.0,
};

export const MODE_LABELS = {
  rain: 'Дождь',
  firework: 'Салют',
  wave: 'Волна',
  chaos: 'Хаос',
};

export const ADMIN_PASSWORD = 'admin123';

export const COLORS = {
  dark: {
    bg: '#0a0a0f',
    surface: '#16161f',
    text: '#f0f0f5',
    textMuted: '#8888a0',
    accent: '#6c5ce7',
    accentHover: '#5a4bd1',
    danger: '#e74c3c',
    success: '#2ecc71',
    border: '#2a2a3a',
  },
  light: {
    bg: '#f5f5f8',
    surface: '#ffffff',
    text: '#1a1a2e',
    textMuted: '#666680',
    accent: '#6c5ce7',
    accentHover: '#5a4bd1',
    danger: '#e74c3c',
    success: '#2ecc71',
    border: '#e0e0ea',
  },
};
