/**
 * Builds a URL for a file in public/ that works at any host path.
 * With base './' this returns './images/photo1.jpg', so GitHub Pages
 * project sites (https://user.github.io/repo/) load it correctly.
 */
export function assetUrl(path) {
  const base = import.meta.env.BASE_URL || '/';
  return `${base}${String(path).replace(/^\/+/, '')}`;
}
