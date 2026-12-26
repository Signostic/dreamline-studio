import type { CopyPreset } from '../types'

const KEY = 'dreamline-studio-copy-presets'

export function loadCopyPresets(): CopyPreset[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as CopyPreset[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function saveCopyPresets(presets: CopyPreset[]): void {
  localStorage.setItem(KEY, JSON.stringify(presets))
}

export function upsertCopyPreset(name: string, copy: Record<string, string>): CopyPreset[] {
  const presets = loadCopyPresets()
  const preset: CopyPreset = {
    id: `preset-${Date.now()}`,
    name: name.trim() || 'Custom copy',
    savedAt: new Date().toISOString(),
    copy: { ...copy },
  }
  const next = [preset, ...presets]
  saveCopyPresets(next)
  return next
}

export function deleteCopyPreset(id: string): CopyPreset[] {
  const next = loadCopyPresets().filter((preset) => preset.id !== id)
  saveCopyPresets(next)
  return next
}
