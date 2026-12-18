import type { PostWithMedia } from '@/lib/types';
import DriveVideo from './DriveVideo';
import SlideViewer from './SlideViewer';

function ratioOf(format: string) {
  const [a, b] = format.split(':').map(Number);
  return a && b ? `${a} / ${b}` : '4 / 5';
}

export function PlayIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="#fff" aria-hidden="true">
      <path d="M7 4.5v15l13-7.5z" />
    </svg>
  );
}

// Kártyán fix magasság (mobilon kis bélyegkép), részletes nézetben valódi képarány.
export default function PostVisual({ post, large = false, videoRef }: { post: PostWithMedia; large?: boolean; videoRef?: React.Ref<HTMLVideoElement> }) {
  const label = `${post.content_type || (post.is_video ? 'Videó' : 'Kreatív')} ${post.format}`;
  const style: React.CSSProperties | undefined = large ? { aspectRatio: ratioOf(post.format) } : undefined;
  if (large && post.video_src) {
    return (
      <div className="drive-video" style={{ aspectRatio: ratioOf(post.format) }}>
        <video ref={videoRef} src={post.video_src} poster={post.visual_url ?? undefined} controls playsInline preload="none" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain', background: '#111' }} />
      </div>
    );
  }
  if (large && post.video_url) {
    return <DriveVideo url={post.video_url} cover={post.visual_url} ratio={ratioOf(post.format)} />;
  }
  // Videós posztnál lehet, hogy csak borítókép van feltöltve
  const slides = post.slide_urls ?? [];
  const videoFile = post.is_video && /\.(mp4|mov|webm|m4v)$/i.test(post.visual_path ?? '');

  return (
    <div className={`visual ${large ? 'visual-large' : 'visual-card'} ${post.visual_url ? '' : 'placeholder'}`} style={style}>
      {post.visual_url && videoFile && (
        large ? (
          <video ref={videoRef} src={post.visual_url} controls playsInline preload="metadata" />
        ) : (
          <video src={post.visual_url} muted playsInline preload="metadata" />
        )
      )}
      {post.visual_url && !videoFile && large && slides.length > 1 && (
        <SlideViewer urls={slides} alt={post.visual_headline ?? `${post.platform} kreatív`} />
      )}
      {post.visual_url && !videoFile && !(large && slides.length > 1) && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={post.visual_url} alt={post.visual_headline ?? `${post.platform} kreatív`} loading={large ? 'eager' : 'lazy'} />
      )}
      {!large && slides.length > 1 && (
        <span className="slide-badge" title={`Lapozós poszt, ${slides.length} kép`}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" aria-hidden="true"><rect x="7" y="7" width="13" height="13" rx="2.5" /><path d="M4 16V6a2 2 0 0 1 2-2h10" /></svg>
          {slides.length}
        </span>
      )}
      <span className="tag">{label}</span>
      {post.is_video && !(large && videoFile) && (
        <span className="play"><PlayIcon /></span>
      )}
      {!post.visual_url && (
        <>
          <span className="headline">{post.visual_headline || 'A vizuál készül'}</span>
          <span className="tiny muted visual-note">
            {post.visual_headline ? 'Vizuál feltöltés alatt' : 'Még nincs feltöltve'}
          </span>
        </>
      )}
    </div>
  );
}
