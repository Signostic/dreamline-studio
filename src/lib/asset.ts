/** Prefix a public-root path with Vite's base (`/` in dev, `/dreamline-studio/` in production). */
export function assetUrl(path: string): string {
  const base = import.meta.env.BASE_URL
  return `${base}${path.replace(/^\//, '')}`
}
