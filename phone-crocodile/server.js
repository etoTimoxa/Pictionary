const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const os = require('os');
const RoomManager = require('./roomManager');
const { getAllCategories } = require('./dictionary');

const PORT = process.env.PORT || 3000;
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
});

const roomManager = new RoomManager();

app.use(express.json({ limit: '10mb' }));

function getLocalIp() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return 'localhost';
}

function setupRoomTimeout(room) {
  room.onTimeout = (turnInfo) => {
    if (room.state === 'completed') {
      broadcastRoomState(room);
      io.to(room.id).emit('chain:complete', {
        chain: room.chain,
        initialWord: room.initialWord,
        finalGuess: room.getFinalGuess(),
      });
    } else if (turnInfo) {
      sendTurnToPlayer(room, turnInfo);
    }
  };
}

function broadcastRoomState(room) {
  io.to(room.id).emit('room:state', room.getPublicState());
}

function sendTurnToPlayer(room, turnInfo) {
  if (!turnInfo) return;

  const { stepType, player, previousData, duration } = turnInfo;
  const socketId = player.socketId;

  if (stepType === 'draw') {
    io.to(socketId).emit('turn:draw', {
      word: previousData,
      duration,
      stepNumber: room.currentStep,
      totalSteps: room.settings.chainLength,
    });
  } else {
    io.to(socketId).emit('turn:guess', {
      image: previousData,
      duration,
      stepNumber: room.currentStep,
      totalSteps: room.settings.chainLength,
    });
  }

  broadcastRoomState(room);
}

function closeRoom(roomId, reason = 'closed') {
  const room = roomManager.getRoom(roomId);
  if (!room) return false;
  room.close();
  io.to(room.id).emit('room_closed', { reason });
  roomManager.deleteRoom(roomId);
  return true;
}

// --- REST API ---

app.post('/api/rooms', (req, res) => {
  const { settings } = req.body || {};
  const { roomId, hostToken } = roomManager.createRoom(settings || {});
  const room = roomManager.getRoom(roomId);
  setupRoomTimeout(room);
  res.json({ success: true, roomId, hostToken });
});

app.get('/api/rooms/:roomId', (req, res) => {
  const room = roomManager.getRoom(req.params.roomId);
  if (!room) return res.status(404).json({ success: false, error: 'Комната не найдена' });
  res.json({
    success: true,
    roomId: room.id,
    state: room.getPublicState(),
  });
});

app.post('/api/rooms/:roomId/settings', (req, res) => {
  const { settings, hostToken } = req.body || {};
  const room = roomManager.verifyHost(req.params.roomId, hostToken);
  if (!room) return res.status(403).json({ success: false, error: 'Неверный токен' });

  room.updateSettings(settings);
  if (settings?.customWord) {
    room.initialWord = settings.customWord;
  }
  broadcastRoomState(room);
  res.json({ success: true });
});

app.post('/api/rooms/:roomId/start', (req, res) => {
  const { hostToken } = req.body || {};
  const room = roomManager.verifyHost(req.params.roomId, hostToken);
  if (!room) return res.status(403).json({ success: false, error: 'Неверный токен' });

  const turnInfo = room.startGame();
  if (!turnInfo) {
    return res.status(400).json({ success: false, error: 'Нельзя начать игру' });
  }

  sendTurnToPlayer(room, turnInfo);
  broadcastRoomState(room);
  res.json({ success: true });
});

app.get('/api/rooms/:roomId/reset', (req, res) => {
  const room = roomManager.verifyHost(req.params.roomId, req.query.hostToken);
  if (!room) return res.status(403).json({ success: false, error: 'Неверный токен' });

  room.reset();
  broadcastRoomState(room);
  res.json({ success: true });
});

app.post('/api/rooms/:roomId/reveal', (req, res) => {
  const { hostToken } = req.body || {};
  const room = roomManager.verifyHost(req.params.roomId, hostToken);
  if (!room) return res.status(403).json({ success: false, error: 'Неверный токен' });
  if (room.state !== 'completed' && room.state !== 'revealing') {
    return res.status(400).json({ success: false, error: 'Игра ещё не завершена' });
  }

  const revealState = room.startReveal();
  io.to(room.id).emit('chain:reveal', revealState);
  broadcastRoomState(room);
  res.json({ success: true, revealState });
});

app.post('/api/rooms/:roomId/delete', (req, res) => {
  const { hostToken } = req.body || {};
  const room = roomManager.verifyHost(req.params.roomId, hostToken);
  if (!room) return res.status(403).json({ success: false, error: 'Неверный токен' });

  closeRoom(req.params.roomId, 'manual');
  res.json({ success: true });
});

app.get('/api/categories', (req, res) => {
  res.json(getAllCategories());
});

app.get('/api/local-ip', (req, res) => {
  res.json({ ip: getLocalIp(), port: PORT });
});

// Legacy routes (redirect behavior)
app.post('/api/room', (req, res) => {
  const { settings } = req.body || {};
  const { roomId, hostToken } = roomManager.createRoom(settings || {});
  const room = roomManager.getRoom(roomId);
  setupRoomTimeout(room);
  res.json({ success: true, roomId, hostToken });
});

const clientDist = path.join(__dirname, 'client', 'dist');
app.use(express.static(clientDist));

app.get('*', (req, res) => {
  if (req.path.startsWith('/api')) {
    return res.status(404).json({ error: 'Not found' });
  }
  res.sendFile(path.join(clientDist, 'index.html'));
});

// --- Socket.io ---

io.on('connection', (socket) => {
  socket.on('room:join', ({ roomId, asSpectator = false, asDisplay = false }) => {
    const room = roomManager.getRoom(roomId);
    if (!room || room.state === 'closed') {
      socket.emit('room:error', { reason: 'invalid_room', message: 'Комната не найдена' });
      return;
    }

    const id = room.id;
    socket.join(id);
    socket.data.roomId = id;
    socket.data.isSpectator = asSpectator;
    socket.data.isDisplay = asDisplay;

    if (asDisplay) {
      socket.emit('room:joined', { roomId: id, state: room.getPublicState() });
      return;
    }

    const participant = room.addPlayer(socket.id, null, asSpectator);
    socket.emit('room:joined', {
      roomId: id,
      participant,
      state: room.getPublicState(),
    });

    broadcastRoomState(room);
  });

  socket.on('step:submit', ({ data }) => {
    const room = roomManager.getRoom(socket.data.roomId);
    if (!room || room.state !== 'playing') return;

    const result = room.submitStep(socket.id, data);
    if (result.error) {
      socket.emit('step:error', { message: result.error });
      return;
    }

    socket.emit('step:accepted');

    const turnInfo = room.advanceAfterSubmit();
    if (room.state === 'completed') {
      broadcastRoomState(room);
      io.to(room.id).emit('chain:complete', {
        chain: room.chain,
        initialWord: room.initialWord,
        finalGuess: room.getFinalGuess(),
      });
    } else if (turnInfo) {
      sendTurnToPlayer(room, turnInfo);
    }
  });

  socket.on('chain:next', () => {
    const room = roomManager.getRoom(socket.data.roomId);
    if (!room) return;
    const revealState = room.nextRevealStep();
    io.to(room.id).emit('chain:step', revealState);
  });

  socket.on('chain:prev', () => {
    const room = roomManager.getRoom(socket.data.roomId);
    if (!room) return;
    const revealState = room.prevRevealStep();
    io.to(room.id).emit('chain:step', revealState);
  });

  socket.on('reaction:send', ({ emoji }) => {
    const room = roomManager.getRoom(socket.data.roomId);
    if (!room) return;
    const reaction = room.addReaction(emoji);
    io.to(room.id).emit('reaction:new', reaction);
  });

  socket.on('player:state', () => {
    const room = roomManager.getRoom(socket.data.roomId);
    if (!room) return;
    socket.emit('player:state', room.getPlayerState(socket.id));
  });

  socket.on('disconnect', () => {
    const roomId = socket.data.roomId;
    if (!roomId || socket.data.isDisplay) return;

    const room = roomManager.getRoom(roomId);
    if (!room) return;

    room.removePlayer(socket.id);
    broadcastRoomState(room);
  });
});

setInterval(() => roomManager.cleanup(), 60 * 60 * 1000);

server.listen(PORT, '0.0.0.0', () => {
  const localIp = getLocalIp();
  console.log(`🐊 Телефонный крокодил запущен`);
  console.log(`   Локально:  http://localhost:${PORT}`);
  console.log(`   В сети:    http://${localIp}:${PORT}`);
});
