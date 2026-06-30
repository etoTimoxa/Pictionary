import { useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.DEV ? '' : window.location.origin;

export function useRoomSocket(roomId, { asDisplay = false } = {}) {
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const [roomError, setRoomError] = useState(null);
  const [state, setState] = useState(null);

  useEffect(() => {
    if (!roomId) return;

    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      socket.emit('room:join', {
        roomId: roomId.toLowerCase(),
        asDisplay,
        asSpectator: asDisplay,
      });
    });

    socket.on('disconnect', () => setConnected(false));
    socket.on('room:joined', ({ state: s }) => setState(s));
    socket.on('room:state', (s) => setState(s));
    socket.on('room:error', ({ reason }) => setRoomError(reason || 'invalid_room'));
    socket.on('room_closed', ({ reason }) => {
      setRoomError(reason || 'closed');
      setConnected(false);
      socket.disconnect();
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [roomId, asDisplay]);

  const emit = useCallback((event, data) => {
    socketRef.current?.emit(event, data);
  }, []);

  const on = useCallback((event, handler) => {
    const socket = socketRef.current;
    if (!socket) return () => {};
    socket.on(event, handler);
    return () => socket.off(event, handler);
  }, []);

  return { socket: socketRef.current, connected, roomError, state, emit, on };
}

export function usePlayerSocket() {
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const [roomError, setRoomError] = useState(null);

  useEffect(() => {
    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
    });

    socketRef.current = socket;

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));
    socket.on('room:error', ({ reason }) => setRoomError(reason || 'invalid_room'));
    socket.on('room_closed', ({ reason }) => {
      setRoomError(reason || 'closed');
      socket.disconnect();
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  const emit = useCallback((event, data) => {
    socketRef.current?.emit(event, data);
  }, []);

  const on = useCallback((event, handler) => {
    const socket = socketRef.current;
    if (!socket) return () => {};
    socket.on(event, handler);
    return () => socket.off(event, handler);
  }, []);

  return { connected, roomError, emit, on, setRoomError };
}

export async function apiRequest(path, options = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });
  const data = await res.json();
  return { ok: res.ok, status: res.status, ...data };
}

export async function createRoom(settings) {
  return apiRequest('/api/rooms', {
    method: 'POST',
    body: JSON.stringify({ settings }),
  });
}

export default useRoomSocket;
