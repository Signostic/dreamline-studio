import { useRef, useState } from 'react'
import {
  DEFAULT_BRAND,
  deleteBrandProfile,
  loadBrandProfiles,
  upsertBrandProfile,
} from '../lib/brandProfile'
import type { BrandProfile } from '../types'

function readFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

export function BrandInspector({
  brand,
  onBrand,
}: {
  brand: BrandProfile
  onBrand: (next: BrandProfile) => void
}) {
  const [profiles, setProfiles] = useState<BrandProfile[]>(() => loadBrandProfiles())
  const [saveName, setSaveName] = useState(brand.companyName)
  const logoRef = useRef<HTMLInputElement>(null)
  const darkRef = useRef<HTMLInputElement>(null)

  const patch = (partial: Partial<BrandProfile>) => onBrand({ ...brand, ...partial, builtIn: false, id: brand.builtIn ? `brand-${Date.now().toString(36)}` : brand.id })

  async function ingestLogo(file: File | undefined, dark: boolean) {
    if (!file) return
    const src = await readFile(file)
    patch(dark ? { logoDark: src } : { logo: src })
  }

  return (
    <div className="panel-block">
      <h3>Brand / Sub-entity</h3>
      <p className="hint">Switch the company name and logo for a project SPV. This applies to every page and export.</p>
      <div className="choice-row" style={{ marginBottom: 12 }}>
        {profiles.map((profile) => (
          <button
            key={profile.id}
            type="button"
            className={brand.companyName === profile.companyName && brand.logo === profile.logo ? 'is-on' : ''}
            onClick={() => onBrand(profile)}
          >
            {profile.name}
          </button>
        ))}
      </div>
      <div className="field">
        <label htmlFor="brand-company">Company name</label>
        <input
          id="brand-company"
          type="text"
          value={brand.companyName}
          onChange={(e) => patch({ companyName: e.target.value, name: e.target.value })}
        />
      </div>
      <div className="field">
        <label htmlFor="brand-web">Website</label>
        <input
          id="brand-web"
          type="text"
          value={brand.website}
          onChange={(e) => patch({ website: e.target.value })}
        />
      </div>
      <div className="field">
        <label htmlFor="brand-email">Email</label>
        <input
          id="brand-email"
          type="text"
          value={brand.email}
          onChange={(e) => patch({ email: e.target.value })}
        />
      </div>
      <div className="field">
        <span className="label">Custom logo</span>
        <div className="choice-row">
          <button type="button" className="ghost" onClick={() => logoRef.current?.click()}>
            Upload logo
          </button>
          <input
            ref={logoRef}
            type="file"
            accept="image/svg+xml,image/png,image/webp,image/jpeg,.svg,.png,.webp,.jpg,.jpeg"
            hidden
            onChange={(e) => void ingestLogo(e.target.files?.[0], false)}
          />
          {brand.logo ? (
            <button type="button" className="ghost" onClick={() => patch({ logo: '' })}>
              × Reset to Dreamline logo
            </button>
          ) : null}
        </div>
        {brand.logo ? <img className="brand-preview" src={brand.logo} alt="" /> : null}
      </div>
      <div className="field">
        <span className="label">Logo for dark surfaces</span>
        <div className="choice-row">
          <button type="button" className="ghost" onClick={() => darkRef.current?.click()}>
            Upload dark-surface logo
          </button>
          <input
            ref={darkRef}
            type="file"
            accept="image/svg+xml,image/png,image/webp,image/jpeg,.svg,.png,.webp,.jpg,.jpeg"
            hidden
            onChange={(e) => void ingestLogo(e.target.files?.[0], true)}
          />
          {brand.logoDark ? (
            <button type="button" className="ghost" onClick={() => patch({ logoDark: '' })}>
              ×
            </button>
          ) : null}
        </div>
        {brand.logoDark ? <img className="brand-preview" src={brand.logoDark} alt="" /> : (
          <p className="hint">If omitted, the main uploaded logo is used on dark surfaces.</p>
        )}
      </div>
      <div className="field">
        <label htmlFor="brand-save-name">Save as sub-entity</label>
        <input
          id="brand-save-name"
          type="text"
          value={saveName}
          onChange={(e) => setSaveName(e.target.value)}
        />
      </div>
      <button
        type="button"
        className="solid"
        onClick={() => {
          const next = {
            ...brand,
            id: brand.builtIn ? `brand-${Date.now().toString(36)}` : brand.id,
            name: saveName.trim() || brand.companyName,
            builtIn: false,
          }
          setProfiles(upsertBrandProfile(next))
          onBrand(next)
        }}
      >
        + Save sub-entity
      </button>
      <div className="preset-list" style={{ marginTop: 10 }}>
        {profiles
          .filter((profile) => !profile.builtIn)
          .map((profile) => (
            <div className="draft-row" key={profile.id}>
              <button type="button" className="ghost" onClick={() => onBrand(profile)}>
                {profile.name}
              </button>
              <button
                type="button"
                className="ghost"
                onClick={() => {
                  const next = deleteBrandProfile(profile.id)
                  setProfiles(next)
                  if (brand.id === profile.id) onBrand({ ...DEFAULT_BRAND })
                }}
              >
                Delete
              </button>
            </div>
          ))}
      </div>
    </div>
  )
}
