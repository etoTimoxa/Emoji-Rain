import { useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = window.location.origin;

export function useSocket(roomId) {
  const socketRef = useRef(null);
  const batchHandlerRef = useRef(null);
  const clearHandlerRef = useRef(null);
  const burstHandlerRef = useRef(null);
  const ackHandlerRef = useRef(null);
  const errorHandlerRef = useRef(null);

  const [connected, setConnected] = useState(false);
  const [roomError, setRoomError] = useState(null);
  const [status, setStatus] = useState({
    mode: 'rain',
    speed: 'normal',
    paused: false,
    speaker: 'Спикер',
  });

  useEffect(() => {
    if (!roomId) return;

    const id = roomId.toLowerCase();
    const socket = io(SOCKET_URL, {
      query: { roomId: id },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionAttempts: Infinity,
    });

    socketRef.current = socket;

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));

    socket.on('screen:status', (data) => setStatus(data));

    socket.on('emoji:batch', (data) => batchHandlerRef.current?.(data));
    socket.on('screen:clear', () => clearHandlerRef.current?.());
    socket.on('screen:burst', () => burstHandlerRef.current?.());
    socket.on('emoji:ack', (data) => ackHandlerRef.current?.(data));
    socket.on('emoji:error', (data) => errorHandlerRef.current?.(data));

    socket.on('room_error', ({ reason }) => {
      setRoomError(reason || 'invalid_room');
      setConnected(false);
    });

    socket.on('room_closed', ({ reason }) => {
      setRoomError(reason || 'closed');
      setConnected(false);
      socket.disconnect();
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [roomId]);

  const sendEmoji = useCallback((emoji, msgId) => {
    socketRef.current?.emit('emoji:send', { emoji, id: msgId });
  }, []);

  const onBatch = useCallback((handler) => {
    batchHandlerRef.current = handler;
    return () => {
      if (batchHandlerRef.current === handler) batchHandlerRef.current = null;
    };
  }, []);

  const onClear = useCallback((handler) => {
    clearHandlerRef.current = handler;
    return () => {
      if (clearHandlerRef.current === handler) clearHandlerRef.current = null;
    };
  }, []);

  const onBurst = useCallback((handler) => {
    burstHandlerRef.current = handler;
    return () => {
      if (burstHandlerRef.current === handler) burstHandlerRef.current = null;
    };
  }, []);

  const onEmojiAck = useCallback((handler) => {
    ackHandlerRef.current = handler;
    return () => {
      if (ackHandlerRef.current === handler) ackHandlerRef.current = null;
    };
  }, []);

  const onEmojiError = useCallback((handler) => {
    errorHandlerRef.current = handler;
    return () => {
      if (errorHandlerRef.current === handler) errorHandlerRef.current = null;
    };
  }, []);

  return {
    connected,
    roomError,
    status,
    sendEmoji,
    onBatch,
    onClear,
    onBurst,
    onEmojiAck,
    onEmojiError,
  };
}

export async function apiRequest(path, options = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });
  const data = await res.json();
  return { ok: res.ok, status: res.status, ...data };
}

export async function createRoom(speaker) {
  return apiRequest('/api/rooms', {
    method: 'POST',
    body: JSON.stringify({ speaker }),
  });
}

export async function apiPostRoom(roomId, endpoint, body) {
  return apiRequest(`/api/rooms/${roomId}${endpoint}`, {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export async function apiGetRoom(roomId, endpoint) {
  return apiRequest(`/api/rooms/${roomId}${endpoint}`);
}
