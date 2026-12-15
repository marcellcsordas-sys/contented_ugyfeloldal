'use client';

import { useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/browser';
import { addBriefAsset, deleteBriefAsset } from '@/app/portal/actions';

export type BriefAsset = {
  id: string;
  kind: 'link' | 'image' | 'video';
  url: string | null;      // link, vagy aláírt URL a képhez/videóhoz
  name: string | null;
  note: string | null;
  size_bytes: number | null;
  created_by_name: string | null;
};

export const ASSET_LIMITS = { image: 15 * 1024 * 1024, video: 50 * 1024 * 1024, perMonth: 10 };
const IMG_EXT = ['jpg', 'jpeg', 'png', 'webp', 'heic', 'heif', 'gif'];
const VID_EXT = ['mp4', 'mov', 'm4v', 'webm'];

type Tab = 'link' | 'image' | 'video';
const NOTE_MAX = 2000;

function mb(n: number) {
  return `${(n / 1024 / 1024).toFixed(n < 10 * 1024 * 1024 ? 1 : 0).replace('.', ',')} MB`;
}

// Havi tervező: link, kép vagy videó hozzáadása a hónaphoz. Mobilról is működik (kamera / galéria).
export default function BriefAssets({ clientId, month, assets }: { clientId: string; month: string; assets: BriefAsset[] }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('link');
  const [url, setUrl] = useState('');
  const [note, setNote] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [busy, startTransition] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  const full = assets.length >= ASSET_LIMITS.perMonth;

  function pick(list: FileList | null) {
    setError(null); setDone(null);
    const f = list?.[0];
    if (!f) return;
    const ext = (f.name.split('.').pop() || '').toLowerCase();
    const isVideo = tab === 'video';
    const okType = isVideo ? f.type.startsWith('video/') || VID_EXT.includes(ext) : f.type.startsWith('image/') || IMG_EXT.includes(ext);
    if (!okType) { setError(isVideo ? 'Ez nem videófájl. MP4, MOV vagy WEBM lehet.' : 'Ez nem képfájl. JPG, PNG, HEIC vagy WEBP lehet.'); return; }
    const max = isVideo ? ASSET_LIMITS.video : ASSET_LIMITS.image;
    if (f.size > max) {
      setError(`Ez a fájl ${mb(f.size)}. Legfeljebb ${mb(max)} lehet. ${isVideo ? 'Nagyobb videót linkként küldj (pl. Google Drive vagy WeTransfer).' : ''}`.trim());
      if (fileRef.current) fileRef.current.value = '';
      return;
    }
    setFile(f);
  }

  function reset() {
    setUrl(''); setNote(''); setFile(null);
    if (fileRef.current) fileRef.current.value = '';
  }

  function submit() {
    setError(null); setDone(null);
    startTransition(async () => {
      try {
        if (tab === 'link') {
          let u = url.trim();
          if (!u) { setError('Add meg a linket.'); return; }
          if (!/^https?:\/\//i.test(u)) u = `https://${u}`;
          try { new URL(u); } catch { setError('Ez nem tűnik érvényes linknek.'); return; }
          const r = await addBriefAsset(clientId, month, { kind: 'link', url: u, note: note.trim() || null });
          if (!r.ok) { setError(r.error); return; }
        } else {
          if (!file) { setError(tab === 'video' ? 'Válassz egy videót.' : 'Válassz egy képet.'); return; }
          const ext = ((file.name.split('.').pop() || '').toLowerCase().replace(/[^a-z0-9]/g, '')) || (tab === 'video' ? 'mp4' : 'jpg');
          const path = `${clientId}/brief/${month}/${crypto.randomUUID()}.${ext}`;
          const supabase = createClient();
          const { error: upErr } = await supabase.storage.from('media').upload(path, file, { contentType: file.type || undefined });
          if (upErr) { setError(`A feltöltés nem sikerült: ${upErr.message}`); return; }
          const r = await addBriefAsset(clientId, month, { kind: tab, path, name: file.name, size: file.size, note: note.trim() || null });
          if (!r.ok) { await supabase.storage.from('media').remove([path]); setError(r.error); return; }
        }
        reset();
        setDone(tab === 'link' ? 'A linket elmentettük.' : tab === 'video' ? 'A videót feltöltötted.' : 'A képet feltöltötted.');
        router.refresh();
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Hiba történt.');
      }
    });
  }

  function remove(id: string) {
    setError(null); setDone(null);
    startTransition(async () => {
      const r = await deleteBriefAsset(id);
      if (!r.ok) setError(r.error); else router.refresh();
    });
  }

  return (
    <div className="stack assets" style={{ gap: 14 }}>
      <div className="stack" style={{ gap: 6 }}>
        <span className="eyebrow">Anyagok a hónaphoz</span>
        <p className="secondary" style={{ margin: 0, fontSize: 16, lineHeight: '26px' }}>
          Van egy jó fotód, videód vagy egy link, amiből posztot csinálnál? Küldd el itt, akár telefonról is.
        </p>
      </div>

      <div className="card stack" style={{ gap: 14 }}>
        <div className="seg" role="tablist" aria-label="Anyag típusa">
          {(['link', 'image', 'video'] as Tab[]).map((t) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t}
              className={`seg-btn ${tab === t ? 'active' : ''}`}
              onClick={() => { setTab(t); setFile(null); setError(null); setDone(null); if (fileRef.current) fileRef.current.value = ''; }}>
              {t === 'link' ? 'Link' : t === 'image' ? 'Kép' : 'Videó'}
            </button>
          ))}
        </div>

        {full ? (
          <span className="small muted">Erre a hónapra elérted a {ASSET_LIMITS.perMonth} anyagos keretet. Ha újat küldenél, törölj egyet a listából.</span>
        ) : (
          <>
            {tab === 'link' ? (
              <div className="field">
                <label htmlFor="as-url">Link</label>
                <input id="as-url" className="input" type="url" inputMode="url" autoCapitalize="none" autoCorrect="off"
                  placeholder="https://drive.google.com/..." value={url} onChange={(e) => setUrl(e.target.value)} />
                <span className="tiny muted">Drive mappa, weboldal, Instagram poszt, YouTube videó, bármi.</span>
              </div>
            ) : (
              <div className="field">
                <label className="drop" htmlFor="as-file">
                  <input id="as-file" ref={fileRef} type="file" className="sr-only"
                    accept={tab === 'video' ? 'video/*' : 'image/*'} onChange={(e) => pick(e.target.files)} />
                  {file ? (
                    <span className="stack" style={{ gap: 2 }}>
                      <span className="drop-title">{file.name}</span>
                      <span className="tiny muted">{mb(file.size)} · koppints ide a cseréhez</span>
                    </span>
                  ) : (
                    <span className="stack" style={{ gap: 2 }}>
                      <span className="drop-title">{tab === 'video' ? 'Videó kiválasztása' : 'Kép kiválasztása'}</span>
                      <span className="tiny muted">
                        {tab === 'video' ? `MP4, MOV vagy WEBM, legfeljebb ${mb(ASSET_LIMITS.video)}` : `JPG, PNG, HEIC vagy WEBP, legfeljebb ${mb(ASSET_LIMITS.image)}`}
                      </span>
                    </span>
                  )}
                </label>
              </div>
            )}
            <div className="field">
              <label htmlFor="as-note">Mit szeretnél ezzel? (nem kötelező)</label>
              <textarea id="as-note" className="textarea" maxLength={NOTE_MAX} rows={4} style={{ minHeight: 110 }}
                placeholder="Pl. ez az új termékünk, a 2. héten jó lenne kiposztolni, és emeljétek ki, hogy kézzel készül."
                value={note} onChange={(e) => setNote(e.target.value)} />
              {note.length > NOTE_MAX * 0.8 && <span className="tiny muted">{note.length} / {NOTE_MAX} karakter</span>}
            </div>
            <div className="row" style={{ gap: 12, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-blue" onClick={submit} disabled={busy}>
                {busy ? (tab === 'link' ? 'Mentés…' : 'Feltöltés…') : tab === 'link' ? 'Link hozzáadása' : 'Feltöltés'}
              </button>
              <span className="tiny muted">{assets.length} / {ASSET_LIMITS.perMonth} anyag ebben a hónapban</span>
            </div>
            {busy && tab === 'video' && <span className="tiny muted">Nagyobb videónál ez eltarthat egy-két percig. Ne zárd be az oldalt.</span>}
          </>
        )}
        {error && <span className="small" style={{ color: '#ff8a8a' }}>{error}</span>}
        {done && <span className="small" style={{ color: '#7ee2a8' }}>{done}</span>}
      </div>

      {assets.length > 0 && (
        <ul className="asset-list">
          {assets.map((a) => (
            <li key={a.id} className="asset-item">
              <span className="asset-thumb">
                {a.kind === 'image' && a.url ? <img src={a.url} alt="" loading="lazy" /> :
                  a.kind === 'video' ? <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg> :
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></svg>}
              </span>
              <span className="asset-body">
                {a.url ? (
                  <a className="asset-name" href={a.url} target="_blank" rel="noreferrer">
                    {a.kind === 'link' ? a.url.replace(/^https?:\/\//, '') : a.name ?? (a.kind === 'video' ? 'Videó' : 'Kép')}
                  </a>
                ) : <span className="asset-name">{a.name}</span>}
                <span className="tiny muted">
                  {a.kind === 'link' ? 'Link' : a.kind === 'video' ? 'Videó' : 'Kép'}
                  {a.size_bytes ? ` · ${mb(a.size_bytes)}` : ''}
                  {a.created_by_name ? ` · ${a.created_by_name}` : ''}
                </span>
                {a.note && <span className="small muted asset-note">{a.note}</span>}
              </span>
              <button type="button" className="asset-del" onClick={() => remove(a.id)} disabled={busy} aria-label="Törlés">×</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
