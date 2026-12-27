import type { Motion, TemplateDef, Tone } from '../../types'
import { library, type Entry } from './build'

/** Pages with a background, some words or a dial that never stops. Still, they work as ordinary pages. */
const DRIFT: Motion = { look: 'drift', seconds: 8, pace: 'steady', ending: 'loop', parts: {} }

const GROUNDS: Entry[] = [
  ['Dotted sun', 'Good news, or a good morning', 'words', 'y', '(m1.7:sun [t:72:end c.2])', ['Up before the birds', 'Upper Mount Gravatt, [date]']],
  ['Silk on Coral', 'A launch with some drama', 'news', 'o', '(m1.4:silk [t:96:end])', ['Something new is coming']],
  ['Beams on Cobalt', 'Lead with one confident line', 'words', 'c', '(m1.2:beams [t:72:end s.4])', ['Follow the light', '[One line about the project]']],
  ['Radar', 'Tell people where you are looking', 'place', 'b', '(m1.6:radar [t:64:end c.2])', ['We are looking for land near you', '[Suburb] and nearby']],
  ['Rising blocks', 'Growth, a stage reached, or a count', 'news', 'b', '(m1.8:cubes [t:64:end])', ['One more on the skyline']],
  ['Falling petals', 'A thank you, or a celebration', 'words', 'y', 'O(m:fall (_1.5 [t:72:end s.4]@dark))', ['Thank you, neighbours', 'We could not do this without the street.']],
  ['Ripples', 'An invitation that spreads', 'contact', 'o', '(m1.6:ripples [t:64:end w.3:end])', ['Tell the people next door']],
  ['City meter', 'A lively line about a street', 'place', 'c', '([t:72:mid] m1.5:meter)', ['Hear that? It is a good street']],
  ['Moving contours', 'Land, before anything is on it', 'place', 'd', 'O(m:landform (_1.4 [t:72:end c.2]@lead))', ['The land has a say too', 'Weedon Street, Mansfield']],
  ['Swell and photo', 'A photo with a rolling foot', 'photo', 'y', '(p1.5 m.45:swell [<t:48 c>:end])', ['Slow down out here', '[Place]'], 'post', 'balcony'],
  ['Sliding windows', 'A wide wall of windows', 'words', 'o', '(m1.5:rows [t:72:end])', ['Which one is yours?']],
  ['Corridor', 'Draw people in', 'words', 'b', '(m1.8:corridor [t:64:end])', ['Come on through']],
  ['Pixels', 'Something still coming together', 'news', 'c', '(m1.5:pixels [t:72:end])', ['It is all coming together']],
  ['Joined points', 'Partners, neighbours and the people in between', 'words', 'w', '(m1.5:net [t:64:end s.4])', ['It takes a street', 'Owners, neighbours, council and us.']],
  ['Evening rays', 'A story or post about the last light', 'words', 'b', '(m1.6:rays [t:72:end c.2])', ['Golden hour, every day', 'Sky Gardens, Upper Mount Gravatt']],
  ['Print dots', 'A bold line over a rolling field of dots', 'words', 'o', 'O(m:dotwave (_1.5 [t:72:end]@plain))', ['Save the date']],
  ['Drifting windows link', 'A wide post with something moving', 'news', 'c', 'H([t:56:mid]1.3 m:shift)', ['Lights on, one by one'], 'link'],
  ['Turning lines link', 'A wide post for news that cannot wait', 'news', 'o', 'H(m:spiral [t:56:mid]1.3)', ['Read this first'], 'link'],
]

const WORDS: Entry[] = [
  ['Changing word', 'One line with an ending that keeps changing', 'words', 'c', '[l.2 d1.6:rotate c.14:end]', ['A place to\ngrow up\nput down roots\ncook for ten', 'Sky Gardens, Upper Mount Gravatt']],
  ['One word in focus', 'A tip, read one word at a time', 'words', 'o', '[c.12 d1.6:finder l.2:end]', ['Before you view', 'Look north before you look at the kitchen']],
  ['Passing lines', 'Two lines that cross the page', 'words', 'y', '(d1.6:passing [s:mid w.7:end].6@dark)', ['Doors open Saturday\nCome and see', '[Time], [address]']],
  ['Ring of words', 'A stamp for a launch or a milestone', 'news', 'b', '[d1.7:ring <h:40 c>:end.6]', ['Land into addresses', 'Another one approved', '[Address], [suburb]']],
  ['Line on a curve', 'One playful line', 'words', 'o', '(d1.5:loop [w:end].5)', ['Come and see where it goes']],
  ['Filling squares', 'How far along you are', 'figure', 'b', '[t:48.4 d1.6:tank c.1]', ['Going, going', '[Homes sold]: 72\n[Homes left]: 28', 'Example figures. Put yours in.']],
  ['Dials', 'Two or three stages at once', 'chart', 'w', '[t:48.4 d1.4:dial c.1]', ['Where things are up to', '[Stage 1]: 80\n[Stage 2]: 35', 'Example figures. Put yours in.']],
  ['Changing word, wide', 'A wide post with an ending that changes', 'words', 'y', '[d1.5:rotate c.16:end]', ['Your block could be\na new start\nsix addresses\na quiet street', 'Dreamline Developments'], 'link'],
]

const BROCHURE: Entry[] = [
  ['Silk cover', 'A cover that moves when it is shared online', 'cover', 'o', '(m1.6:silk [t:72:mid] H[x:end l:end:right].24)', ['A new address']],
  ['Sun cover', 'A bright cover for a first look', 'cover', 'y', '(m1.8:sun [t:72:mid] H[x:end l:end:right].24)', ['Morning side']],
  ['Contour chapter', 'Open the part about the land', 'cover', 'd', '(m1.6:landform [t:72:end s.4])', ['The land', 'Where it falls, where it drains and where the sun comes from']],
]

const REPORT: Entry[] = [
  ['Meter chapter', 'Open the part about the market', 'cover', 'b', '([t:72:end s.4] m1.2:meter)', ['The market', '[One line on what changed and what it means]']],
  ['Dials page', 'Where each stage is up to, with a note', 'chart', 'w', '[_.2 h:56.35 d.8:dial k.01 b.5]', ['Where each stage is up to', '[Stage 1]: 80\n[Stage 2]: 35\n[Stage 3]: 10', '[Two or three sentences. What moved, what is next and what could hold it up.]']],
]

const BRIGHT: Record<string, Tone> = { o: 'coral', y: 'lamp' }
/** Dark pages with blue in the drawing take Lamp, as Coral never sits on Cobalt. */
const WARM = ['Radar', 'Rising blocks', 'Corridor', 'Evening rays', 'Meter chapter']
const alive = (list: TemplateDef[], from: Entry[], motion?: Motion): TemplateDef[] =>
  list.map((template, i) => {
    const tone = WARM.includes(template.name) ? 'lamp' : BRIGHT[from[i][3]]
    return { ...template, ...(motion ? { motion } : {}), ...(tone ? { tone } : {}), tags: [...(template.tags ?? []), 'living', ...(BRIGHT[from[i][3]] ? ['accent' as const] : [])] }
  })

export const LIVING: TemplateDef[] = [
  ...alive(library('social', 'S', 541, GROUNDS), GROUNDS),
  ...alive(library('social', 'S', 571, WORDS), WORDS, DRIFT),
  ...alive(library('brochure', 'B', 541, BROCHURE), BROCHURE),
  ...alive(library('report', 'R', 541, REPORT), REPORT),
]
