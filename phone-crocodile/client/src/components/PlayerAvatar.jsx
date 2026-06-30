export default function PlayerAvatar({ player, size = 48 }) {
  if (!player) return null;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 4,
      }}
    >
      <div
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          background: player.colorHex || '#7c3aed',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: size * 0.5,
          boxShadow: `0 0 0 3px ${player.colorHex || '#7c3aed'}33`,
        }}
      >
        {player.color || '🟣'}
      </div>
      <span
        style={{
          fontSize: size < 40 ? 11 : 13,
          fontWeight: 600,
          color: 'var(--text-muted)',
          textAlign: 'center',
          maxWidth: size + 20,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {player.name}
      </span>
    </div>
  );
}
