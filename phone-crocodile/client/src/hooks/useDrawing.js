import { useRef, useCallback, useEffect } from 'react';
import { smoothLine, redrawStrokes } from '../utils/canvasUtils';

export function useDrawing(canvasRef, options = {}) {
  const {
    color = '#000000',
    brushSize = 4,
    isEraser = false,
    backgroundColor = '#ffffff',
  } = options;

  const strokesRef = useRef([]);
  const currentStrokeRef = useRef(null);
  const isDrawingRef = useRef(false);
  const activePointerRef = useRef(null);

  const getCtx = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    return canvas.getContext('2d');
  }, [canvasRef]);

  const getPoint = useCallback(
    (e) => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      return {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY,
      };
    },
    [canvasRef]
  );

  const redraw = useCallback(() => {
    const ctx = getCtx();
    const canvas = canvasRef.current;
    if (!ctx || !canvas) return;

    ctx.fillStyle = backgroundColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    redrawStrokes(ctx, strokesRef.current);
  }, [getCtx, canvasRef, backgroundColor]);

  const startStroke = useCallback(
    (e) => {
      if (activePointerRef.current !== null && activePointerRef.current !== e.pointerId) {
        return;
      }
      e.preventDefault();
      activePointerRef.current = e.pointerId;

      const point = getPoint(e);
      if (!point) return;

      isDrawingRef.current = true;
      currentStrokeRef.current = {
        points: [point],
        color: isEraser ? backgroundColor : color,
        size: isEraser ? 20 : brushSize,
      };
    },
    [getPoint, color, brushSize, isEraser, backgroundColor]
  );

  const continueStroke = useCallback(
    (e) => {
      if (!isDrawingRef.current || activePointerRef.current !== e.pointerId) return;
      e.preventDefault();

      const point = getPoint(e);
      if (!point || !currentStrokeRef.current) return;

      currentStrokeRef.current.points.push(point);

      const ctx = getCtx();
      if (!ctx) return;

      const pts = currentStrokeRef.current.points;
      if (pts.length >= 2) {
        const prev = pts[pts.length - 2];
        const curr = pts[pts.length - 1];
        smoothLine(ctx, prev, curr, currentStrokeRef.current.color, currentStrokeRef.current.size);
      }
    },
    [getPoint, getCtx]
  );

  const endStroke = useCallback(
    (e) => {
      if (activePointerRef.current !== e.pointerId) return;
      e.preventDefault();

      if (currentStrokeRef.current && currentStrokeRef.current.points.length > 0) {
        strokesRef.current.push({ ...currentStrokeRef.current });
      }

      isDrawingRef.current = false;
      currentStrokeRef.current = null;
      activePointerRef.current = null;
    },
    []
  );

  const undo = useCallback(() => {
    if (strokesRef.current.length > 0) {
      strokesRef.current.pop();
      redraw();
    }
  }, [redraw]);

  const clear = useCallback(() => {
    strokesRef.current = [];
    redraw();
  }, [redraw]);

  const toDataURL = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return '';
    return canvas.toDataURL('image/png');
  }, [canvasRef]);

  const initCanvas = useCallback(
    (size = 400) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      canvas.width = size;
      canvas.height = size;
      redraw();
    },
    [canvasRef, redraw]
  );

  useEffect(() => {
    redraw();
  }, [color, brushSize, isEraser]);

  return {
    strokes: strokesRef,
    startStroke,
    continueStroke,
    endStroke,
    undo,
    clear,
    toDataURL,
    initCanvas,
    redraw,
  };
}

export default useDrawing;
