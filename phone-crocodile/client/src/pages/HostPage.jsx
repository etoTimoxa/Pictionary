import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FiExternalLink, FiCopy, FiRefreshCw, FiPlay, FiMonitor, FiTrash2, FiZap,
} from 'react-icons/fi';
import { useRoomSocket, apiRequest } from '../hooks/useSocket';
import RoomClosed from '../components/RoomClosed';
import QRCode from '../components/QRCode';
import PlayerAvatar from '../components/PlayerAvatar';
import { DEFAULT_SETTINGS, CHAIN_LENGTHS, DRAW_TIMES, GUESS_TIMES } from '../constants';
import './HostPage.css';

const CATEGORIES = [
  { id: 'simple', label: 'Простые' },
  { id: 'medium', label: 'Средние' },
  { id: 'hard', label: 'Сложные' },
  { id: 'corporate', label: 'Корпоратив' },
  { id: 'wedding', label: 'Свадьба' },
  { id: 'birthday', label: 'День рождения' },
  { id: 'adult', label: '18+' },
  { id: 'custom', label: 'Свои слова' },
];

export default function HostPage() {
  const { roomId, hostToken } = useParams();
  const navigate = useNavigate();
  const { connected, state, roomError } = useRoomSocket(roomId, { asDisplay: true });
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState('');

  useEffect(() => {
    if (state?.settings) {
      setSettings(state.settings);
    }
  }, [state?.settings]);

  const displayUrl = `${window.location.origin}/room/${roomId}`;
  const playUrl = `${window.location.origin}/room/${roomId}/play`;

  const copy = async (text, label) => {
    await navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(''), 2000);
  };

  const updateSetting = (key, value) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatus('');
    const res = await apiRequest(`/api/rooms/${roomId}/settings`, {
      method: 'POST',
      body: JSON.stringify({ settings, hostToken }),
    });
    setStatus(res.success ? 'Настройки сохранены' : res.error || 'Ошибка сохранения');
    setLoading(false);
  };

  const handleStart = async () => {
    if (!confirm('Начать игру? Убедитесь, что подключились минимум 4 игрока.')) return;
    setLoading(true);
    setStatus('');
    const res = await apiRequest(`/api/rooms/${roomId}/start`, {
      method: 'POST',
      body: JSON.stringify({ hostToken }),
    });
    setStatus(res.success ? 'Игра началась!' : res.error || 'Не удалось начать');
    setLoading(false);
  };

  const handleReveal = async () => {
    setLoading(true);
    const res = await apiRequest(`/api/rooms/${roomId}/reveal`, {
      method: 'POST',
      body: JSON.stringify({ hostToken }),
    });
    setStatus(res.success ? 'Раскрытие запущено на экране проектора' : res.error || 'Ошибка');
    setLoading(false);
  };

  const handleReset = async () => {
    if (!confirm('Сбросить игру и вернуться в лобби?')) return;
    setLoading(true);
    const res = await apiRequest(`/api/rooms/${roomId}/reset?hostToken=${hostToken}`);
    setStatus(res.success ? 'Игра сброшена' : res.error || 'Ошибка сброса');
    setLoading(false);
  };

  const handleDelete = async () => {
    if (!confirm('Удалить комнату навсегда? Все участники будут отключены.')) return;
    setLoading(true);
    const res = await apiRequest(`/api/rooms/${roomId}/delete`, {
      method: 'POST',
      body: JSON.stringify({ hostToken }),
    });
    if (res.success) {
      navigate('/');
    } else {
      setStatus('Не удалось удалить комнату');
      setLoading(false);
    }
  };

  if (roomError) {
    return (
      <div className="host-page">
        <div className="host-container">
          <RoomClosed reason={roomError} roomId={roomId} />
        </div>
      </div>
    );
  }

  const players = state?.players || [];
  const canStart = players.length >= 4 && state?.state === 'lobby';
  const isPlaying = state?.state === 'playing';
  const isCompleted = state?.state === 'completed' || state?.state === 'revealing';

  return (
    <div className="host-page">
      <div className="host-container">
        <header className="host-header">
          <h1>Панель организатора</h1>
          <div className="host-room-badge">
            Комната: <strong>{roomId}</strong>
            <button type="button" onClick={() => copy(roomId, 'code')} title="Копировать код">
              <FiCopy size={14} />
            </button>
          </div>
          {copied === 'code' && <span className="host-copied">Скопировано!</span>}
        </header>

        <section className="host-section">
          <h2><FiMonitor size={18} /> Ссылки</h2>
          <div className="host-links">
            <div className="host-link-row">
              <span>Экран проектора</span>
              <a href={displayUrl} target="_blank" rel="noreferrer">
                Открыть <FiExternalLink size={14} />
              </a>
              <button type="button" onClick={() => copy(displayUrl, 'display')}>Копировать</button>
            </div>
            <div className="host-link-row">
              <span>Страница игроков</span>
              <a href={playUrl} target="_blank" rel="noreferrer">
                Открыть <FiExternalLink size={14} />
              </a>
              <button type="button" onClick={() => copy(playUrl, 'play')}>Копировать</button>
            </div>
          </div>
          {(copied === 'display' || copied === 'play') && (
            <span className="host-copied">Ссылка скопирована!</span>
          )}
        </section>

        <section className="host-section host-qr-section">
          <h2>QR-код для игроков</h2>
          <div className="host-qr">
            <QRCode value={roomId} playPath={`/room/${roomId}/play`} size={160} />
            <p>Игроки сканируют и входят в комнату</p>
          </div>
        </section>

        <section className="host-section">
          <h2>Игроки ({players.length})</h2>
          {players.length === 0 ? (
            <p className="host-hint">Ожидаем подключения игроков...</p>
          ) : (
            <div className="host-players">
              {players.map((p) => (
                <PlayerAvatar key={p.id} player={p} size={48} />
              ))}
            </div>
          )}
          {players.length > 0 && players.length < 4 && (
            <p className="host-hint host-hint--warn">
              Нужно минимум 4 игрока (ещё {4 - players.length})
            </p>
          )}
          {isPlaying && (
            <p className="host-hint">
              Шаг {state.currentStep} из {state.totalSteps}:{' '}
              {state.currentPlayer?.name}{' '}
              {state.stepType === 'draw' ? 'рисует' : 'угадывает'}
            </p>
          )}
        </section>

        <section className="host-section">
          <h2>Настройки игры</h2>
          <form onSubmit={handleSaveSettings} className="host-form">
            <label>Длина цепочки</label>
            <div className="host-btn-group">
              {CHAIN_LENGTHS.map((n) => (
                <button
                  key={n}
                  type="button"
                  className={`host-chip ${settings.chainLength === n ? 'host-chip--active' : ''}`}
                  onClick={() => updateSetting('chainLength', n)}
                  disabled={state?.state !== 'lobby'}
                >
                  {n}
                </button>
              ))}
            </div>

            <label>Время на рисование</label>
            <div className="host-btn-group">
              {DRAW_TIMES.map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`host-chip ${settings.drawTime === t ? 'host-chip--active' : ''}`}
                  onClick={() => updateSetting('drawTime', t)}
                  disabled={state?.state !== 'lobby'}
                >
                  {t}с
                </button>
              ))}
            </div>

            <label>Время на угадывание</label>
            <div className="host-btn-group">
              {GUESS_TIMES.map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`host-chip ${settings.guessTime === t ? 'host-chip--active' : ''}`}
                  onClick={() => updateSetting('guessTime', t)}
                  disabled={state?.state !== 'lobby'}
                >
                  {t}с
                </button>
              ))}
            </div>

            <label htmlFor="host-category">Категория слов</label>
            <select
              id="host-category"
              value={settings.category}
              onChange={(e) => updateSetting('category', e.target.value)}
              disabled={state?.state !== 'lobby'}
            >
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>

            <label htmlFor="host-word">Своё слово</label>
            <input
              id="host-word"
              value={settings.customWord || ''}
              onChange={(e) => updateSetting('customWord', e.target.value)}
              placeholder="Пусто = случайное из категории"
              disabled={state?.state !== 'lobby'}
            />

            {settings.category === 'custom' && (
              <>
                <label htmlFor="host-words">Свои слова (через запятую)</label>
                <textarea
                  id="host-words"
                  rows={2}
                  value={settings.customWords || ''}
                  onChange={(e) => updateSetting('customWords', e.target.value)}
                  disabled={state?.state !== 'lobby'}
                />
              </>
            )}

            <label>Режим телефонов</label>
            <div className="host-btn-group">
              <button
                type="button"
                className={`host-chip ${settings.phoneMode === 'own' ? 'host-chip--active' : ''}`}
                onClick={() => updateSetting('phoneMode', 'own')}
                disabled={state?.state !== 'lobby'}
              >
                Свои телефоны
              </button>
              <button
                type="button"
                className={`host-chip ${settings.phoneMode === 'pass' ? 'host-chip--active' : ''}`}
                onClick={() => updateSetting('phoneMode', 'pass')}
                disabled={state?.state !== 'lobby'}
              >
                Передача
              </button>
            </div>

            {state?.state === 'lobby' && (
              <button type="submit" className="host-btn host-btn--primary" disabled={loading}>
                Сохранить настройки
              </button>
            )}
          </form>

          <div className="host-stats">
            <span>Игроков: {players.length}</span>
            <span>Зрителей: {state?.spectatorCount || 0}</span>
            <span className={connected ? 'host-live' : 'host-offline'}>
              {connected ? '● Подключено' : '○ Нет связи'}
            </span>
          </div>

          <div className="host-actions">
            {state?.state === 'lobby' && (
              <motion.button
                type="button"
                className="host-btn host-btn--start"
                onClick={handleStart}
                disabled={loading || !canStart}
                whileTap={{ scale: 0.97 }}
              >
                <FiPlay size={16} /> Начать игру
              </motion.button>
            )}
            {isCompleted && (
              <button
                type="button"
                className="host-btn host-btn--slam"
                onClick={handleReveal}
                disabled={loading}
              >
                <FiZap size={16} /> Показать результат
              </button>
            )}
            <button
              type="button"
              className="host-btn host-btn--danger"
              onClick={handleReset}
              disabled={loading || state?.state === 'lobby'}
            >
              <FiRefreshCw size={16} /> Сбросить игру
            </button>
            <button
              type="button"
              className="host-btn host-btn--delete"
              onClick={handleDelete}
              disabled={loading}
            >
              <FiTrash2 size={16} /> Удалить комнату
            </button>
          </div>
        </section>

        <p className="host-hint">
          Сохраните ссылку панели организатора — это единственный способ управлять комнатой.
        </p>

        {status && <p className="host-status">{status}</p>}

        <Link to="/" className="host-back">← На главную</Link>
      </div>
    </div>
  );
}
