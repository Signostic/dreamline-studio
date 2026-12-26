import { COMPANY } from '../data/copy'
import type { BrandProfile } from '../types'

const ACTIVE_KEY = 'dreamline-brand-active-v1'
const PROFILES_KEY = 'dreamline-brand-profiles-v1'

export const DEFAULT_BRAND: BrandProfile = {
  id: 'dreamline',
  name: 'Dreamline Developments',
  companyName: COMPANY.name,
  website: COMPANY.website,
  email: COMPANY.email,
  logo: '',
  logoDark: '',
  builtIn: true,
}

export function loadActiveBrand(): BrandProfile {
  try {
    const raw = localStorage.getItem(ACTIVE_KEY)
    if (!raw) return { ...DEFAULT_BRAND }
    return normaliseBrand(JSON.parse(raw) as Partial<BrandProfile>)
  } catch {
    return { ...DEFAULT_BRAND }
  }
}

export function saveActiveBrand(brand: BrandProfile): void {
  localStorage.setItem(ACTIVE_KEY, JSON.stringify(brand))
}

export function loadBrandProfiles(): BrandProfile[] {
  try {
    const raw = localStorage.getItem(PROFILES_KEY)
    const custom = raw ? (JSON.parse(raw) as BrandProfile[]) : []
    const cleaned = custom
      .filter((item) => item && item.id && item.id !== DEFAULT_BRAND.id)
      .map((item) => normaliseBrand(item))
    return [{ ...DEFAULT_BRAND }, ...cleaned]
  } catch {
    return [{ ...DEFAULT_BRAND }]
  }
}

export function saveBrandProfiles(profiles: BrandProfile[]): BrandProfile[] {
  const custom = profiles.filter((item) => item.id !== DEFAULT_BRAND.id).map((item) => normaliseBrand(item))
  localStorage.setItem(PROFILES_KEY, JSON.stringify(custom))
  return [{ ...DEFAULT_BRAND }, ...custom]
}

export function upsertBrandProfile(profile: BrandProfile): BrandProfile[] {
  const current = loadBrandProfiles()
  const next = current.filter((item) => item.id !== profile.id)
  next.push(normaliseBrand({ ...profile, builtIn: false }))
  return saveBrandProfiles(next)
}

export function deleteBrandProfile(id: string): BrandProfile[] {
  if (id === DEFAULT_BRAND.id) return loadBrandProfiles()
  return saveBrandProfiles(loadBrandProfiles().filter((item) => item.id !== id))
}

export function normaliseBrand(partial: Partial<BrandProfile> | undefined): BrandProfile {
  return {
    id: partial?.id || `brand-${Date.now().toString(36)}`,
    name: (partial?.name || partial?.companyName || DEFAULT_BRAND.name).trim() || DEFAULT_BRAND.name,
    companyName: (partial?.companyName || DEFAULT_BRAND.companyName).trim() || DEFAULT_BRAND.companyName,
    website: (partial?.website ?? DEFAULT_BRAND.website).trim(),
    email: (partial?.email ?? DEFAULT_BRAND.email).trim(),
    logo: partial?.logo ?? '',
    logoDark: partial?.logoDark ?? '',
    builtIn: Boolean(partial?.builtIn && partial.id === DEFAULT_BRAND.id),
  }
}

export function applyBrandToCopy(
  copy: Record<string, string>,
  brand: BrandProfile,
): Record<string, string> {
  const next = { ...copy }
  if (!next.folio || next.folio === COMPANY.name || next.folio === 'Dreamline Developments') {
    next.folio = brand.companyName
  }
  if (next.name === COMPANY.name || next.name === 'Dreamline Developments') {
    next.name = brand.companyName
  }
  if (next.web === COMPANY.website) next.web = brand.website
  return next
}
