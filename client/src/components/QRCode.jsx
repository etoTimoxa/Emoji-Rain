import { useState, useEffect } from 'react';
import QRCodeLib from 'qrcode';

export default function QRCode({ url, size = 80 }) {
  const [dataUrl, setDataUrl] = useState('');

  useEffect(() => {
    QRCodeLib.toDataURL(url, {
      width: size,
      margin: 1,
      color: { dark: '#1a1a2e', light: '#ffffff' },
    })
      .then(setDataUrl)
      .catch(() => {});
  }, [url, size]);

  if (!dataUrl) return null;

  return (
    <img
      src={dataUrl}
      alt="QR-код"
      width={size}
      height={size}
      style={{
        borderRadius: 8,
        boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
      }}
    />
  );
}
