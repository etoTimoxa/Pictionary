import { BRUSH_SIZES } from '../constants';

export default function BrushSize({ selected, onChange }) {
  return (
    <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
      {BRUSH_SIZES.map((s) => (
        <button
          key={s.id}
          onClick={() => onChange(s.value)}
          title={s.label}
          style={{
            width: 40,
            height: 40,
            borderRadius: '50%',
            background: selected === s.value ? 'var(--accent)' : 'var(--bg-card)',
            border: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <div
            style={{
              width: s.value * 2,
              height: s.value * 2,
              borderRadius: '50%',
              background: selected === s.value ? '#fff' : 'var(--text)',
            }}
          />
        </button>
      ))}
    </div>
  );
}
