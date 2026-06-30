import { useRef, useEffect, useState, useCallback } from 'react';
import { FiRotateCcw, FiTrash2, FiCheck } from 'react-icons/fi';
import { useDrawing } from '../hooks/useDrawing';
import { playDrawStart, playSubmit, resumeAudio } from '../utils/audio';
import ColorPicker from './ColorPicker';
import BrushSize from './BrushSize';
import Timer from './Timer';

export default function DrawingCanvas({ word, duration, onSubmit, timerEndAt }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const [color, setColor] = useState('#000000');
  const [brushSize, setBrushSize] = useState(4);
  const [isEraser, setIsEraser] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const drawing = useDrawing(canvasRef, { color, brushSize, isEraser });

  const initSize = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const size = Math.min(container.clientWidth, window.innerHeight * 0.45);
    drawing.initCanvas(size);
  }, [drawing]);

  useEffect(() => {
    initSize();
    resumeAudio();
    playDrawStart();
    window.addEventListener('resize', initSize);
    return () => window.removeEventListener('resize', initSize);
  }, [initSize]);

  const handleSubmit = useCallback(() => {
    if (submitted) return;
    setSubmitted(true);
    playSubmit();
    const data = drawing.toDataURL();
    onSubmit(data);
  }, [submitted, drawing, onSubmit]);

  const handleExpire = useCallback(() => {
    if (!submitted) {
      handleSubmit();
    }
  }, [submitted, handleSubmit]);

  const endAt = timerEndAt || Date.now() + duration * 1000;

  return (
    <div className="drawing-view" style={{ padding: '0 1rem' }}>
      <h2 style={{ textAlign: 'center', marginBottom: '0.5rem', fontSize: '1.25rem' }}>
        Нарисуйте: <span style={{ color: 'var(--accent-light)' }}>{word}</span>
      </h2>

      <Timer endAt={endAt} onExpire={handleExpire} />

      <div
        ref={containerRef}
        style={{
          width: '100%',
          maxWidth: 500,
          margin: '1rem auto',
          aspectRatio: '1',
          touchAction: 'none',
        }}
      >
        <canvas
          ref={canvasRef}
          className="no-select"
          style={{
            width: '100%',
            height: '100%',
            background: '#fff',
            borderRadius: 12,
            boxShadow: 'var(--shadow)',
            touchAction: 'none',
          }}
          onPointerDown={drawing.startStroke}
          onPointerMove={drawing.continueStroke}
          onPointerUp={drawing.endStroke}
          onPointerLeave={drawing.endStroke}
          onPointerCancel={drawing.endStroke}
        />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 12 }}>
        <ColorPicker
          selected={isEraser ? null : color}
          onChange={(c) => {
            setColor(c);
            setIsEraser(false);
          }}
        />
        <BrushSize selected={brushSize} onChange={setBrushSize} />

        <div style={{ display: 'flex', gap: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button
            className="btn btn-secondary"
            onClick={() => setIsEraser(!isEraser)}
            style={{
              background: isEraser ? 'var(--accent)' : undefined,
              fontSize: '0.875rem',
              padding: '0.5rem 1rem',
            }}
          >
            Ластик
          </button>
          <button
            className="btn btn-secondary"
            onClick={drawing.undo}
            style={{ fontSize: '0.875rem', padding: '0.5rem 1rem' }}
          >
            <FiRotateCcw size={16} /> Отменить
          </button>
          <button
            className="btn btn-secondary"
            onClick={() => setShowClearConfirm(true)}
            style={{ fontSize: '0.875rem', padding: '0.5rem 1rem' }}
          >
            <FiTrash2 size={16} /> Очистить
          </button>
        </div>
      </div>

      {showClearConfirm && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 100,
            padding: '1rem',
          }}
        >
          <div className="card" style={{ maxWidth: 320, textAlign: 'center' }}>
            <p style={{ marginBottom: '1rem' }}>Очистить весь рисунок?</p>
            <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
              <button className="btn btn-danger" onClick={() => { drawing.clear(); setShowClearConfirm(false); }}>
                Да, очистить
              </button>
              <button className="btn btn-secondary" onClick={() => setShowClearConfirm(false)}>
                Отмена
              </button>
            </div>
          </div>
        </div>
      )}

      <button
        className="btn btn-primary btn-lg"
        onClick={handleSubmit}
        disabled={submitted}
        style={{ width: '100%', maxWidth: 500, margin: '0 auto', display: 'flex' }}
      >
        <FiCheck size={20} /> {submitted ? 'Отправлено!' : 'Готово'}
      </button>
    </div>
  );
}
