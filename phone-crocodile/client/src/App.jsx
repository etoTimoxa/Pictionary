import { Routes, Route, Navigate } from 'react-router-dom';
import HomePage from './pages/HomePage';
import MainScreen from './pages/MainScreen';
import PlayerPage from './pages/PlayerPage';
import HostPage from './pages/HostPage';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/room/:roomId" element={<MainScreen />} />
      <Route path="/room/:roomId/play" element={<PlayerPage />} />
      <Route path="/room/:roomId/host/:hostToken" element={<HostPage />} />
      {/* Legacy routes */}
      <Route path="/play" element={<Navigate to="/" replace />} />
      <Route path="/play/:roomId" element={<Navigate to="/" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
