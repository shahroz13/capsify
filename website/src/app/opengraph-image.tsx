import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'Capsify — Offline AI Auto-Captions for Windows';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '72px',
          background: 'linear-gradient(135deg, #09090b 0%, #18181b 60%, #1e1b4b 100%)',
          color: '#ffffff',
          fontFamily: 'sans-serif',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '20px',
            marginBottom: '36px',
          }}
        >
          <div
            style={{
              width: '72px',
              height: '72px',
              borderRadius: '18px',
              background: 'linear-gradient(135deg, #8b5cf6 0%, #3b82f6 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '42px',
              fontWeight: 800,
            }}
          >
            C
          </div>
          <div style={{ fontSize: '36px', fontWeight: 700, letterSpacing: '-0.02em' }}>
            Capsify
          </div>
        </div>

        <div
          style={{
            fontSize: '58px',
            fontWeight: 800,
            lineHeight: 1.12,
            letterSpacing: '-0.03em',
            maxWidth: '960px',
            marginBottom: '24px',
          }}
        >
          Add animated captions to your Shorts in minutes.
        </div>

        <div style={{ fontSize: '28px', color: '#a1a1aa' }}>
          100% Offline AI on Windows • One-Time Payment • No Subscription
        </div>
      </div>
    ),
    { ...size }
  );
}
