import { useState, useCallback } from 'react';
import { playPopSound, vibrate } from '../audio';

const COOLDOWN_MS = 1000;

export default function EmojiGrid({ onSend, disabled }) {
  const emojis = [
    '😂', '👏', '🔥', '❤️', '😍', '💯',
    '🎉', '🤔', '😱', '🙌', '✨', '🚀',
  ];
  const [activeEmoji, setActiveEmoji] = useState(null);
  const [flashEmoji, setFlashEmoji] = useState(null);
  const [cooldowns, setCooldowns] = useState({});

  const handlePress = useCallback(
    (emoji) => {
      if (disabled || cooldowns[emoji]) return;

      const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      setActiveEmoji(emoji);
      setFlashEmoji(emoji);
      setTimeout(() => setActiveEmoji(null), 200);
      setTimeout(() => setFlashEmoji(null), 300);

      playPopSound();
      vibrate();
      onSend(emoji, id);

      setCooldowns((prev) => ({ ...prev, [emoji]: COOLDOWN_MS }));
      const interval = setInterval(() => {
        setCooldowns((prev) => {
          const remaining = (prev[emoji] || 0) - 100;
          if (remaining <= 0) {
            clearInterval(interval);
            const next = { ...prev };
            delete next[emoji];
            return next;
          }
          return { ...prev, [emoji]: remaining };
        });
      }, 100);
    },
    [disabled, cooldowns, onSend]
  );

  return (
    <div className="emoji-grid">
      {emojis.map((emoji) => {
        const isActive = activeEmoji === emoji;
        const isFlashing = flashEmoji === emoji;
        const cd = cooldowns[emoji];

        return (
          <button
            key={emoji}
            className={`emoji-btn ${isFlashing ? 'flash' : ''}`}
            onClick={() => handlePress(emoji)}
            disabled={!!cd || disabled}
            style={{
              transform: isActive ? 'scale(1.3)' : 'scale(1)',
            }}
            aria-label={`Отправить ${emoji}`}
          >
            <span className="emoji-char">{emoji}</span>
            {cd && (
              <span className="cooldown-overlay">
                {Math.ceil(cd / 1000)}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
