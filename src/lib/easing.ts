/** Easing: how a movement speeds up and slows down. Every curve starts at 0 and ends at 1. */
type Curve = (n: number) => number

const flip = (f: Curve): Curve => (n) => 1 - f(1 - n)
const both = (f: Curve): Curve => (n) => (n < 0.5 ? f(n * 2) / 2 : 1 - f(2 - n * 2) / 2)
const power = (k: number): Curve => (n) => n ** k
const expo: Curve = (n) => (n <= 0 ? 0 : 2 ** (10 * n - 10))
const circ: Curve = (n) => 1 - Math.sqrt(Math.max(0, 1 - n * n))
const back = (s: number): Curve => (n) => n * n * ((s + 1) * n - s)
const bounce: Curve = (n) => {
  const [k, d] = [7.5625, 2.75]
  if (n < 1 / d) return k * n * n
  if (n < 2 / d) return k * (n - 1.5 / d) ** 2 + 0.75
  if (n < 2.5 / d) return k * (n - 2.25 / d) ** 2 + 0.9375
  return k * (n - 2.625 / d) ** 2 + 0.984375
}
/** A spring, settled by the end. A higher `ring` swings more often, a higher `calm` dies away sooner. */
const spring = (ring: number, calm: number): Curve => (n) => (n >= 1 ? 1 : 1 - Math.exp(-calm * n) * Math.cos(ring * n) * (1 - n ** 8))
const steps = (k: number): Curve => (n) => Math.min(1, Math.floor(n * k + 1e-6) / k)

export const EASES: { id: string; label: string; group: 'Smooth' | 'Sharp' | 'Playful' | 'Mechanical'; about: string; f: Curve }[] = [
  { id: 'settle', label: 'Settle', group: 'Smooth', about: 'Arrives fast and comes to rest. The brand default', f: flip(power(4)) },
  { id: 'soft', label: 'Soft', group: 'Smooth', about: 'A light slow-down at the end', f: flip(power(2)) },
  { id: 'cubic', label: 'Easy', group: 'Smooth', about: 'A natural slow-down', f: flip(power(3)) },
  { id: 'sine', label: 'Gentle, both ends', group: 'Smooth', about: 'Eases away and eases in', f: (n) => 0.5 - Math.cos(n * Math.PI) / 2 },
  { id: 'inout', label: 'Smooth, both ends', group: 'Smooth', about: 'Slow, quick, slow', f: both(power(3)) },
  { id: 'glide', label: 'Glide', group: 'Smooth', about: 'A long, slow finish', f: flip(power(5)) },
  { id: 'even', label: 'Even', group: 'Smooth', about: 'One speed all the way', f: (n) => n },
  { id: 'expo', label: 'Snap', group: 'Sharp', about: 'Almost there at once, then a slow finish', f: flip(expo) },
  { id: 'circ', label: 'Swoop', group: 'Sharp', about: 'Sudden start, round finish', f: flip(circ) },
  { id: 'inexpo', label: 'Rush, both ends', group: 'Sharp', about: 'Waits, rushes, then rests', f: both(expo) },
  { id: 'slam', label: 'Slam', group: 'Sharp', about: 'Speeds up until it lands', f: power(4) },
  { id: 'accelerate', label: 'Speed up', group: 'Sharp', about: 'Starts slowly and ends at speed', f: power(2.4) },
  { id: 'back', label: 'Overshoot', group: 'Playful', about: 'Goes a little too far, then comes back', f: flip(back(1.70158)) },
  { id: 'backbig', label: 'Big overshoot', group: 'Playful', about: 'Goes well past, then comes back', f: flip(back(3.4)) },
  { id: 'wind', label: 'Wind up', group: 'Playful', about: 'Pulls back first, then goes past the mark', f: both(back(2.6)) },
  { id: 'bounce', label: 'Bounce', group: 'Playful', about: 'Lands and bounces to a stop', f: bounce },
  { id: 'spring', label: 'Spring', group: 'Playful', about: 'A quick spring that settles', f: spring(11, 6.5) },
  { id: 'wobble', label: 'Wobble', group: 'Playful', about: 'A loose spring with several swings', f: spring(20, 4.6) },
  { id: 'elastic', label: 'Elastic', group: 'Playful', about: 'Stretches and twangs', f: (n) => (n <= 0 ? 0 : n >= 1 ? 1 : 2 ** (-10 * n) * Math.sin((n * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1) },
  { id: 'heavy', label: 'Heavy', group: 'Mechanical', about: 'Slow to start, like something with weight', f: (n) => { const p = n < 0.7 ? (n / 0.7) ** 2.6 * 1.02 : 1.02 - 0.02 * ((n - 0.7) / 0.3); return n >= 1 ? 1 : p } },
  { id: 'steps4', label: 'Four steps', group: 'Mechanical', about: 'Moves in four clicks', f: steps(4) },
  { id: 'steps8', label: 'Eight steps', group: 'Mechanical', about: 'Moves in eight clicks', f: steps(8) },
  { id: 'crane', label: 'Crane', group: 'Mechanical', about: 'Swings fast, slows, then lowers the last part', f: (n) => (n < 0.55 ? 0.86 * (0.5 - Math.cos((n / 0.55) * Math.PI) / 2) : 0.86 + 0.14 * (0.5 - Math.cos(((n - 0.55) / 0.45) * Math.PI) / 2)) },
]

const byId = new Map(EASES.map((ease) => [ease.id, ease]))
export const isEase = (id: unknown): id is string => typeof id === 'string' && byId.has(id)
/** A curve that is safe before the start and after the end. */
export const easeOf = (id: string | undefined): Curve => {
  const f = byId.get(id ?? 'settle')?.f ?? EASES[0].f
  return (n) => (n <= 0 ? 0 : n >= 1 ? 1 : f(n))
}
