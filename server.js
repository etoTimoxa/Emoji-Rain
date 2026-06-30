const express = require('express');
const http = require('http');
const path = require('path');
const os = require('os');
const cors = require('cors');
const { Server } = require('socket.io');
const RoomManager = require('./roomManager');
const { EMPTY_ROOM_IDLE_MS } = require('./roomManager');

const PORT = process.env.PORT || 3000;
const EMOJI_REGEX = /^(?:\p{Extended_Pictographic}\uFE0F?(?:\u200D\p{Extended_Pictographic}\uFE0F?)*|\p{Regional_Indicator}{2})$/u;
const RATE_LIMIT_MS = 1000;
const ROCKET_EMOJI = '🚀';

const roomManager = new RoomManager();
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' },
  transports: ['websocket', 'polling'],
});

const ipLastSend = new Map();
const rocketStreak = new Map();

function log(event, data = '') {
  const ts = new Date().toISOString();
  console.log(`[${ts}] ${event}`, data);
}

function roomKey(roomId, ip) {
  return `${roomId}:${ip}`;
}

function getLocalIPs() {
  const ips = [];
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        ips.push(iface.address);
      }
    }
  }
  return ips;
}

function isValidEmoji(str) {
  if (!str || typeof str !== 'string') return false;
  const trimmed = str.trim();
  if (trimmed.length === 0) return false;
  return EMOJI_REGEX.test(trimmed);
}

function getClientIP(socket) {
  const forwarded = socket.handshake.headers['x-forwarded-for'];
  if (forwarded) return String(forwarded).split(',')[0].trim();
  return socket.handshake.address;
}

function checkRateLimit(roomId, ip) {
  const key = roomKey(roomId, ip);
  const now = Date.now();
  const last = ipLastSend.get(key) || 0;
  if (now - last < RATE_LIMIT_MS) return false;
  ipLastSend.set(key, now);
  return true;
}

function checkRocketBurst(roomId, ip, emoji) {
  const key = roomKey(roomId, ip);
  if (emoji !== ROCKET_EMOJI) {
    rocketStreak.set(key, 0);
    return false;
  }
  const streak = (rocketStreak.get(key) || 0) + 1;
  rocketStreak.set(key, streak);
  if (streak >= 3) {
    rocketStreak.set(key, 0);
    return true;
  }
  return false;
}

function purgeRoomTrackers(roomId) {
  const prefix = `${roomId}:`;
  for (const key of ipLastSend.keys()) {
    if (key.startsWith(prefix)) ipLastSend.delete(key);
  }
  for (const key of rocketStreak.keys()) {
    if (key.startsWith(prefix)) rocketStreak.delete(key);
  }
}

function broadcastStatus(roomId) {
  const room = roomManager.getRoom(roomId);
  if (room) {
    io.to(roomId).emit('screen:status', room.queue.getStatus());
  }
}

function broadcastClear(roomId) {
  io.to(roomId).emit('screen:clear');
}

function broadcastBurst(roomId) {
  io.to(roomId).emit('screen:burst');
}

function triggerBurst(roomId) {
  const room = roomManager.getRoom(roomId);
  if (!room) return;

  const popular = ['🔥', '😂', '👏', '❤️', '🎉', '✨', '🚀', '💯', '🙌', '😍'];
  const count = 50 + Math.floor(Math.random() * 51);
  const emojis = Array.from({ length: count }, () =>
    popular[Math.floor(Math.random() * popular.length)]
  );

  const chunks = 10;
  const chunkSize = Math.ceil(emojis.length / chunks);
  const delay = 2000 / chunks;

  for (let i = 0; i < chunks; i++) {
    setTimeout(() => {
      const r = roomManager.getRoom(roomId);
      if (!r) return;
      const chunk = emojis.slice(i * chunkSize, (i + 1) * chunkSize);
      r.queue.addMany(chunk);
      r.queue.flush();
    }, i * delay);
  }

  broadcastBurst(roomId);
  log('BURST', `комната ${roomId}: ${count} эмодзи`);
}

function closeRoom(roomId, reason) {
  const id = roomId.toLowerCase();
  if (!roomManager.getRoom(id)) return false;
  io.to(id).emit('room_closed', { reason });
  roomManager.deleteRoom(id);
  purgeRoomTrackers(id);
  log('ROOM_CLOSED', `${id} (${reason})`);
  return true;
}

roomManager.setBatchHandler((roomId, batch) => {
  const clients = io.sockets.adapter.rooms.get(roomId);
  const count = clients ? clients.size : 0;
  log('BATCH', `комната ${roomId}: ${batch.emojis.length} эмодзи → ${count} клиент(ов)`);
  io.to(roomId).emit('emoji:batch', batch);
});

app.use(cors());
app.use(express.json());

app.post('/api/rooms', (req, res) => {
  const { speaker } = req.body || {};
  const name = typeof speaker === 'string' && speaker.trim() ? speaker.trim() : 'Спикер';
  const { roomId, hostToken } = roomManager.createRoom(name);
  log('ROOM_CREATED', roomId);
  res.json({ success: true, roomId, hostToken });
});

app.get('/api/rooms/:roomId', (req, res) => {
  const room = roomManager.getRoom(req.params.roomId);
  if (!room) return res.status(404).json({ error: 'Комната не найдена' });
  const stats = room.queue.getStats();
  res.json({
    roomId: req.params.roomId.toLowerCase(),
    speaker: stats.speaker,
    mode: stats.mode,
    speed: stats.speed,
    totalSent: stats.totalSent,
  });
});

app.get('/api/rooms/:roomId/stats', (req, res) => {
  const room = roomManager.getRoom(req.params.roomId);
  if (!room) return res.status(404).json({ error: 'Комната не найдена' });
  res.json(room.queue.getStats());
});

app.post('/api/rooms/:roomId/mode', (req, res) => {
  const { mode, hostToken } = req.body || {};
  const room = roomManager.verifyHost(req.params.roomId, hostToken);
  if (!room) return res.status(403).json({ error: 'Нет доступа' });
  const valid = ['rain', 'firework', 'wave', 'chaos'];
  if (!valid.includes(mode)) return res.status(400).json({ error: 'Неверный режим' });
  room.queue.setMode(mode);
  broadcastStatus(req.params.roomId);
  log('MODE', `${req.params.roomId}: ${mode}`);
  res.json({ ok: true, mode });
});

app.post('/api/rooms/:roomId/speed', (req, res) => {
  const { speed, hostToken } = req.body || {};
  const room = roomManager.verifyHost(req.params.roomId, hostToken);
  if (!room) return res.status(403).json({ error: 'Нет доступа' });
  const valid = ['slow', 'normal', 'fast', 'insane'];
  if (!valid.includes(speed)) return res.status(400).json({ error: 'Неверная скорость' });
  room.queue.setSpeed(speed);
  broadcastStatus(req.params.roomId);
  log('SPEED', `${req.params.roomId}: ${speed}`);
  res.json({ ok: true, speed });
});

app.post('/api/rooms/:roomId/clear', (req, res) => {
  const { hostToken } = req.body || {};
  const room = roomManager.verifyHost(req.params.roomId, hostToken);
  if (!room) return res.status(403).json({ error: 'Нет доступа' });
  room.queue.clear();
  broadcastClear(req.params.roomId);
  log('CLEAR', req.params.roomId);
  res.json({ ok: true });
});

app.post('/api/rooms/:roomId/pause', (req, res) => {
  const { paused, hostToken } = req.body || {};
  const room = roomManager.verifyHost(req.params.roomId, hostToken);
  if (!room) return res.status(403).json({ error: 'Нет доступа' });
  room.queue.setPaused(!!paused);
  broadcastStatus(req.params.roomId);
  log('PAUSE', `${req.params.roomId}: ${paused}`);
  res.json({ ok: true, paused: room.queue.paused });
});

app.post('/api/rooms/:roomId/burst', (req, res) => {
  const { hostToken } = req.body || {};
  const room = roomManager.verifyHost(req.params.roomId, hostToken);
  if (!room) return res.status(403).json({ error: 'Нет доступа' });
  triggerBurst(req.params.roomId);
  res.json({ ok: true });
});

app.post('/api/rooms/:roomId/speaker', (req, res) => {
  const { name, hostToken } = req.body || {};
  const room = roomManager.verifyHost(req.params.roomId, hostToken);
  if (!room) return res.status(403).json({ error: 'Нет доступа' });
  if (!name || typeof name !== 'string') return res.status(400).json({ error: 'Укажите имя спикера' });
  room.queue.setSpeaker(name.trim());
  broadcastStatus(req.params.roomId);
  log('SPEAKER', `${req.params.roomId}: ${name}`);
  res.json({ ok: true, speaker: room.queue.speaker });
});

app.post('/api/rooms/:roomId/delete', (req, res) => {
  const { hostToken } = req.body || {};
  const room = roomManager.verifyHost(req.params.roomId, hostToken);
  if (!room) return res.status(403).json({ error: 'Нет доступа' });
  closeRoom(req.params.roomId, 'manual');
  res.json({ success: true });
});

const clientDist = path.join(__dirname, 'client', 'dist');
app.use(express.static(clientDist, {
  setHeaders(res, filePath) {
    if (filePath.endsWith('index.html')) {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    }
  },
}));

app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
    return next();
  }
  const indexPath = path.join(clientDist, 'index.html');
  res.sendFile(indexPath, (err) => {
    if (err) next();
  });
});

io.on('connection', (socket) => {
  const roomId = String(socket.handshake.query.roomId || '').toLowerCase();
  const ip = getClientIP(socket);

  if (!roomId) {
    socket.emit('room_error', { reason: 'no_room' });
    socket.disconnect(true);
    return;
  }

  const room = roomManager.getRoom(roomId);
  if (!room) {
    socket.emit('room_error', { reason: 'invalid_room' });
    socket.disconnect(true);
    return;
  }

  socket.join(roomId);
  socket.data.roomId = roomId;
  log('CONNECT', `${socket.id} → комната ${roomId} (${ip})`);

  socket.emit('screen:status', room.queue.getStatus());

  socket.on('emoji:send', (data) => {
    const { emoji, id } = data || {};
    const currentRoom = roomManager.getRoom(roomId);
    if (!currentRoom) {
      socket.emit('room_closed', { reason: 'invalid_room' });
      return;
    }

    if (!isValidEmoji(emoji)) {
      socket.emit('emoji:error', { message: 'Только один эмодзи-символ', id });
      return;
    }

    if (!checkRateLimit(roomId, ip)) {
      socket.emit('emoji:error', { message: 'Подождите 1 секунду', id });
      return;
    }

    if (checkRocketBurst(roomId, ip, emoji)) {
      log('ROCKET_BURST', `${roomId} от ${ip}`);
      triggerBurst(roomId);
    }

    roomManager.touchActivity(currentRoom);
    const added = currentRoom.queue.add(emoji);
    if (added) {
      socket.emit('emoji:ack', { emoji, id });
      log('EMOJI', `${roomId}: ${emoji} от ${ip}`);
    }
  });

  socket.on('disconnect', () => {
    log('DISCONNECT', `${socket.id} (${roomId})`);
  });
});

setInterval(() => {
  for (const id of roomManager.getEmptyInactiveRoomIds()) {
    closeRoom(id, 'inactivity');
  }
  roomManager.cleanup();
}, 60_000);

function printBanner(ips) {
  const banner = `
  🎬🎬🎬🎬🎬🎬🎬🎬🎬🎬🎬🎬🎬🎬🎬🎬🎬🎬🎬
  🎉  ЭКРАН-РЕАКТОР (EMOJI RAIN)  🎉
  🔥😂👏❤️😍💯🎉🤔😱🙌✨🚀
  🎬🎬🎬🎬🎬🎬🎬🎬🎬🎬🎬🎬🎬🎬🎬🎬🎬🎬🎬

  Сервер запущен!

  Локально:
    Главная:        http://localhost:${PORT}/
`;
  console.log(banner);

  if (ips.length > 0) {
    console.log('  В сети:');
    for (const ip of ips) {
      console.log(`    http://${ip}:${PORT}/`);
    }
  }

  console.log('\n  Создайте комнату на главной странице\n');
}

const ips = getLocalIPs();
server.listen(PORT, '0.0.0.0', () => {
  printBanner(ips);
});

module.exports = { app, server, roomManager };
