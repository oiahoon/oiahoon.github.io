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
