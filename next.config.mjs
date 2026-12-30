/** @type {import('next').NextConfig} */
const nextConfig = {
  // The agreement texts are read at request time by the terms route and
  // served only if their hash matches lib/submission/agreements.js.
  outputFileTracingIncludes: {
    '/api/submissions/terms': ['./docs/legal/*.md'],
    // The volunteer confidentiality texts (hash-checked before they are served).
    '/api/admin/[...path]': ['./docs/legal/*.md'],
    // The share image's fonts (IBM Plex Sans Arabic, SIL OFL) and study photos.
    '/research/[publicId]/share.png': ['./assets/fonts/*.woff', './public/research-art/*-share.jpg'],
  },
  // The site's link preview used to be drawn at /share.png; services that
  // kept that address get the new picture.
  async redirects() {
    return [{ source: '/share.png', destination: '/share/home.jpg', permanent: false }];
  },
};

export default nextConfig;
