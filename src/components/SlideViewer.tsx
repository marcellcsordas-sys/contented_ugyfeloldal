'use client';

import { useRef, useState } from 'react';

function Arrow({ dir }: { dir: 'left' | 'right' }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {dir === 'left' ? <path d="M15 5l-7 7 7 7" /> : <path d="M9 5l7 7-7 7" />}
    </svg>
  );
}

// Lapozós poszt képei: kis nyilak, pöttyök, mobilon húzással is lapozható.
export default function SlideViewer({ urls, alt }: { urls: string[]; alt: string }) {
  const [i, setI] = useState(0);
  const touchX = useRef<number | null>(null);
  const n = urls.length;
  const go = (d: number) => setI((x) => Math.min(n - 1, Math.max(0, x + d)));

  return (
    <div
      className="slides"
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        if (touchX.current === null) return;
        const dx = e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
      }}
    >
      {urls.map((u, k) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={u}
          src={u}
          alt={`${alt} · ${k + 1}/${n}`}
          loading={Math.abs(k - i) <= 1 ? 'eager' : 'lazy'}
          className={k === i ? 'on' : ''}
          aria-hidden={k !== i}
        />
      ))}
      <span className="slide-count">{i + 1}/{n}</span>
      {i > 0 && (
        <button type="button" className="slide-arrow prev" aria-label="Előző kép" onClick={(e) => { e.stopPropagation(); go(-1); }}>
          <Arrow dir="left" />
        </button>
      )}
      {i < n - 1 && (
        <button type="button" className="slide-arrow next" aria-label="Következő kép" onClick={(e) => { e.stopPropagation(); go(1); }}>
          <Arrow dir="right" />
        </button>
      )}
      <div className="slide-dots" aria-hidden="true">
        {urls.map((u, k) => <span key={u} className={k === i ? 'on' : ''} />)}
      </div>
    </div>
  );
}
