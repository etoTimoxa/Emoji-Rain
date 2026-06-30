const BATCH_INTERVAL_MS = 200;

const SPEED_MULTIPLIERS = {
  slow: 0.5,
  normal: 1.0,
  fast: 1.8,
  insane: 3.0,
};

class EmojiQueue {
  constructor() {
    this.queue = [];
    this.mode = 'rain';
    this.speed = 'normal';
    this.paused = false;
    this.speaker = 'Спикер';
    this.totalSent = 0;
    this.recentEmojis = [];
    this.intervalId = null;
    this.onBatch = null;
  }

  start(onBatch) {
    this.onBatch = onBatch;
    this.intervalId = setInterval(() => this.flush(), BATCH_INTERVAL_MS);
  }

  stop() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  add(emoji) {
    if (this.paused) return false;
    this.queue.push(emoji);
    this.totalSent++;
    this._trackRecent(emoji);
    return true;
  }

  addMany(emojis) {
    if (this.paused) return 0;
    let count = 0;
    for (const emoji of emojis) {
      this.queue.push(emoji);
      this.totalSent++;
      this._trackRecent(emoji);
      count++;
    }
    return count;
  }

  _trackRecent(emoji) {
    const now = Date.now();
    this.recentEmojis.push({ emoji, time: now });
    const oneMinuteAgo = now - 60_000;
    this.recentEmojis = this.recentEmojis.filter((e) => e.time > oneMinuteAgo);
  }

  flush() {
    if (this.paused || this.queue.length === 0 || !this.onBatch) return;
    const emojis = this.queue.splice(0);
    this.onBatch({
      emojis,
      mode: this.mode,
      speed: this.speed,
    });
  }

  getStats() {
    const counts = {};
    for (const { emoji } of this.recentEmojis) {
      counts[emoji] = (counts[emoji] || 0) + 1;
    }
    const top5 = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([emoji, count]) => ({ emoji, count }));

    return {
      totalSent: this.totalSent,
      top5LastMinute: top5,
      mode: this.mode,
      speed: this.speed,
      paused: this.paused,
      speaker: this.speaker,
      queueSize: this.queue.length,
    };
  }

  getStatus() {
    return {
      mode: this.mode,
      speed: this.speed,
      paused: this.paused,
      speaker: this.speaker,
    };
  }

  setMode(mode) {
    this.mode = mode;
  }

  setSpeed(speed) {
    this.speed = speed;
  }

  setSpeaker(name) {
    this.speaker = name;
  }

  setPaused(paused) {
    this.paused = paused;
  }

  clear() {
    this.queue = [];
  }

  getSpeedMultiplier() {
    return SPEED_MULTIPLIERS[this.speed] || 1.0;
  }
}

module.exports = { EmojiQueue, SPEED_MULTIPLIERS, BATCH_INTERVAL_MS };
