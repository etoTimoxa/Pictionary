import { motion } from 'framer-motion';

export default function FinalCard({ initialWord, finalGuess, steps }) {
  const firstDraw = steps.find((s) => s.type === 'draw');
  const lastDraw = [...steps].reverse().find((s) => s.type === 'draw');

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 100, damping: 15 }}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '2rem',
        flexWrap: 'wrap',
        padding: '2rem',
      }}
    >
      <motion.div
        className="card"
        initial={{ x: -100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ delay: 0.2 }}
        style={{ textAlign: 'center', maxWidth: 320, flex: 1 }}
      >
        <p style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.15em', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
          БЫЛО
        </p>
        <p style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '1rem', color: 'var(--success)' }}>
          {initialWord}
        </p>
        {firstDraw && (
          <div style={{ background: '#fff', borderRadius: 12, padding: 4 }}>
            <img src={firstDraw.data} alt="Первый рисунок" style={{ width: '100%', borderRadius: 8 }} />
          </div>
        )}
      </motion.div>

      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.5, type: 'spring' }}
        style={{ fontSize: '3rem', textAlign: 'center' }}
      >
        <div>🔄</div>
        <div style={{ fontSize: '2rem' }}>😂</div>
      </motion.div>

      <motion.div
        className="card"
        initial={{ x: 100, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ delay: 0.2 }}
        style={{ textAlign: 'center', maxWidth: 320, flex: 1 }}
      >
        <p style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.15em', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
          СТАЛО
        </p>
        <p style={{ fontSize: '2rem', fontWeight: 800, marginBottom: '1rem', color: 'var(--danger)' }}>
          {finalGuess}
        </p>
        {lastDraw && (
          <div style={{ background: '#fff', borderRadius: 12, padding: 4 }}>
            <img src={lastDraw.data} alt="Последний рисунок" style={{ width: '100%', borderRadius: 8 }} />
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
