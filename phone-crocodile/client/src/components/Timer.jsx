import { useEffect, useState } from 'react';
import { playTimerWarning } from '../utils/audio';

export default function Timer({ endAt, onExpire }) {
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    if (!endAt) return;

    const tick = () => {
      const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setRemaining(left);

      if (left <= 5 && left > 0) {
        playTimerWarning();
      }

      if (left <= 0) {
        onExpire?.();
      }
    };

    tick();
    const interval = setInterval(tick, 200);
    return () => clearInterval(interval);
  }, [endAt, onExpire]);

  const isUrgent = remaining <= 5 && remaining > 0;
  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;

  return (
    <div
      className={isUrgent ? 'pulse-danger' : ''}
      style={{
        fontSize: '2.5rem',
        fontWeight: 800,
        textAlign: 'center',
        fontVariantNumeric: 'tabular-nums',
        color: isUrgent ? 'var(--danger)' : 'var(--text)',
        transition: 'color 0.3s',
      }}
    >
      {minutes > 0 ? `${minutes}:${String(seconds).padStart(2, '0')}` : seconds}
    </div>
  );
}
