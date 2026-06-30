import { motion } from 'framer-motion';
import FinalCard from './FinalCard';

export default function ChainReveal({
  steps,
  revealIndex,
  initialWord,
  finalGuess,
  isFinalSlide,
}) {
  if (isFinalSlide) {
    return (
      <FinalCard
        initialWord={initialWord}
        finalGuess={finalGuess}
        steps={steps}
      />
    );
  }

  const step = steps[revealIndex];
  if (!step) return null;

  const isWord = step.type === 'word';
  const isDraw = step.type === 'draw';
  const isGuess = step.type === 'guess';

  const label = isWord
    ? 'ИСХОДНОЕ СЛОВО'
    : isDraw
      ? `РИСУНОК (${step.playerName})`
      : `ДОГАДКА (${step.playerName})`;

  return (
    <motion.div
      key={revealIndex}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '1.5rem',
        padding: '2rem',
      }}
    >
      <motion.p
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        style={{
          fontSize: '0.875rem',
          fontWeight: 700,
          letterSpacing: '0.2em',
          color: 'var(--accent-light)',
          textTransform: 'uppercase',
        }}
      >
        {label}
      </motion.p>

      {isWord && (
        <motion.div
          initial={{ y: -100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 20 }}
          className="card"
          style={{
            fontSize: '3rem',
            fontWeight: 800,
            padding: '2rem 3rem',
            textAlign: 'center',
          }}
        >
          {step.data}
        </motion.div>
      )}

      {isDraw && (
        <motion.div
          initial={{ clipPath: 'circle(0% at 50% 50%)', opacity: 0 }}
          animate={{ clipPath: 'circle(100% at 50% 50%)', opacity: 1 }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          style={{
            background: '#fff',
            borderRadius: 16,
            padding: 8,
            maxWidth: 400,
            boxShadow: '0 8px 40px rgba(0,0,0,0.5)',
          }}
        >
          <img
            src={step.data}
            alt="Рисунок"
            style={{ width: '100%', borderRadius: 12, display: 'block' }}
          />
        </motion.div>
      )}

      {isGuess && (
        <TypewriterText text={step.data} />
      )}

      {revealIndex < steps.length - 1 && (
        <motion.div
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          style={{ marginTop: '1rem' }}
        >
          <svg width="40" height="60" viewBox="0 0 40 60">
            <motion.line
              x1="20" y1="0" x2="20" y2="45"
              stroke="var(--accent-light)"
              strokeWidth="3"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.6 }}
            />
            <motion.polygon
              points="10,40 20,55 30,40"
              fill="var(--accent-light)"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
            />
          </svg>
        </motion.div>
      )}
    </motion.div>
  );
}

function TypewriterText({ text }) {
  return (
    <motion.div
      initial={{ x: 100, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 150, damping: 20 }}
      className="card"
      style={{
        fontSize: '2rem',
        fontWeight: 700,
        padding: '1.5rem 2.5rem',
        textAlign: 'center',
        maxWidth: 500,
      }}
    >
      <motion.span
        initial={{ width: 0 }}
        animate={{ width: 'auto' }}
      >
        {text.split('').map((char, i) => (
          <motion.span
            key={i}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: i * 0.05 }}
          >
            {char}
          </motion.span>
        ))}
      </motion.span>
    </motion.div>
  );
}
