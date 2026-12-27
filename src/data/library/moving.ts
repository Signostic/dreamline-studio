import type { Motion, TemplateDef } from '../../types'
import { library, type Entry } from './build'

const LOTS = 'Lot 1: 760\nLot 2: 1735\nLot 3: 2112\nLot 4: 2206\nLot 5: 2113\nLot 6: 5004'
type Moving = [entry: Entry, look: Motion['look'], seconds?: number, more?: Partial<Motion>]

/** Posts and stories written to move. The still page is always the finished one. */
const entries: Moving[] = [
  // Brand openers
  [['Lots fall into place', 'Open a reel with the land coming together', 'cover', 'b', '([t:64:end]1.1 m1.5:parcels@lead [l:end].45)', ['Land into addresses']], 'settle', 6],
  [['Storeys go up', 'A building rises from the ground, floor by floor', 'cover', 'c', '(m1.7:storeys:7 [t:64 l.3]1)', ['Life, better placed']], 'settle', 6],
  [['Through the logo window', 'Step through the window into a photo', 'cover', 'b', '(p2.6 [<t:56 c>:mid]1)', ['Come in, the light is good', 'Sky Gardens, Upper Mount Gravatt'], 'post', 'living'], 'window', 6],
  [['Running line', 'One line that never stops, for the top of a feed', 'cover', 'c', '([_]1 [n:200]1.1 [_ b.6:end]1.2)', ['Life, better placed', 'Dreamline Developments']], 'ticker', 8],
  [['Two running lines', 'Two lines that pass each other', 'cover', 'b', '([n:120:end]@lead [n:120])', ['Look at the land', 'Hear the street']], 'ticker', 10, { parts: { 'figure-1': { effect: 'ticker' }, 'figure-2': { effect: 'ticker', shift: 0 } } }],
  [['Skyline grows', 'A street rises along the foot of the page', 'cover', 'k', '([t:72 _.3]1.2 m1.4:skyline:11)', ['A street is a team sport']], 'settle', 6],
  [['Floors slide home', 'Slabs slide in from both sides and lock', 'cover', 'm', '(m1.6:balconies:9 [t:56:end]1)', ['Half of living is outside']], 'settle', 6],
  [['Dusk comes down', 'Bands of evening colour, one after another', 'cover', 'd', '(m1.5:horizon:6 [t:56 c.3]1)', ['The best light is at the end of the day', 'Dreamline Developments']], 'settle', 7, { pace: 'calm' }],
  [['Drawn, then filled', 'The logo building drawn as a line first', 'cover', 'b', '(m1.8:corner [t:56 l.3]1)', ['Draw it for the people who live there']], 'draw', 7],
  // Lights
  [['A few lights come on', 'A wall of windows, and then yours', 'words', 'b', '(m2:lights:3 [<t:56 c>:mid]1)', ['One of these is yours', 'Sky Gardens, Upper Mount Gravatt']], 'lights', 7],
  [['The street wakes up', 'Windows light up here and there', 'words', 'd', '(m2:lights:14 [<t:56>:mid].8)', ['Someone just got home']], 'lights', 7],
  [['Find yours', 'A pattern of windows with one that lights', 'cover', 'c', '(m1.8:pattern:5 [t:72:mid])', ['Find yours']], 'lights', 6],
  // Words
  [['Word by word', 'A strong line, one word at a time', 'words', 'c', '[_ t3:104:end _.1]', ['Start with the street, then draw the homes']], 'words', 6],
  [['Typed question', 'Type out a question people want to answer', 'questions', 'k', '[_ t2:end k.02 c.35]', ['What would you put on this corner?', 'Tell us in the comments']], 'typed', 7],
  [['Three beats, in turn', 'Three short lines, lit one at a time', 'words', 'b', '[t:64:mid t:64:mid t:64:mid]', ['Look at the land', 'Listen to the street', 'Then draw']], 'turns', 7],
  [['Four words, four panels', 'Four panels slide in and lock', 'words', 'w', '(H([h:48:mid]@lead [h:48:mid]@quiet) H([h:48:mid]@quiet [h:48:mid]@dark))', ['Look', 'Ask', 'Draw', 'Stay']], 'slide', 6],
  [['Split panels', 'Two colours meet in the middle', 'words', 'b', '([t:72:end]@lead [t:72])', ['Land in', 'Addresses out']], 'slide', 5],
  [['Quote, word by word', 'Let a quote land at the speed it was said', 'quote', 'b', '[q3:mid k.02 h:21.4 c.3]', ['“[Quote, word for word, with permission]”', '[Name]', '[Role or suburb]']], 'words', 8],
  // Numbers
  [['Count to 112', 'A true number that counts up', 'figure', 'c', '[n3:end s1]', ['112', 'apartments developed at Sky Gardens, Upper Mount Gravatt']], 'settle', 6],
  [['Square metres, counting', 'Land counted out, then named', 'figure', 'b', '(m1:parcels@lead [n1.4:end k.02 b.8]1.4)', ['13,930', 'square metres at Weedon Street, Mansfield']], 'settle', 6],
  [['One becomes six', 'One block divides into six lots', 'compare', 'p', '([m:divide]1.7 [<t:56 c>]1)', ['One block into six lots', 'Weedon Street, Mansfield. A land subdivision developed by Dreamline.']], 'settle', 7],
  [['Two numbers, two panels', 'Two counts slide in side by side', 'figure', 'w', '([n:end b.35]@lead [n:end b.35])', ['24', 'four-bedroom townhouses approved at Trudgian Street', '18', 'apartments approved there too, site then sold']], 'slide', 7],
  [['Days to go', 'Days until something real', 'news', 'd', '([h.5 n2.4] [s:mid].6@lead)', ['Days to go', '[00]', '[What happens on the day]']], 'settle', 5],
  // Charts
  [['Columns rise', 'Lots grow to their true size', 'chart', 'b', '[t.9 d2.6:columns c.25]', ['No two lots are the same', LOTS, 'Square metres, Weedon Street, Mansfield. A land subdivision.']], 'settle', 7],
  [['Bars race out', 'Compare a few numbers as they grow', 'chart', 'p', '[t.9 d2.6:bars c.2]', ['Four suburbs, four sizes', 'Upper Mount Gravatt: 112\nSunnybank: 42\nCalamvale: 23\nMansfield: 6', 'Apartments developed, homes approved, lots approved, lots subdivided']], 'settle', 7],
  [['Areas open', 'Land laid out at its true share', 'chart', 'k', '[t.8 d2.8:areas c.2]', ['Six lots, drawn to scale', LOTS, 'Square metres, Weedon Street, Mansfield']], 'settle', 7],
  [['Progress windows fill', 'Show how far along you are', 'timeline', 'c', '([t:56:end] [m:progress:5].8 [b].6)', ['Two stages done, one under way', '[Project name and date]']], 'lights', 6],
  // Lists
  [['Checklist, ticked in turn', 'Each check lit as you read it', 'list', 'k', '[t1 k.02 d2.6:checks]', ['Take this to your next inspection', 'Open every window\nRun the shower\nCheck the phone signal\nStand still and listen']], 'turns', 9],
  [['Steps, one at a time', 'Three steps that take turns', 'list', 'b', '[t1 d3:steps]', ['How a block becomes a street', 'Look: We walk the land and read the plans\nAsk: Council, neighbours and the people who will live there\nDraw: Then we put a pencil to it']], 'turns', 9],
  [['Route, stop by stop', 'From land to keys along one line', 'timeline', 'w', '([t:56] [m:route:5].7 [b].6)', ['Five stops from land to keys', 'Find, check, approve, develop, hand over.']], 'settle', 7],
  // Photos
  [['Slow photo', 'One photo that moves gently and never stops', 'photo', 'b', '(p3 [<t:48 c>:mid]1)', ['Evening on Cremin Street', 'Sky Gardens, Upper Mount Gravatt']], 'drift', 8],
  [['Photo opens on the slope', 'A photo opens along the logo slope', 'photo', 'c', '(p2.4:slant [<t:56 b>:end]1)', ['Come home to the view', 'Sky Gardens, Upper Mount Gravatt'], 'post', 'balcony'], 'settle', 6],
  [['Three windows open', 'One scene through three windows', 'photo', 'b', '([p:panes]2 [<t:48 c>:end]1)', ['One room, three ways to look at it', 'Sky Gardens'], 'post', 'living'], 'settle', 7],
  [['Photo pair slides in', 'Two photos and two panels lock together', 'photo', 'b', '(H(p [<t:48 c>:mid]@dark) H([_]@lead p))', ['Inside, outside', 'One home, two moods'], 'post', 'living,balcony'], 'slide', 6],
  [['Four views, one by one', 'Four photos arrive in order', 'photo', 'w', '(H{p p} H{p p} [<h:40 c>].7)', ['Four ways in', 'Sky Gardens, Upper Mount Gravatt']], 'settle', 7],
  // Places
  [['Pegs go in', 'Four pegs mark out a site', 'place', 'k', '([m:pegs]1.5 [<t:56 c>]1)', ['It starts with four pegs', '[Address]']], 'draw', 6],
  [['Contours draw', 'The rise of the land, drawn line by line', 'place', 'b', '(m1.6:contours:9 [<t:48 b>]1)', ['Read the slope before the plan', 'Water, light and views all follow the ground.']], 'draw', 7],
  [['Floor plan draws', 'Walls first, then the room that matters', 'place', 'p', '([m:plan]2.2 [<t:40 c>])', ['A plan you can explain in one breath', 'Drawing, not a survey plan.']], 'draw', 7],
  // Stories and reels
  [['Reel, tall photo', 'A tall opener with a slow photo', 'photo', 'b', '(p2.4 [<t:64 b>])', ['The city, just after sunset', 'Sky Gardens, Upper Mount Gravatt'], 'story'], 'settle', 6],
  [['Reel, through the window', 'Open a reel through the logo window', 'cover', 'd', '(m1.4:lights:6 [t:72 _.4])', ['Every floor has its own sky'], 'story'], 'window', 6],
  [['Reel, word by word', 'One line that fills a tall page', 'words', 'c', '[t:128:mid]', ['Good streets take their time'], 'story'], 'words', 6],
  [['Reel, big count', 'One number on a tall page', 'figure', 'b', '([_] [n2:end s]2 m1.4:storeys:6)', ['112', 'apartments at Sky Gardens'], 'story'], 'settle', 6],
  [['Reel, three frames', 'Three moments, stacked and sliding in', 'photo', 'b', '(p p p [h:40].6)', ['The street, the room, the city'], 'story', 'front,living,aerial'], 'slide', 7],
  [['Reel, poll', 'Ask, then leave space for a sticker', 'questions', 'k', '([t:72:end] H(p p) [_])', ['Which would you wake up to?'], 'story', 'balcony,living'], 'typed', 8],
  // News and closing
  [['Next stop', 'Tease a place along a route', 'news', 'b', '([_] m1:route:5 [t:64:end c.25]1.4)', ['Next stop, [suburb]', 'More in [month]']], 'typed', 7],
  [['Date and corner', 'A date that opens on the slope', 'news', 'c', '(H([n:end]1.3 m:corner)1.5 [<h:40 s c>]@dark)', ['[00]', '[Month]', '[Event name]', '[Time and place]']], 'settle', 6],
  [['Door opens', 'A door opens and says who to call', 'contact', 'd', '(H([t:56:mid]1.2 m:door)1.7 [w].7)', ['The door is open']], 'settle', 6],
  [['Closing logo', 'End any film with the logo', 'contact', 'c', '([_] [t:72:end l]1.6 m1:blades:5)', ['Life, better placed'], 'post'], 'settle', 5, { ending: 'hold' }],
  [['Link post, moving', 'A wide moving post for LinkedIn', 'cover', 'b', 'H([t:48:mid]1.4 m:parcels@lead)', ['What makes land worth sharing'], 'link'], 'settle', 6],
]

export const MOVING: TemplateDef[] = library('social', 'S', 301, entries.map(([entry]) => entry)).map((template, i) => {
  const [, look, seconds = 6, more] = entries[i]
  return { ...template, tags: [...(template.tags ?? []), 'moving'], motion: { look, seconds, pace: 'steady', ending: 'loop', ...more } }
})
