import { FiUsers, FiEye } from 'react-icons/fi';
import QRCode from './QRCode';
import PlayerAvatar from './PlayerAvatar';

export default function Lobby({ roomId, state }) {
  const players = state?.players || [];
  const isPlaying = state?.state === 'playing';
  const isCompleted = state?.state === 'completed' || state?.state === 'revealing';

  return (
    <div className="lobby" style={{ padding: '1.5rem' }}>
      <header style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: '0.5rem' }}>
          🐊 Телефонный крокодил
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '1.125rem' }}>
          Цепочка рисунков — от слова к абсурду
        </p>
      </header>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '2rem',
          alignItems: 'start',
        }}
      >
        <div className="card" style={{ textAlign: 'center' }}>
          <QRCode value={roomId} playPath={`/room/${roomId}/play`} size={260} />
          <div style={{ marginTop: '1.5rem' }}>
            <p style={{ color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Код комнаты</p>
            <p
              style={{
                fontSize: '2.5rem',
                fontWeight: 800,
                letterSpacing: '0.3em',
                color: 'var(--accent-light)',
                textTransform: 'lowercase',
              }}
            >
              {roomId}
            </p>
          </div>
          <p style={{ marginTop: '1rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            Отсканируйте QR или введите код на телефоне
          </p>
        </div>

        <div>
          <div className="card" style={{ marginBottom: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: '1rem' }}>
              <FiUsers size={20} />
              <h3 style={{ fontWeight: 700 }}>
                Игроки ({players.length})
                {state?.spectatorCount > 0 && (
                  <span style={{ color: 'var(--text-muted)', fontWeight: 400, marginLeft: 8 }}>
                    <FiEye size={14} style={{ verticalAlign: 'middle' }} /> {state.spectatorCount} зрителей
                  </span>
                )}
              </h3>
            </div>

            {players.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem 0' }}>
                Ожидаем игроков...
              </p>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'center' }}>
                {players.map((p) => (
                  <PlayerAvatar key={p.id} player={p} size={56} />
                ))}
              </div>
            )}

            {state?.state === 'lobby' && players.length > 0 && players.length < 4 && (
              <p style={{ textAlign: 'center', color: 'var(--warning)', marginTop: '1rem', fontSize: '0.875rem' }}>
                Нужно минимум 4 игрока (ещё {4 - players.length})
              </p>
            )}
          </div>

          {isPlaying && (
            <div className="card" style={{ marginBottom: '1rem', borderColor: 'var(--accent)' }}>
              <p style={{ textAlign: 'center', fontSize: '1.125rem' }}>
                Шаг <strong>{state.currentStep}</strong> из <strong>{state.totalSteps}</strong>
                {state.currentPlayer && (
                  <>
                    : <span style={{ color: 'var(--accent-light)' }}>{state.currentPlayer.name}</span>{' '}
                    {state.stepType === 'draw' ? 'рисует...' : 'угадывает...'}
                  </>
                )}
              </p>
            </div>
          )}

          {isCompleted && (
            <div className="card" style={{ textAlign: 'center', borderColor: 'var(--success)' }}>
              <p style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.5rem' }}>
                🎉 Игра завершена!
              </p>
              <p style={{ color: 'var(--text-muted)' }}>
                Организатор запустит раскрытие с панели управления
              </p>
            </div>
          )}

          {state?.state === 'lobby' && (
            <div className="card" style={{ textAlign: 'center' }}>
              <p style={{ color: 'var(--text-muted)' }}>
                Управление игрой — в панели организатора
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
