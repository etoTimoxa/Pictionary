const { getRandomWord } = require('./dictionary');

const PLAYER_COLORS = ['🟠', '🟣', '🔵', '🟢', '🟡', '🔴', '🟤', '⚪'];
const PLAYER_COLOR_HEX = ['#f97316', '#a855f7', '#3b82f6', '#22c55e', '#eab308', '#ef4444', '#a16207', '#94a3b8'];

class GameRoom {
  constructor(id, hostToken) {
    this.id = id;
    this.hostToken = hostToken;
    this.players = new Map();
    this.spectators = new Map();
    this.state = 'lobby';
    this.settings = {
      chainLength: 6,
      drawTime: 45,
      guessTime: 20,
      category: 'simple',
      customWord: '',
      customWords: [],
      phoneMode: 'own',
    };
    this.initialWord = '';
    this.chain = [];
    this.currentStep = 0;
    this.playerOrder = [];
    this.timer = null;
    this.timerEndAt = null;
    this.revealIndex = -1;
    this.reactions = [];
    this.createdAt = Date.now();
  }

  addPlayer(socketId, name, isSpectator = false) {
    if (isSpectator) {
      const spectatorId = `spectator-${this.spectators.size + 1}`;
      this.spectators.set(socketId, {
        id: spectatorId,
        name: `Зритель ${this.spectators.size + 1}`,
        socketId,
      });
      return { id: spectatorId, name: `Зритель ${this.spectators.size + 1}`, isSpectator: true };
    }

    const playerNum = this.players.size + 1;
    const playerId = `player-${playerNum}`;
    const colorIndex = (playerNum - 1) % PLAYER_COLORS.length;
    const player = {
      id: playerId,
      name: `Игрок ${playerNum}`,
      socketId,
      color: PLAYER_COLORS[colorIndex],
      colorHex: PLAYER_COLOR_HEX[colorIndex],
      index: playerNum - 1,
    };
    this.players.set(socketId, player);
    return player;
  }

  removePlayer(socketId) {
    this.players.delete(socketId);
    this.spectators.delete(socketId);
  }

  getPlayerList() {
    return Array.from(this.players.values());
  }

  getSpectatorCount() {
    return this.spectators.size;
  }

  updateSettings(settings) {
    Object.assign(this.settings, settings);
    if (settings.customWord) {
      this.initialWord = settings.customWord;
    }
    if (settings.customWords) {
      this.settings.customWords = settings.customWords
        .split(/[,;\n]/)
        .map((w) => w.trim())
        .filter(Boolean);
    }
  }

  canStart() {
    return this.players.size >= 4 && this.state === 'lobby';
  }

  startGame() {
    if (!this.canStart()) return null;

    this.playerOrder = this.shuffle(Array.from(this.players.values()));
    this.chain = [];
    this.currentStep = 0;
    this.state = 'playing';

    if (!this.initialWord) {
      this.initialWord = getRandomWord(
        this.settings.category,
        this.settings.customWords
      );
    }

    this.chain.push({
      type: 'word',
      playerId: null,
      playerName: 'Начало',
      data: this.initialWord,
      timestamp: Date.now(),
    });

    return this.startNextStep();
  }

  shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  getStepType(stepIndex) {
    return stepIndex % 2 === 1 ? 'draw' : 'guess';
  }

  getCurrentPlayer() {
    const playerIndex = (this.currentStep - 1) % this.playerOrder.length;
    return this.playerOrder[playerIndex];
  }

  getPreviousData() {
    if (this.chain.length === 0) return '';
    return this.chain[this.chain.length - 1].data;
  }

  startNextStep() {
    this.clearTimer();

    if (this.currentStep >= this.settings.chainLength) {
      this.state = 'completed';
      return;
    }

    this.currentStep++;
    const stepType = this.getStepType(this.currentStep);
    const player = this.getCurrentPlayer();
    const previousData = this.getPreviousData();

    const duration = stepType === 'draw' ? this.settings.drawTime : this.settings.guessTime;
    this.timerEndAt = Date.now() + duration * 1000;

    this._pendingStepType = stepType;
    this.timer = setTimeout(() => {
      const turnInfo = this.handleTimeout(this._pendingStepType);
      this.onTimeout?.(turnInfo);
    }, duration * 1000);

    return {
      stepType,
      player,
      previousData,
      duration,
      stepNumber: this.currentStep,
      totalSteps: this.settings.chainLength,
    };
  }

  handleTimeout(stepType) {
    const existing = this.chain.find(
      (s) => s.stepIndex === this.currentStep
    );
    if (existing) return;

    const player = this.getCurrentPlayer();
    const data = stepType === 'draw' ? this.getBlankCanvas() : '???';

    this.chain.push({
      type: stepType,
      playerId: player.id,
      playerName: player.name,
      data,
      timestamp: Date.now(),
      stepIndex: this.currentStep,
      timedOut: true,
    });

    return this.advanceAfterSubmit();
  }

  getBlankCanvas() {
  const canvas = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
    return canvas;
  }

  submitStep(socketId, data) {
    const player = this.players.get(socketId);
    if (!player) return { error: 'Игрок не найден' };

    const currentPlayer = this.getCurrentPlayer();
    if (player.id !== currentPlayer.id) {
      return { error: 'Не ваша очередь' };
    }

    const existing = this.chain.find((s) => s.stepIndex === this.currentStep);
    if (existing) return { error: 'Шаг уже отправлен' };

    const stepType = this.getStepType(this.currentStep);
    this.clearTimer();

    this.chain.push({
      type: stepType,
      playerId: player.id,
      playerName: player.name,
      data: data || (stepType === 'guess' ? '???' : this.getBlankCanvas()),
      timestamp: Date.now(),
      stepIndex: this.currentStep,
    });

    return { success: true };
  }

  clearTimer() {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.timerEndAt = null;
  }

  advanceAfterSubmit() {
    const result = this.startNextStep();
    return result;
  }

  startReveal() {
    this.state = 'revealing';
    this.revealIndex = -1;
    return this.getRevealState();
  }

  nextRevealStep() {
    if (this.revealIndex < this.chain.length - 1) {
      this.revealIndex++;
    }
    return this.getRevealState();
  }

  prevRevealStep() {
    if (this.revealIndex > 0) {
      this.revealIndex--;
    }
    return this.getRevealState();
  }

  getRevealState() {
    return {
      revealIndex: this.revealIndex,
      totalSteps: this.chain.length,
      steps: this.chain,
      initialWord: this.initialWord,
      finalGuess: this.getFinalGuess(),
    };
  }

  getFinalGuess() {
    for (let i = this.chain.length - 1; i >= 0; i--) {
      if (this.chain[i].type === 'guess') {
        return this.chain[i].data;
      }
    }
    return '???';
  }

  addReaction(emoji) {
    const reaction = { emoji, timestamp: Date.now(), id: Math.random().toString(36).slice(2) };
    this.reactions.push(reaction);
    if (this.reactions.length > 50) {
      this.reactions = this.reactions.slice(-50);
    }
    return reaction;
  }

  reset() {
    this.clearTimer();
    this.state = 'lobby';
    this.chain = [];
    this.currentStep = 0;
    this.playerOrder = [];
    this.initialWord = '';
    this.revealIndex = -1;
    this.reactions = [];
    this.timerEndAt = null;
  }

  close() {
    this.clearTimer();
    this.state = 'closed';
  }

  getPublicState() {
    const currentPlayer = this.state === 'playing' ? this.getCurrentPlayer() : null;
    const stepType = this.state === 'playing' ? this.getStepType(this.currentStep) : null;

    return {
      roomId: this.id,
      state: this.state,
      players: this.getPlayerList(),
      spectatorCount: this.getSpectatorCount(),
      settings: this.settings,
      currentStep: this.currentStep,
      totalSteps: this.settings.chainLength,
      stepType,
      currentPlayer,
      timerEndAt: this.timerEndAt,
      initialWord: this.state === 'completed' || this.state === 'revealing' ? this.initialWord : null,
      canStart: this.canStart(),
      revealState: this.state === 'revealing' ? this.getRevealState() : null,
      reactions: this.reactions.slice(-20),
    };
  }

  getPlayerState(socketId) {
    const player = this.players.get(socketId);
    const publicState = this.getPublicState();

    if (!player || this.state !== 'playing') {
      return { ...publicState, myTurn: false, turnData: null };
    }

    const currentPlayer = this.getCurrentPlayer();
    const isMyTurn = player.id === currentPlayer.id;
    const stepType = this.getStepType(this.currentStep);
    const previousData = this.getPreviousData();

    return {
      ...publicState,
      player,
      myTurn: isMyTurn,
      turnType: isMyTurn ? stepType : null,
      turnData: isMyTurn ? previousData : null,
      nextPlayer: this.getNextPlayerInfo(),
    };
  }

  getNextPlayerInfo() {
    if (this.settings.phoneMode !== 'pass') return null;
    const nextStepIndex = this.currentStep + 1;
    if (nextStepIndex > this.settings.chainLength) return null;
    const nextPlayerIndex = (nextStepIndex - 1) % this.playerOrder.length;
    return this.playerOrder[nextPlayerIndex];
  }

  toArchiveEntry() {
    return {
      id: this.id,
      date: new Date().toISOString(),
      initialWord: this.initialWord,
      finalGuess: this.getFinalGuess(),
      chain: this.chain,
      players: this.getPlayerList().map((p) => p.name),
    };
  }
}

module.exports = { GameRoom, PLAYER_COLORS, PLAYER_COLOR_HEX };
