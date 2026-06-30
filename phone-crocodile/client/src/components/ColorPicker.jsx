import { BRUSH_COLORS } from '../constants';

export default function ColorPicker({ selected, onChange }) {
  return (
    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
      {BRUSH_COLORS.map((c) => (
        <button
          key={c.id}
          onClick={() => onChange(c.value)}
          title={c.label}
          style={{
            width: 32,
            height: 32,
            borderRadius: '50%',
            background: c.value,
            border: selected === c.value ? '3px solid var(--accent-light)' : '2px solid var(--border)',
            cursor: 'pointer',
            transition: 'transform 0.15s',
            transform: selected === c.value ? 'scale(1.15)' : 'scale(1)',
          }}
        />
      ))}
    </div>
  );
}
