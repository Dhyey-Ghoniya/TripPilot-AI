const PROXIABLE_IMAGE_HOSTS = new Set([
  'images.unsplash.com',
  'apnobaatimages.blob.core.windows.net',
  'commons.wikimedia.org',
  'upload.wikimedia.org',
  'thumb.wikimedia.org',
  'files.manuscdn.com',
]);

const apiBase = (import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');

/**
 * Route supported external photo URLs through the backend IPv4 image proxy
 * so slow or stalled client IPv6 connections do not block image loading.
 */
export const getProxiedImageUrl = (src) => {
  if (typeof src !== 'string') return '';
  const trimmed = src.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === 'https:' &&
      PROXIABLE_IMAGE_HOSTS.has(parsed.hostname.toLowerCase())
    ) {
      return `${apiBase}/images/proxy?url=${encodeURIComponent(trimmed)}`;
    }
  } catch {
    return trimmed;
  }

  return trimmed;
};

export default getProxiedImageUrl;
