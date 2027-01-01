// Only the generated files are portable. Keep article assets and outbound links unchanged.
const origin = (import.meta.env.PUBLIC_PHOTO_ORIGIN || '').replace(/\/$/, '');
if (origin && (new URL(origin).origin !== origin || !origin.startsWith('https://'))) {
  throw new Error('PUBLIC_PHOTO_ORIGIN must be an HTTPS origin without a path');
}
export function photoUrl(src: string) {
  return src.startsWith('/photos/works/') ? origin + src : src;
}

export function localPhoto(src: string, width = 0) {
  if (!src.startsWith('/photos/works/')) return;
  if (!/^\/photos\/works\/[a-z0-9][a-z0-9_-]*\/[a-f0-9]{12}\/1600\.webp$/.test(src)) {
    throw new Error('Invalid generated photo path: ' + src);
  }
  const base = photoUrl(src).slice(0, -'1600.webp'.length);
  const set = (widths: number[], format: string) =>
    widths.map(w => `${base}${w}.${format} ${w}w`).join(', ');
  return {
    src: base + '1600.webp',
    thumb: base + '448.webp',
    webp: set([448, 1600], 'webp'),
    avif: set([448, 768, 1152, 1600], 'avif'),
    full: base + (width >= 2400 ? '2400.avif' : '1600.avif'),
  };
}

export function resolveResponsiveSrcSet(imageSrc: string, widths = [480, 768, 1200, 1600]) {
  try {
    const parsed = new URL(imageSrc);

    if (parsed.hostname === 'images.unsplash.com') {
      return widths.map((candidateWidth) => {
        const candidate = new URL(parsed);
        candidate.searchParams.set('w', String(candidateWidth));
        candidate.searchParams.set('q', candidateWidth <= 768 ? '76' : '80');
        candidate.searchParams.set('auto', 'format');
        candidate.searchParams.set('fit', 'max');
        return `${candidate.toString()} ${candidateWidth}w`;
      }).join(', ');
    }

    if (parsed.hostname === 'res.cloudinary.com' && imageSrc.includes('/upload/')) {
      return widths.map((candidateWidth) => (
        `${imageSrc.replace('/upload/', `/upload/f_auto,q_auto,w_${candidateWidth}/`)} ${candidateWidth}w`
      )).join(', ');
    }
  } catch {
    // Local assets and unrecognized remote sources use the original URL.
  }

  return undefined;
}
