import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FiLogIn, FiClock, FiSmartphone } from 'react-icons/fi';
import { usePlayerSocket } from '../hooks/useSocket';
import DrawingCanvas from '../components/DrawingCanvas';
import GuessView from '../components/GuessView';
import PlayerAvatar from '../components/PlayerAvatar';
import RoomClosed from '../components/RoomClosed';
import { REACTION_EMOJIS } from '../constants';
import { resumeAudio } from '../utils/audio';

export default function PlayerPage() {
  const { roomId: paramRoomId } = useParams();
  const navigate = useNavigate();
  const { connected, emit, on, roomError } = usePlayerSocket();

  const [roomCode, setRoomCode] = useState(paramRoomId || '');
  const [joined, setJoined] = useState(false);
  const [player, setPlayer] = useState(null);
  const [state, setState] = useState(null);
  const [turn, setTurn] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [isSpectator, setIsSpectator] = useState(false);

  useEffect(() => {
    if (paramRoomId && !joined) {
      handleJoin(paramRoomId, false);
    }
  }, [paramRoomId]);

  useEffect(() => {
    if (!connected) return;

    const handlers = [
      ['room:joined', ({ participant, state: s }) => {
        setJoined(true);
        setPlayer(participant);
        setState(s);
        setIsSpectator(participant?.isSpectator);
      }],
      ['room:state', (s) => setState(s)],
      ['turn:draw', (data) => {
        setTurn({ type: 'draw', ...data });
        setSubmitted(false);
        resumeAudio();
      }],
      ['turn:guess', (data) => {
        setTurn({ type: 'guess', ...data });
        setSubmitted(false);
        resumeAudio();
      }],
      ['step:accepted', () => {
        setSubmitted(true);
        setTurn(null);
      }],
      ['chain:complete', () => {
        setTurn(null);
        setSubmitted(true);
      }],
      ['player:state', (s) => {
        setState(s);
        if (s.player) setPlayer(s.player);
      }],
    ];

    const cleanups = handlers.map(([event, handler]) => on(event, handler));
    return () => cleanups.forEach((fn) => fn());
  }, [connected, on]);

  const handleJoin = useCallback((code, asSpectator) => {
    const id = (code || roomCode).toLowerCase();
    if (!id || id.length < 4) {
      alert('Введите код комнаты');
      return;
    }
    resumeAudio();
    emit('room:join', { roomId: id, asSpectator });
  }, [roomCode, emit]);

  const handleSubmit = useCallback((data) => {
    emit('step:submit', { data });
    setSubmitted(true);
  }, [emit]);

  const handleReaction = useCallback((emoji) => {
    emit('reaction:send', { emoji });
  }, [emit]);

  if (roomError) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-dark)', padding: '1rem' }}>
        <RoomClosed reason={roomError} roomId={paramRoomId || roomCode} className="room-closed--dark" />
      </div>
    );
  }

  if (!joined) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem',
          background: 'var(--bg-dark)',
        }}
      >
        <h1 style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '0.5rem' }}>🐊 Крокодил</h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>Войдите в комнату</p>

        <div style={{ width: '100%', maxWidth: 320 }}>
          <input
            className="input"
            type="text"
            value={roomCode}
            onChange={(e) => setRoomCode(e.target.value.toLowerCase().slice(0, 6))}
            placeholder="Код комнаты"
            style={{ fontSize: '1.5rem', textAlign: 'center', letterSpacing: '0.2em', marginBottom: '1rem' }}
          />

          <button
            className="btn btn-primary btn-lg"
            onClick={() => handleJoin(roomCode, false)}
            style={{ width: '100%', marginBottom: '0.75rem' }}
          >
            <FiLogIn size={20} /> Войти в игру
          </button>

          <button
            className="btn btn-secondary"
            onClick={() => handleJoin(roomCode, true)}
            style={{ width: '100%' }}
          >
            Войти как зритель
          </button>
        </div>
      </div>
    );
  }

  if (isSpectator) {
    return (
      <div style={{ minHeight: '100vh', padding: '2rem', textAlign: 'center', background: 'var(--bg-dark)' }}>
        <h2 style={{ marginBottom: '1rem' }}>👀 Вы зритель</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '2rem' }}>
          Смотрите раскрытие на большом экране!
        </p>
        {state?.state === 'revealing' && (
          <div>
            <p style={{ marginBottom: '1rem' }}>Кидайте реакции:</p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
              {REACTION_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  onClick={() => handleReaction(emoji)}
                  style={{
                    fontSize: '2rem',
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                    padding: '0.75rem',
                    cursor: 'pointer',
                  }}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        )}
        {state?.state === 'lobby' && (
          <p style={{ color: 'var(--text-muted)' }}>
            Ожидаем начала игры... ({state.players?.length || 0} игроков)
          </p>
        )}
      </div>
    );
  }

  if (submitted && !turn) {
    const phoneMode = state?.settings?.phoneMode;
    const nextPlayer = state?.nextPlayer;

    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '2rem',
          textAlign: 'center',
          background: 'var(--bg-dark)',
        }}
      >
        <p style={{ fontSize: '3rem', marginBottom: '1rem' }}>✅</p>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.5rem' }}>
          Спасибо!
        </h2>

        {phoneMode === 'pass' && nextPlayer ? (
          <>
            <FiSmartphone size={48} style={{ margin: '1rem 0', color: 'var(--accent-light)' }} />
            <p style={{ fontSize: '1.125rem', color: 'var(--text-muted)' }}>
              Передайте телефон
            </p>
            <div style={{ margin: '1.5rem 0' }}>
              <PlayerAvatar player={nextPlayer} size={80} />
            </div>
          </>
        ) : state?.state === 'completed' || state?.state === 'revealing' ? (
          <p style={{ color: 'var(--text-muted)' }}>
            Игра завершена! Смотрите результат на большом экране
          </p>
        ) : (
          <p style={{ color: 'var(--text-muted)' }}>
            Ожидайте своей очереди...
          </p>
        )}
      </div>
    );
  }

  if (turn?.type === 'draw') {
    return (
      <div style={{ minHeight: '100vh', paddingTop: '1rem', background: 'var(--bg-dark)' }}>
        <DrawingCanvas
          word={turn.word}
          duration={turn.duration}
          timerEndAt={state?.timerEndAt}
          onSubmit={handleSubmit}
        />
      </div>
    );
  }

  if (turn?.type === 'guess') {
    return (
      <div style={{ minHeight: '100vh', paddingTop: '1rem', background: 'var(--bg-dark)' }}>
        <GuessView
          image={turn.image}
          duration={turn.duration}
          timerEndAt={state?.timerEndAt}
          onSubmit={handleSubmit}
        />
      </div>
    );
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '2rem',
        textAlign: 'center',
        background: 'var(--bg-dark)',
      }}
    >
      {player && <PlayerAvatar player={player} size={72} />}

      <div style={{ margin: '2rem 0' }}>
        <FiClock size={32} style={{ color: 'var(--accent-light)', marginBottom: '1rem' }} />
        <h2 style={{ fontSize: '1.25rem', fontWeight: 600 }}>
          {state?.state === 'playing' ? 'Ожидайте своей очереди...' : 'Ожидаем начала игры...'}
        </h2>
        <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>
          {state?.players?.length || 0} игроков подключено
        </p>
      </div>

      {state?.state === 'playing' && state?.currentPlayer && (
        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
          Сейчас ход: {state.currentPlayer.name}
          {state.stepType === 'draw' ? ' рисует' : ' угадывает'}
        </p>
      )}
    </div>
  );
}
