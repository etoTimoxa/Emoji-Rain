export default function EmojiHistory({ history }) {
  if (!history.length) return null;

  return (
    <div className="emoji-history">
      <span className="history-label">Недавние:</span>
      <div className="history-items">
        {history.map((item, i) => (
          <span key={`${item.emoji}-${item.time}-${i}`} className="history-emoji">
            {item.emoji}
          </span>
        ))}
      </div>
    </div>
  );
}
