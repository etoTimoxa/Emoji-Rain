const { randomBytes } = require('crypto');
const { EmojiQueue } = require('./emojiQueue');

const ROOM_ID_CHARS = 'abcdefghjkmnpqrstuvwxyz23456789';
const ROOM_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const EMPTY_ROOM_IDLE_MS = 2 * 60 * 60 * 1000;

function generateCode(length) {
  const bytes = randomBytes(length);
  let result = '';
  for (let i = 0; i < length; i++) {
    result += ROOM_ID_CHARS[bytes[i] % ROOM_ID_CHARS.length];
  }
  return result;
}

class RoomManager {
  constructor() {
    /** @type {Map<string, { queue: EmojiQueue, hostToken: string, createdAt: number, lastActivityAt: number }>} */
    this.rooms = new Map();
    this.onRoomBatch = null;
  }

  setBatchHandler(handler) {
    this.onRoomBatch = handler;
  }

  createRoom(speaker = 'Спикер') {
    let roomId;
    do {
      roomId = generateCode(6);
    } while (this.rooms.has(roomId));

    const hostToken = randomBytes(16).toString('hex');
    const queue = new EmojiQueue();
    queue.setSpeaker(speaker);

    const id = roomId;
    queue.start((batch) => {
      if (this.onRoomBatch) this.onRoomBatch(id, batch);
    });

    const now = Date.now();
    this.rooms.set(roomId, {
      queue,
      hostToken,
      createdAt: now,
      lastActivityAt: now,
    });

    return { roomId, hostToken };
  }

  getRoom(roomId) {
    if (!roomId || typeof roomId !== 'string') return null;
    const id = roomId.toLowerCase();
    const room = this.rooms.get(id);
    if (!room) return null;

    if (Date.now() - room.createdAt > ROOM_MAX_AGE_MS) {
      room.queue.stop();
      this.rooms.delete(id);
      return null;
    }

    return room;
  }

  verifyHost(roomId, hostToken) {
    const room = this.getRoom(roomId);
    if (!room) return null;
    if (room.hostToken !== hostToken) return null;
    return room;
  }

  touchActivity(room) {
    room.lastActivityAt = Date.now();
  }

  deleteRoom(roomId) {
    const id = roomId.toLowerCase();
    const room = this.rooms.get(id);
    if (room) {
      room.queue.stop();
      this.rooms.delete(id);
    }
  }

  getEmptyInactiveRoomIds(maxIdleMs = EMPTY_ROOM_IDLE_MS) {
    const now = Date.now();
    const ids = [];
    for (const [id, room] of this.rooms.entries()) {
      const stats = room.queue.getStats();
      if (stats.totalSent === 0 && now - room.lastActivityAt > maxIdleMs) {
        ids.push(id);
      }
    }
    return ids;
  }

  cleanup() {
    const now = Date.now();
    for (const [id, room] of this.rooms.entries()) {
      if (now - room.createdAt > ROOM_MAX_AGE_MS) {
        room.queue.stop();
        this.rooms.delete(id);
      }
    }
  }
}

module.exports = RoomManager;
module.exports.EMPTY_ROOM_IDLE_MS = EMPTY_ROOM_IDLE_MS;
