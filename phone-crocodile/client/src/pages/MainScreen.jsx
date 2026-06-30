import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { FiChevronLeft, FiChevronRight, FiDownload, FiArchive } from 'react-icons/fi';
import html2canvas from 'html2canvas';
import { useRoomSocket } from '../hooks/useSocket';
import Lobby from '../components/Lobby';
import ChainReveal from '../components/ChainReveal';
import RoomClosed from '../components/RoomClosed';
import { playRevealStep, playFinalTaDa, resumeAudio } from '../utils/audio';
import { saveToArchive, getArchive } from '../utils/archive';

function Confetti() {
  const particles = Array.from({ length: 50 }, (_, i) => ({
    id: i,
    color: ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#a855f7'][i % 6],
    tx: `${(Math.random() - 0.5) * 600}px`,
    ty: `${(Math.random() - 0.5) * 600}px`,
    delay: Math.random() * 0.3,
  }));

  return (
    <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 200 }}>
      {particles.map((p) => (
        <div
          key={p.id}
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: 10,
            height: 10,
            borderRadius: '50%',
            background: p.color,
            '--tx': p.tx,
            '--ty': p.ty,
            animation: `confetti-fall 1.5s ease-out ${p.delay}s forwards`,
          }}
        />
      ))}
    </div>
  );
}

function FloatingReactions({ reactions }) {
  return (
    <div style={{ position: 'fixed', bottom: 20, right: 20, zIndex: 150, display: 'flex', flexDirection: 'column', gap: 4 }}>
      <AnimatePresence>
        {reactions.slice(-5).map((r) => (
          <motion.div
            key={r.id}
            initial={{ opacity: 1, y: 0, scale: 1 }}
            animate={{ opacity: 0, y: -80, scale: 1.5 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 2 }}
            style={{ fontSize: '2rem' }}
          >
            {r.emoji}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export default function MainScreen() {
  const { roomId } = useParams();
  const { connected, state, roomError, emit, on } = useRoomSocket(roomId, { asDisplay: true });
  const [mode, setMode] = useState('lobby');
  const [revealState, setRevealState] = useState(null);
  const [autoMode, setAutoMode] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [reactions, setReactions] = useState([]);
  const [showArchive, setShowArchive] = useState(false);
  const [archive, setArchive] = useState([]);
  const revealRef = useRef(null);
  const autoTimerRef = useRef(null);

  useEffect(() => {
    if (!connected) return;

    const handlers = [
      ['chain:complete', (data) => {
        saveToArchive({
          roomId,
          initialWord: data.initialWord,
          finalGuess: data.finalGuess,
          chain: data.chain,
        });
      }],
      ['chain:reveal', (rs) => {
        setRevealState(rs);
        setMode('show');
        resumeAudio();
        playRevealStep();
      }],
      ['chain:step', (rs) => {
        setRevealState(rs);
        playRevealStep();
        if (rs.revealIndex >= rs.totalSteps) {
          setShowConfetti(true);
          playFinalTaDa();
          setTimeout(() => setShowConfetti(false), 2000);
        }
      }],
      ['reaction:new', (r) => {
        setReactions((prev) => [...prev, r]);
      }],
    ];

    const cleanups = handlers.map(([event, handler]) => on(event, handler));
    return () => cleanups.forEach((fn) => fn());
  }, [connected, on, roomId]);

  useEffect(() => {
    if (state?.state === 'revealing' && state.revealState) {
      setRevealState(state.revealState);
      setMode('show');
    }
    if (state?.state === 'lobby' || state?.state === 'playing') {
      setMode('lobby');
    }
  }, [state?.state, state?.revealState]);

  useEffect(() => {
    if (!autoMode || mode !== 'show' || !revealState) return;

    autoTimerRef.current = setInterval(() => {
      const nextIndex = revealState.revealIndex + 1;
      if (nextIndex <= revealState.totalSteps) {
        emit('chain:next');
      } else {
        setAutoMode(false);
      }
    }, 2500);

    return () => clearInterval(autoTimerRef.current);
  }, [autoMode, mode, revealState, emit]);

  useEffect(() => {
    const handleKey = (e) => {
      if (mode !== 'show') return;
      if (e.code === 'Space') {
        e.preventDefault();
        emit('chain:next');
      }
      if (e.code === 'ArrowRight') emit('chain:next');
      if (e.code === 'ArrowLeft') emit('chain:prev');
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [mode, emit]);

  const handleDownload = useCallback(async () => {
    if (!revealRef.current) return;
    const canvas = await html2canvas(revealRef.current, { backgroundColor: '#0f0f1a' });
    const link = document.createElement('a');
    link.download = `крокодил-${roomId}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  }, [roomId]);

  if (roomError) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-dark)' }}>
        <RoomClosed reason={roomError} roomId={roomId} className="room-closed--dark" />
      </div>
    );
  }

  if (!state) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
        <p style={{ fontSize: '1.25rem', color: 'var(--text-muted)' }}>
          {connected ? 'Подключение к комнате...' : 'Подключение...'}
        </p>
      </div>
    );
  }

  const isFinalSlide = revealState && revealState.revealIndex >= revealState.totalSteps;

  if (mode === 'show' && revealState) {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-dark)', display: 'flex', flexDirection: 'column' }}>
        <div
          ref={revealRef}
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '2rem',
          }}
        >
          {!isFinalSlide && revealState.revealIndex >= 0 && (
            <motion.h2
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              style={{
                fontSize: '1.5rem',
                fontWeight: 700,
                textAlign: 'center',
                marginBottom: '2rem',
                color: 'var(--text-muted)',
              }}
            >
              Как «{revealState.initialWord}» превратилось в «{revealState.finalGuess}»
            </motion.h2>
          )}

          {isFinalSlide ? (
            <ChainReveal
              steps={revealState.steps}
              revealIndex={revealState.revealIndex}
              initialWord={revealState.initialWord}
              finalGuess={revealState.finalGuess}
              isFinalSlide
            />
          ) : revealState.revealIndex >= 0 ? (
            <ChainReveal
              steps={revealState.steps}
              revealIndex={revealState.revealIndex}
              initialWord={revealState.initialWord}
              finalGuess={revealState.finalGuess}
              isFinalSlide={false}
            />
          ) : (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ textAlign: 'center' }}>
              <p style={{ fontSize: '2rem', marginBottom: '1rem' }}>🎬</p>
              <p style={{ fontSize: '1.5rem', fontWeight: 700 }}>Готовы к раскрытию?</p>
              <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                Нажмите «Вперёд» или пробел для начала
              </p>
            </motion.div>
          )}
        </div>

        {showConfetti && <Confetti />}
        <FloatingReactions reactions={reactions} />

        <div
          style={{
            padding: '1rem 2rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '1rem',
            flexWrap: 'wrap',
            borderTop: '1px solid var(--border)',
          }}
        >
          <button className="btn btn-secondary" onClick={() => emit('chain:prev')}>
            <FiChevronLeft size={18} /> Назад
          </button>
          <button className="btn btn-primary" onClick={() => emit('chain:next')}>
            Вперёд <FiChevronRight size={18} />
          </button>
          <button
            className={`btn ${autoMode ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setAutoMode(!autoMode)}
          >
            {autoMode ? '⏸ Авто' : '▶ Авто'}
          </button>
          <button className="btn btn-secondary" onClick={handleDownload}>
            <FiDownload size={18} /> Скачать
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-dark)' }}>
      <Lobby roomId={roomId} state={state} />

      <div style={{ textAlign: 'center', padding: '1rem' }}>
        <button
          className="btn btn-secondary"
          onClick={() => { setArchive(getArchive()); setShowArchive(true); }}
          style={{ fontSize: '0.875rem' }}
        >
          <FiArchive size={16} /> Архив игр
        </button>
      </div>

      {showArchive && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.8)',
            zIndex: 100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
          onClick={() => setShowArchive(false)}
        >
          <div className="card" style={{ maxWidth: 600, width: '100%', maxHeight: '80vh', overflow: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginBottom: '1rem', fontWeight: 700 }}>Архив игр</h3>
            {archive.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>Пока нет сохранённых игр</p>
            ) : (
              archive.map((entry, i) => (
                <div key={i} style={{ padding: '0.75rem', borderBottom: '1px solid var(--border)' }}>
                  <p style={{ fontWeight: 600 }}>
                    «{entry.initialWord}» → «{entry.finalGuess}»
                  </p>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {new Date(entry.savedAt).toLocaleString('ru-RU')}
                  </p>
                </div>
              ))
            )}
            <button className="btn btn-secondary" onClick={() => setShowArchive(false)} style={{ marginTop: '1rem', width: '100%' }}>
              Закрыть
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
