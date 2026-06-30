import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiPlus, FiLogIn } from 'react-icons/fi';
import { createRoom } from '../hooks/useSocket';
import { DEFAULT_SETTINGS } from '../constants';
import './HomePage.css';

export default function HomePage() {
  const navigate = useNavigate();
  const [customWord, setCustomWord] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const settings = {
        ...DEFAULT_SETTINGS,
        customWord: customWord.trim(),
      };
      const res = await createRoom(settings);
      if (res.success) {
        navigate(`/room/${res.roomId}/host/${res.hostToken}`);
      } else {
        setError('Не удалось создать комнату');
      }
    } catch {
      setError('Ошибка сети');
    }
    setLoading(false);
  };

  const handleJoin = (e) => {
    e.preventDefault();
    const code = roomCode.trim().toLowerCase();
    if (code.length >= 4) {
      navigate(`/room/${code}/play`);
    }
  };

  return (
    <div className="home-page">
      <div className="home-container">
        <h1 className="home-title">🐊 Телефонный крокодил</h1>
        <p className="home-subtitle">Создайте комнату для мероприятия или присоединитесь по коду</p>

        <motion.form
          className="home-card"
          onSubmit={handleCreate}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h2 className="home-card-title">
            <FiPlus size={20} />
            Создать комнату
          </h2>
          <label htmlFor="home-word">Начальное слово (необязательно)</label>
          <input
            id="home-word"
            type="text"
            value={customWord}
            onChange={(e) => setCustomWord(e.target.value)}
            placeholder="Оставьте пустым — выберете в панели"
            maxLength={40}
          />
          <motion.button
            type="submit"
            className="home-btn home-btn--primary"
            disabled={loading}
            whileTap={{ scale: 0.97 }}
          >
            {loading ? 'Создание…' : 'Создать комнату'}
          </motion.button>
        </motion.form>

        <motion.form
          className="home-card home-card--secondary"
          onSubmit={handleJoin}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <h2 className="home-card-title">
            <FiLogIn size={20} />
            Присоединиться
          </h2>
          <label htmlFor="home-code">Код комнаты</label>
          <input
            id="home-code"
            type="text"
            value={roomCode}
            onChange={(e) => setRoomCode(e.target.value.toLowerCase())}
            placeholder="abc123"
            maxLength={6}
          />
          <button type="submit" className="home-btn home-btn--secondary">
            Войти в игру
          </button>
        </motion.form>

        {error && <p className="home-error">{error}</p>}
      </div>
    </div>
  );
}
