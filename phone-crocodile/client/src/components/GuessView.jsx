import { useState, useRef, useCallback } from 'react';
import { FiSend } from 'react-icons/fi';
import { playSubmit, resumeAudio } from '../utils/audio';
import Timer from './Timer';

export default function GuessView({ image, duration, onSubmit, timerEndAt }) {
  const [guess, setGuess] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [scale, setScale] = useState(1);
  const imgRef = useRef(null);
  const lastDistRef = useRef(0);

  const handleSubmit = useCallback(() => {
    if (submitted) return;
    setSubmitted(true);
    playSubmit();
    onSubmit(guess.trim() || '???');
  }, [submitted, guess, onSubmit]);

  const handleExpire = useCallback(() => {
    if (!submitted) {
      setSubmitted(true);
      onSubmit(guess.trim() || '???');
    }
  }, [submitted, guess, onSubmit]);

  const handleTouchStart = (e) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      lastDistRef.current = Math.hypot(dx, dy);
    }
  };

  const handleTouchMove = (e) => {
    if (e.touches.length === 2) {
      e.preventDefault();
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      if (lastDistRef.current > 0) {
        const delta = dist / lastDistRef.current;
        setScale((s) => Math.min(3, Math.max(0.5, s * delta)));
      }
      lastDistRef.current = dist;
    }
  };

  const endAt = timerEndAt || Date.now() + duration * 1000;

  return (
    <div style={{ padding: '0 1rem', maxWidth: 500, margin: '0 auto' }}>
      <h2 style={{ textAlign: 'center', marginBottom: '0.5rem', fontSize: '1.25rem' }}>
        Что здесь нарисовано?
      </h2>

      <Timer endAt={endAt} onExpire={handleExpire} />

      <div
        style={{
          margin: '1rem 0',
          overflow: 'hidden',
          borderRadius: 12,
          background: '#fff',
          boxShadow: 'var(--shadow)',
          touchAction: 'none',
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
      >
        <img
          ref={imgRef}
          src={image}
          alt="Рисунок для угадывания"
          style={{
            width: '100%',
            display: 'block',
            transform: `scale(${scale})`,
            transformOrigin: 'center',
            transition: scale === 1 ? 'transform 0.2s' : 'none',
          }}
        />
      </div>

      <p style={{ textAlign: 'center', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
        Щипок для увеличения
      </p>

      <div style={{ marginBottom: '1rem' }}>
        <input
          className="input"
          type="text"
          value={guess}
          onChange={(e) => setGuess(e.target.value.slice(0, 40))}
          placeholder="Ваша догадка..."
          maxLength={40}
          disabled={submitted}
          onFocus={resumeAudio}
          style={{ fontSize: '1.125rem', textAlign: 'center' }}
        />
        <p style={{ textAlign: 'right', fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>
          {guess.length}/40
        </p>
      </div>

      <button
        className="btn btn-primary btn-lg"
        onClick={handleSubmit}
        disabled={submitted}
        style={{ width: '100%', display: 'flex' }}
      >
        <FiSend size={20} /> {submitted ? 'Отправлено!' : 'Отправить догадку'}
      </button>
    </div>
  );
}
