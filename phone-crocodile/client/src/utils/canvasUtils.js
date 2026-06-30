export function smoothLine(ctx, from, to, color, size) {
  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = size;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const midX = (from.x + to.x) / 2;
  const midY = (from.y + to.y) / 2;

  ctx.moveTo(from.x, from.y);
  ctx.quadraticCurveTo(from.x, from.y, midX, midY);
  ctx.stroke();
}

export function redrawStrokes(ctx, strokes) {
  for (const stroke of strokes) {
    const pts = stroke.points;
    if (pts.length < 2) {
      if (pts.length === 1) {
        ctx.beginPath();
        ctx.fillStyle = stroke.color;
        ctx.arc(pts[0].x, pts[0].y, stroke.size / 2, 0, Math.PI * 2);
        ctx.fill();
      }
      continue;
    }

    ctx.beginPath();
    ctx.strokeStyle = stroke.color;
    ctx.lineWidth = stroke.size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.moveTo(pts[0].x, pts[0].y);

    for (let i = 1; i < pts.length - 1; i++) {
      const midX = (pts[i].x + pts[i + 1].x) / 2;
      const midY = (pts[i].y + pts[i + 1].y) / 2;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
    }

    const last = pts[pts.length - 1];
    const prev = pts[pts.length - 2];
    ctx.quadraticCurveTo(prev.x, prev.y, last.x, last.y);
    ctx.stroke();
  }
}

export function exportCanvas(canvas) {
  if (!canvas) return '';
  return canvas.toDataURL('image/png');
}

export function resizeCanvasToDisplay(canvas) {
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const size = Math.min(rect.width, rect.height);
  if (canvas.width !== size) {
    const ctx = canvas.getContext('2d');
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    canvas.width = size;
    canvas.height = size;
    ctx.putImageData(imageData, 0, 0);
  }
}
