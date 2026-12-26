/** The entries of a part map that belong to one element. Keys look like `elementId::partId`. */
export function partsOfElement<T>(map: Record<string, T> | undefined, elementId: string): Record<string, T> {
  const prefix = `${elementId}::`
  return Object.fromEntries(Object.entries(map ?? {}).filter(([key]) => key.startsWith(prefix)))
}

export function withoutElement<T>(map: Record<string, T> | undefined, elementId: string): Record<string, T> {
  const prefix = `${elementId}::`
  return Object.fromEntries(Object.entries(map ?? {}).filter(([key]) => !key.startsWith(prefix)))
}
