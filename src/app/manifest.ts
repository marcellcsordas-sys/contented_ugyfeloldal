import type { MetadataRoute } from 'next';

// Kezdőképernyőre tett portál (Android / PWA) neve és ikonja
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Contented Portál',
    short_name: 'Contented',
    start_url: '/',
    display: 'standalone',
    background_color: '#000000',
    theme_color: '#000000',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
