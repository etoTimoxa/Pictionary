const { randomBytes } = require('crypto');
const { GameRoom } = require('./gameRoom');

const ROOM_ID_CHARS = 'abcdefghjkmnpqrstuvwxyz23456789';
const ROOM_MAX_AGE_MS = 24 * 60 * 60 * 1000;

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
    this.rooms = new Map();
  }

  createRoom(initialSettings = {}) {
    let roomId;
    do {
      roomId = generateCode(6);
    } while (this.rooms.has(roomId));

    const hostToken = randomBytes(16).toString('hex');
    const room = new GameRoom(roomId, hostToken);

    if (initialSettings.customWord) {
      room.initialWord = initialSettings.customWord;
    }
    if (Object.keys(initialSettings).length > 0) {
      room.updateSettings(initialSettings);
    }

    this.rooms.set(roomId, room);
    return { roomId, hostToken };
  }

  getRoom(roomId) {
    if (!roomId || typeof roomId !== 'string') return null;
    const id = roomId.toLowerCase();
    const room = this.rooms.get(id);
    if (!room) return null;

    if (Date.now() - room.createdAt > ROOM_MAX_AGE_MS) {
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

  deleteRoom(roomId) {
    this.rooms.delete(roomId.toLowerCase());
  }

  cleanup() {
    const now = Date.now();
    for (const [id, room] of this.rooms.entries()) {
      if (now - room.createdAt > ROOM_MAX_AGE_MS) {
        this.rooms.delete(id);
      }
    }
  }
}

module.exports = RoomManager;
