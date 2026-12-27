import { colourHex, contrast, READABLE } from '../data/brandKit'
import { isLight } from './brand'
import type { Block, Surface, TemplateDef, Tone } from '../types'

/** Which accent a layout starts with. Coral and Lamp share the pages out between them, and Cobalt pages keep to white. */
export function toneFor(template: TemplateDef): Tone | undefined {
  if (template.tone) return template.tone
  const surface = template.defaultSurface
  if (surface === 'cobalt' || surface === 'deep' || surface === 'coral' || surface === 'lamp') return undefined
  const n = [...template.id].reduce((sum, c) => (sum * 31 + c.charCodeAt(0)) % 9973, 11)
  // Lamp only shows on dark pages, so Coral leads on more of the light ones.
  if (isLight(surface)) return n % 5 < 3 ? 'coral' : 'cobalt'
  return n % 2 ? 'coral' : 'lamp'
}

/** The accent as a colour id, where it can be seen on this ground. Words need more contrast than shapes. */
export function toneOn(tone: Tone | undefined, on: string, words = false): string | undefined {
  if (!tone) return undefined
  if (contrast(colourHex(tone), on) >= (words ? READABLE : 3)) return tone
  const lighter = tone === 'coral' ? 'alert-5' : tone === 'cobalt' ? 'cobalt-light' : ''
  // The lighter step only stands in on Basalt, where it is clear and still reads as the same colour.
  return lighter && on === colourHex('basalt') ? lighter : undefined
}

/** Turns the one panel that leads a page to coral. On Cobalt the two colours fight, so it is left alone. */
export function toneRecipe(recipe: string, tone: Tone | undefined, surface: Surface): string {
  if (tone !== 'coral' || !(isLight(surface) || surface === 'basalt' || surface === 'slate')) return recipe
  const leads = /((?<![a-z.\d])[mpd][\d.]*(?::[\w:.-]+)?|[\])}>][\w:.]*)@lead/
  if (leads.test(recipe)) return recipe.replace(leads, '$1@coral')
  return /(^|[^a-z:.\-@])[md][\d.]*:/.test(recipe) ? recipe : recipe.replace(/([\])}>][\d.]*)@dark/, '$1@coral')
}

/** Hands the page accent to the parts that carry one, unless a colour was chosen for them. */
export function toneBlocks(blocks: Block[], tone: Tone | undefined, copy: Record<string, string>): Block[] {
  if (!tone) return blocks
  const shapes = blocks.some((block) => block.kind === 'motif' || block.kind === 'data' || block.fill === 'coral')
  let said = shapes
  return blocks.map((block) => {
    if (block.kind === 'motif' || block.kind === 'data' || block.colour === 'auto-lead') return { ...block, tone }
    // With nothing else to carry it, the first figure or small label does.
    if (!said && block.kind === 'text' && !block.colour && !block.fill && /^(figure|caption|label)/.test(block.id.split('.').pop()!) && (copy[block.key ?? ''] ?? '').length < 60) { said = true; return { ...block, tone } }
    return block
  })
}
