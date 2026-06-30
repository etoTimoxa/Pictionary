import { useEffect, useState } from 'react';
import QRCodeLib from 'qrcode';

export default function QRCode({ value, size = 280, playPath }) {
  const [dataUrl, setDataUrl] = useState('');

  useEffect(() => {
    if (!value) return;
    const url = playPath
      ? `${window.location.origin}${playPath}`
      : `${window.location.origin}/room/${value}/play`;
    QRCodeLib.toDataURL(url, {
      width: size,
      margin: 2,
      color: { dark: '#1a1a2e', light: '#ffffff' },
    }).then(setDataUrl);
  }, [value, size, playPath]);

  if (!dataUrl) {
    return (
      <div
        style={{
          width: size,
          height: size,
          background: '#fff',
          borderRadius: 16,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <span style={{ color: '#666' }}>Загрузка QR...</span>
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      alt="QR-код комнаты"
      style={{
        width: size,
        height: size,
        borderRadius: 16,
        boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
      }}
    />
  );
}
