/** @type {import('next').NextConfig} */
const nextConfig = {
  // Study pages fetched ahead of a tap are reused for at most a minute, so a
  // withdrawn study cannot linger in a visitor's browser for longer.
  experimental: { staleTimes: { static: 60 } },
  // The agreement texts are read at request time by the terms route and
  // served only if their hash matches lib/submission/agreements.js.
  outputFileTracingIncludes: {
    '/api/submissions/terms': ['./docs/legal/*.md'],
    // The volunteer confidentiality texts (hash-checked before they are served).
    '/api/admin/[...path]': ['./docs/legal/*.md'],
    // The share image's fonts (SIL OFL) and photographs.
    '/research/[publicId]/share.jpg': ['./assets/fonts/*.woff', './assets/share-photos/*.jpg'],
  },
  // Link previews used to be PNG at /share.png and /research/<id>/share.png,
  // and the submission and library pages once had pictures of their own;
  // services that kept those addresses get the current pictures.
  async redirects() {
    return [
      { source: '/share.png', destination: '/share/home.jpg', permanent: false },
      { source: '/share/submit.jpg', destination: '/share/home.jpg', permanent: false },
      { source: '/share/library.jpg', destination: '/share/home.jpg', permanent: false },
      { source: '/research/:publicId/share.png', destination: '/research/:publicId/share.jpg', permanent: false },
    ];
  },
};

export default nextConfig;
