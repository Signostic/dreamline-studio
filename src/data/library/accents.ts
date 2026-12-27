import type { TemplateDef, Tone } from '../../types'
import { library, type Entry } from './build'

/** Pages led by Deep coral or Lamp, to break up a run of Cobalt and Basalt. */
const lit = (list: TemplateDef[], tone: Tone = 'coral'): TemplateDef[] => list.map((template) => ({ ...template, tone, tags: [...(template.tags ?? []), 'accent'] }))

const SOCIAL: Entry[] = [
  // Coral, for the one thing that cannot wait
  ['Coral, one line', 'The one thing people must not miss', 'words', 'o', '([t:96:end] [c].18)', ['Doors open Saturday', '[Time], [address]']],
  ['Coral, skyline', 'A launch or a first look', 'news', 'o', '([t:72:mid]1 m1.3:skyline)', ['Have a first look']],
  ['Coral, big number', 'Days to go, or one figure that matters', 'figure', 'o', '[_.3 n:560:mid2 <h:32 c>:end]', ['[00]', 'days until we open', '[Project name], [date]']],
  ['Coral and photo', 'A photo with an urgent line under it', 'photo', 'o', '(p1.7 [<t:56 c>:mid])', ['Last look inside', '[Date], [time] and [address]'], 'post', 'living'],
  ['Coral, city from above', 'Name a new place', 'place', 'o', '(m1.6:city [t:56:end c.3])', ['We found one', '[Suburb], [month and year]']],
  ['Coral question', 'Ask one thing', 'questions', 'o', '([c].2 [q:96:end])', ['We would like to know', 'What does your street need?']],
  ['Coral and lamp', 'Two bright halves for a before and after', 'words', 'o', '([t:72:end] [t:72:end]@lamp)', ['One old block', 'Six new addresses']],
  ['Coral countdown strip', 'Dates in order, the next one first', 'timeline', 'o', '[t:48.4 d:timeline]', ['What happens next', '[Date]: Plans on show\n[Date]: Your questions\n[Date]: We answer them']],
  // Lamp, for good news and warm evenings
  ['Lamp, one line', 'Good news in one line', 'words', 'y', '([t:96:end] [c].18)', ['The lights are on', '[Project name], [suburb]']],
  ['Lamp, terraces', 'Homes with their lights on', 'place', 'y', '([t:64:mid]1 m1.4:terraces)', ['Someone is home']],
  ['Lamp, big number', 'A figure worth a smile', 'figure', 'y', '[n:560:mid2 <h:32 c>:end]', ['112', 'front doors at Sky Gardens', 'Upper Mount Gravatt']],
  ['Lamp and photo', 'A warm photo with a warm strip', 'photo', 'y', '(p1.8:slant [<t:56 c>:mid])', ['Dinner is on the balcony', 'Sky Gardens, Upper Mount Gravatt'], 'post', 'balcony'],
  ['Lamp quote', 'Kind words, word for word', 'quote', 'y', '[_.2 q:64:mid2 <k s:18>:end.5]', ['“[Quote, word for word, with permission]”', '[Name and suburb]']],
  ['Lamp checklist', 'A short list to save', 'list', 'y', '[t:56.45 d:list]', ['Before you view', 'Look north: That is where the winter sun comes from\nListen: Stand still for a minute\nWalk: Time it to the shops']],
  ['Lamp, morning light', 'Bands of light behind a line', 'words', 'y', '(m1.2:horizon [t:72:end])', ['Good morning, Brisbane']],
  ['Lamp, open door', 'Welcome someone in', 'contact', 'y', '(H([t:56:mid]1.2 m:door)1.7 [w].6)', ['Come in, the kettle is on']],
  // Both on a dark page
  ['Traffic lights', 'Three short lines on three colours', 'words', 'b', '([t:48:mid]@coral [t:48:mid]@lamp [t:48:mid]@lead)', ['Stop scrolling', 'Look up', 'Go outside']],
  ['Bright corner', 'A photo with a coral and a lamp square', 'photo', 'b', '(H(p1.4 ([_]@coral [_]@lamp))1.6 [<t:48 c>:mid])', ['Colour comes home', 'Sky Gardens, Upper Mount Gravatt'], 'post', 'entry'],
  ['Coral link post', 'A wide post with one urgent line', 'news', 'o', 'H([t:56:mid]1.5 m:windows)', ['Have your say by [date]'], 'link'],
  ['Lamp link post', 'A wide post with good news', 'news', 'y', 'H([t:56:mid]1.5 m:storeys)', ['Another floor, another view'], 'link'],
]

const BROCHURE: Entry[] = [
  ['Coral cover', 'A cover that stands out in a stack', 'cover', 'o', '([t:96:end]1 m1.2:skyline H[x:end l:end:right].24)', ['Come and see']],
  ['Lamp cover', 'A bright cover for a first look', 'cover', 'y', '(m1.5:horizon [t:96:mid]1 H[x:end l:end:right].24)', ['The good light']],
  ['Coral chapter', 'Open a new part of a brochure', 'cover', 'o', '[_1.4 t:96:end s.4]', ['The street', 'What is close by, and how long it takes to walk there']],
  ['Lamp chapter', 'Open a part about the homes', 'cover', 'y', '[_1.4 t:96:end s.4]', ['The rooms', 'Where the light comes in, and what it lands on']],
  ['Coral side panel', 'A photo page with a bright side', 'photo', 'w', 'H(p1.6 [<h:40 b>:end]@coral)', ['One evening here', '[Two or three sentences about the photo. Say one thing plainly, then stop.]'], 'a4', 'living'],
  ['Lamp pause', 'One quiet line between busy pages', 'words', 'y', '[q:72:mid c.1]', ['A balcony is a room with better air', 'Dreamline Developments']],
  ['Lamp facts', 'Four facts on a bright page', 'figure', 'y', '[h:48.5 H{<n:96 c> <n:96 c>} k.01 H{<n:96 c> <n:96 c>}]', ['Sky Gardens, in short', '112', 'apartments', '2', 'towers', '[00]', '[what it counts]', '[00]', '[what it counts]']],
  ['Coral call', 'Ask people to get in touch', 'contact', 'o', '([t:72:end]1.6 H[w r:end:right]@dark)', ['Talk to a person']],
]

const REPORT: Entry[] = [
  ['Coral chapter opener', 'Open the part people need to read first', 'cover', 'o', '([_ t:96:end s.4]1.8 m.8:windows)', ['Read this first', '[One line on what changed and what it means]']],
  ['Lamp chapter opener', 'Open the part with the good news', 'cover', 'y', '([_ t:96:end s.4]1.8 m.8:steps)', ['What went well', '[One line on what went well and why]']],
  ['Needs a decision', 'Put one choice to a board', 'words', 'w', '([<c h:48>:mid]@coral [b H{<h:25 b> <h:25 b>}1.4]1.6)', ['A decision is needed by [date]', '[The decision, in one plain sentence]', '[Two or three sentences of background.]', 'If we go ahead', '[What happens, and what it costs]', 'If we wait', '[What happens, and what it costs]']],
  ['One figure on Lamp', 'The number of the year', 'figure', 'y', '[c.12 n:560:mid1.6 b.5]', ['The number that matters', '[00]', '[One sentence. What it counts, and why it matters.]']],
  ['Coral sidebar', 'A page of reading with a bright margin', 'words', 'w', 'H([h:32:end].8@coral [h:40.3 b b]1.8)', ['[One line worth pulling out]', '[Heading]', '[Three or four sentences. Say one thing plainly, then stop.]', '[Three or four sentences. Give the reason, and the next step.]']],
  ['Lamp chart', 'A chart on a bright ground', 'chart', 'y', '[h:40.35 d1.6:columns c.12]', ['[What the chart shows]', 'Lot 1: 760\nLot 2: 1735\nLot 3: 2112\nLot 4: 2206\nLot 5: 2113\nLot 6: 5004', 'Square metres, Weedon Street, Mansfield']],
]

const LANDOWNER: Entry[] = [
  ['Coral reminder', 'A date a landowner should not miss', 'contact', 'w', '([c h:48:end]@coral [b w:end.4]1.6)', ['Please read before [date]', '[What needs to be done, in one line]', '[Name], [two or three sentences on what is needed, and what happens if it is late. Call and you talk to Ben.]']],
  ['Lamp first hello', 'A warm first letter', 'contact', 'y', '([t:72:end]1 [b w:end.4]1.3@plain)', ['Your block has good light', '[Name], we develop homes in Brisbane, and we would like to talk about your land at [address]. There is nothing to sign and no hurry.']],
  ['Coral next step', 'Close a proposal with one clear step', 'contact', 'o', '[_ t:72:end s.4 k.02 w.4:end]', ['Your move', 'Call, write or come for a walk around the block.']],
]

export const ACCENTS: TemplateDef[] = [
  ...lit(library('social', 'S', 501, SOCIAL)).map((template) => (template.id === 'S517' ? { ...template, tone: 'lamp' as Tone } : template)),
  ...lit(library('brochure', 'B', 501, BROCHURE)),
  ...lit(library('report', 'R', 501, REPORT)),
  ...lit(library('landowner', 'L', 501, LANDOWNER)),
]
