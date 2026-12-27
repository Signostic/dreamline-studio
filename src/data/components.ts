import { COMPANY } from './copy'

/**
 * Ready-made strips that stack down a page, the way sections stack on a website.
 * Each one is a short recipe, so it fits its words and data to whatever height it is given.
 */
export type Component = { id: string; group: ComponentGroup; name: string; about: string; recipe: string; words: string[]; /** Share of an upright page. */ h: number; fill?: string }
export const COMPONENT_GROUPS = ['Headings and copy', 'Colour breaks', 'Always moving', 'Figures', 'Charts', 'Compare', 'Time and steps', 'Photos', 'Quotes and sign-offs', 'Contact', 'Lists and tables'] as const
export type ComponentGroup = (typeof COMPONENT_GROUPS)[number]

type Entry = [id: string, name: string, about: string, recipe: string, h: number, words: string[], fill?: string]
const LINE = '[One sentence. What changed, and what it means.]'
const PARA = '[Two or three sentences. Say one thing plainly, then stop.]'
const SHARES = 'Townhouses: 24\nApartments: 18'
const PLACES = 'Sky Gardens: 112\nTrudgian Street approved: 42\nMenser Street approved: 23\nWeedon Street lots: 6'
const LOTS = 'Lot 1: 760\nLot 2: 1735\nLot 3: 2112\nLot 4: 2206\nLot 5: 2113\nLot 6: 5004'

const ENTRIES: Record<ComponentGroup, Entry[]> = {
  'Headings and copy': [
    ['title', 'Title and opening line', 'A large title with one line under it', '[<t:56 s>:mid]', 24, ['A clear title', 'One line that opens the page.']],
    ['banner', 'Title on colour', 'A strip of colour with one title', '[t:56:mid]', 20, ['Land into addresses'], 'lead'],
    ['beside', 'Heading beside text', 'The heading on the left, the words on the right', 'H[h:32 b1.7]', 20, ['Where this stands', PARA]],
    ['intro', 'Heading, line and text', 'A heading that runs into a paragraph', '[<h:40 s b>:mid]', 28, ['What happened this year', 'One line that sets it up.', PARA]],
    ['two-text', 'Two columns of text', 'A heading over two columns', '[h:32.35 H{b b}]', 28, ['Two sides of it', PARA, PARA]],
    ['three-text', 'Three short columns', 'Three headings, each with a few words', 'H[<h:25 b> <h:25 b> <h:25 b>]', 22, ['Find', LINE, 'Approve', LINE, 'Hand over', LINE]],
    ['icons', 'Three icons with words', 'A small drawing over each heading', 'H[<i:site h:21 b> <i:approval h:21 b> <i:handover h:21 b>]', 26, ['We walk the site', LINE, 'We get it approved', LINE, 'You get the keys', LINE]],
    ['text', 'Text only', 'One block of reading', '[b]', 18, [PARA]],
    ['rule', 'Line and small print', 'A thin line with a note under it', '[k.02 c:end]', 10, ['Drawing, not a survey plan.']],
    ['space', 'Empty space', 'Room for your own copy, photo or drawing', '[_]', 18, []],
  ],
  'Colour breaks': [
    ['coral-line', 'Coral, one line', 'The one thing not to miss', '[t:56:mid]', 20, ['Doors open Saturday'], 'coral'],
    ['lamp-line', 'Lamp, one line', 'Good news across the page', '[t:56:mid]', 20, ['The lights are on'], 'lamp'],
    ['coral-call', 'Coral call to action', 'One line and how to reach us', 'H[<h:40 s>1.6:mid w:end:right]', 20, ['Talk to a person', 'Call and you talk to Ben.'], 'coral'],
    ['lamp-figures', 'Figures on Lamp', 'Three figures on a bright strip', 'H[<n:96 c> <n:96 c> <n:96 c>]', 20, ['112', 'Apartments', '42', 'Homes approved', '6', 'Lots'], 'lamp'],
    ['coral-figure', 'One figure on Coral', 'A date, a count or days to go', 'H[n:160:mid <h:32 b>:mid]', 24, ['[00]', 'days to go', LINE], 'coral'],
    ['lamp-quote', 'Quote on Lamp', 'Kind words on a bright ground', '[<q:40 c>:mid]', 24, ['[One sentence, in their own words.]', '[Name, and who they are]'], 'lamp'],
    ['photo-coral', 'Photo beside Coral', 'A photo with one bright panel', 'H(p1.4 [<h:40 s>:end]@coral)', 32, ['Last look inside', '[Date], [time] and [address]']],
    ['photo-lamp', 'Lamp beside a photo', 'A bright panel, then a photo', 'H([<h:40 s>:end]@lamp p1.4)', 32, ['Dinner is on the balcony', '[Place]']],
    ['coral-lamp', 'Coral and Lamp', 'Two bright halves, side by side', 'H([h:40:end]@coral [h:40:end]@lamp)', 24, ['Before', 'After']],
    ['colour-bar', 'Three colours', 'A thin band of brand colours', 'H([_]3@lead [_]@coral [_]@lamp)', 6, []],
    ['skyline-coral', 'Skyline on Coral', 'A line beside a drawing', 'H([h:40:mid] m1.4:skyline)', 26, ['Have a first look'], 'coral'],
    ['terraces-lamp', 'Homes on Lamp', 'A drawing beside a line', 'H(m1.4:terraces [h:40:mid])', 26, ['Someone is home'], 'lamp'],
  ],
  'Always moving': [
    ['live-rotate', 'Changing word', 'The line stays and the ending changes', '[d:rotate]', 24, ['A place to\ngrow up\nput down roots\ncook for ten']],
    ['live-finder', 'One word in focus', 'A frame moves from word to word', '[d:finder]', 22, ['Look north before you look at the kitchen'], 'coral'],
    ['live-passing', 'Passing lines', 'Two lines cross the page', '(d:passing)', 18, ['Land into addresses\nDreamline Developments'], 'lamp'],
    ['live-loop', 'Line on a curve', 'Words that run along a bend', '(d:loop)', 26, ['Come and see where it goes'], 'lead'],
    ['live-ring', 'Ring of words', 'Words that turn around the logo window', 'H[d:ring <h:40 s>1.4:mid]', 26, ['Land into addresses', 'Another one approved', '[Address], [suburb]']],
    ['live-tank', 'Filling squares', 'How far along, as water in a square', 'H[<h:32 s>:mid d1.5:tank]', 26, ['Going, going', LINE, '[Homes sold]: 72\n[Homes left]: 28']],
    ['live-dial', 'Dials', 'A dial for each stage', 'H[<h:32 s>:mid d1.5:dial]', 26, ['Where things are up to', LINE, '[Stage 1]: 80\n[Stage 2]: 35']],
    ['live-silk', 'Silk band', 'Soft folds beside a line', 'H(m:silk [h:40:mid]1.3)', 24, ['Something new is coming'], 'coral'],
    ['live-sun', 'Dotted sun', 'A sun made of dots beside a line', 'H([h:40:mid]1.2 m:sun)', 26, ['Up before the birds'], 'lamp'],
    ['live-beams', 'Beams', 'A band of slanted light', '(m:beams)', 12, [], 'lead'],
    ['live-swell', 'Swell', 'A band that rolls like water', '(m:swell)', 12, [], 'lamp'],
    ['live-rows', 'Sliding windows', 'A band of windows that pass each other', '(m:rows)', 16, [], 'coral'],
    ['live-meter', 'City meter', 'Towers that rise and fall', '(m:meter)', 16, [], 'dark'],
    ['live-net', 'Joined points', 'A line beside points that drift', 'H([h:40:mid]1.2 m:net)', 24, ['It takes a street']],
  ],
  Figures: [
    ['one-figure', 'One large figure', 'A figure beside what it means', 'H[n:160:mid b:mid]', 24, ['112', 'Apartments at Sky Gardens, in two towers.']],
    ['two-figures', 'Two figures', 'Two side by side', 'H[<n:96 c> <n:96 c>]', 22, ['112', 'Apartments at Sky Gardens', '2', 'Towers']],
    ['three-figures', 'Three figures', 'The first one leads', 'H[<n:96@lead c> <n:96 c> <n:96 c>]', 20, ['112', 'Apartments at Sky Gardens', '42', 'Homes approved at Trudgian Street', '6', 'Lots at Weedon Street']],
    ['four-figures', 'Four figures', 'A row of four', 'H[<n:64@lead c> <n:64 c> <n:64 c> <n:64 c>]', 18, ['112', 'Apartments', '2', 'Towers', '42', 'Homes approved', '6', 'Lots']],
    ['figure-strip', 'Figures on colour', 'Three figures on a strip of colour', 'H[<n:96 c> <n:96 c> <n:96 c>]', 20, ['112', 'Apartments', '42', 'Homes approved', '6', 'Lots'], 'lead'],
    ['figure-rows', 'Figures down the page', 'Each figure with a sentence beside it', '[H{n:64:mid b1.8:mid} k.01 H{n:64:mid b1.8:mid} k.01 H{n:64:mid b1.8:mid}]', 36, ['112', LINE, '42', LINE, '6', LINE]],
    ['facts', 'Fact grid', 'Figures you can edit as a list', '[d:facts]', 24, ['Apartments at Sky Gardens: 112\nTowers: 2\nLots at Weedon Street: 6']],
  ],
  Charts: [
    ['bars', 'Bars', 'Bars across, with a figure at the end of each', '[d:bars]', 30, [PLACES]],
    ['bars-title', 'Bars with a heading', 'A heading and a line, then the bars', '[<h:32 b> d1.7:bars]', 42, ['Homes and lots by address', 'Developed and approved.', PLACES]],
    ['bars-beside', 'Bars beside words', 'Words on the left, bars on the right', 'H[<h:32 b> d1.7:bars]', 30, ['Homes and lots by address', LINE, PLACES]],
    ['columns', 'Columns', 'Columns up the page', '[h:25.2 d:columns]', 34, ['Lot sizes at Weedon Street, in square metres', LOTS]],
    ['line', 'Line', 'A line over time', '[h:25.2 d:line]', 34, ['[What the line shows]', 'Example 1: 2\nExample 2: 5\nExample 3: 4\nExample 4: 8']],
    ['share', 'Shares, stacked', 'Parts of a whole, one above another', 'H[<h:32 b> d1.4:share]', 34, ['The mix', LINE, SHARES]],
    ['split', 'One bar, split', 'Parts of a whole in one bar', '[h:25.4 d:split]', 26, ['The mix', SHARES]],
    ['areas', 'Areas to scale', 'Blocks drawn to their true size', '[h:25.2 d:areas]', 36, ['Six lots, drawn to scale', LOTS]],
    ['levels', 'Progress levels', 'How far along each part is', '[h:25.3 d:levels]', 30, ['Where each trade is up to', '[Trade 1]: 80\n[Trade 2]: 45\n[Trade 3]: 10']],
    ['lights', 'Lights on, a count', 'A window for every home, some lit', 'H[<h:32 b>:mid d1.4:lights]', 28, ['Lots still open', LINE, 'Lots shown: 1\nLots in all: 6']],
    ['two-charts', 'Two charts', 'Side by side, each with a heading', 'H[{h:21.2 d:bars} {h:21.2 d:columns}]', 36, ['By address', PLACES, 'By lot', LOTS]],
  ],
  Compare: [
    ['compare', 'Side by side table', 'Options across, questions down', '[d:compare]', 30, ['| Sell now | Share it\nTime | [Months] | [Months]\nYour part | Sign once | Stay involved\nWhat you get | [Amount] | [Share]']],
    ['two-panels', 'Two panels', 'Two choices, one in the lead', '(H([<h:32 b>] [<h:32 b>]@lead))', 26, ['Sell it now', LINE, 'Develop it with us', LINE]],
    ['before-after', 'Before and after figures', 'Two lines from then to now', 'H[<h:32 b> d1.3:slope]', 30, ['One block, six lots', LINE, 'Lots | 1 | 6\n[Measure] | 3 | 4']],
    ['photo-pair', 'Two photos compared', 'A photo each, with a caption under it', 'H[{p c.16} {p c.16}]', 34, ['Then', 'Now']],
    ['myth', 'You may have heard', 'A common mistake beside what is true', '(H([<c h:32>]@quiet [<c h:32>]@dark))', 24, ['You may have heard', 'You have to sell the whole block', 'What is true', 'You can sell part and stay']],
  ],
  'Time and steps': [
    ['timeline', 'Milestones across', 'Dates along a line', '[d:timeline]', 22, ['[Date]: We walk the site\n[Date]: Plans go to council\n[Date]: Work starts\n[Date]: Keys']],
    ['timeline-title', 'Milestones with a heading', 'A heading over the dates', '[h:32.45 d:timeline]', 30, ['What happens, and when', '[Date]: We walk the site\n[Date]: Plans go to council\n[Date]: Work starts\n[Date]: Keys']],
    ['steps', 'Steps in order', 'Numbered steps with a few words each', '[d:steps]', 22, ['We look: We walk the block and read the plans\nWe talk: You hear what it could be\nYou choose: Sell, wait or share']],
    ['programme', 'Programme', 'Bars for each stage, in months', '[h:25.25 d:gantt]', 36, ['The programme', 'Site and suburb: 1-3\nApproval: 3-8\nDelivery: 8-18\nKeys: 18-19']],
    ['agenda', 'Agenda', 'Times and what happens', '[h:32.35 d:agenda]', 28, ['On the day', '[Time]: Doors open\n[Time]: A walk through the plans\n[Time]: Questions']],
  ],
  Photos: [
    ['bento', 'Tiles of different sizes', 'Photos, a figure and a line in one block', 'H{p1.5 ({[h:32:end]@coral [<n:96 c>:mid]@lamp}1.2) (p [s:mid].7@lead)}', 38, ['Come and look', '112', 'Apartments', 'Sky Gardens, Upper Mount Gravatt']],
    ['masonry', 'Photos at different heights', 'Three columns that do not line up', 'H{{p1.6 p} {p p1.6} {p1.3 p1.3}}', 40, []],
    ['photo-fan', 'One wide, three small', 'A photo that opens beside its slices', 'H{p3 p.8 p.8 p.8}', 26, []],
    ['photo', 'Photo, edge to edge', 'One photo across the page', '(p)', 34, []],
    ['photo-words', 'Photo beside words', 'A photo on the left, words on the right', 'H(p1.2 [<h:32 b>:mid])', 32, ['Sky Gardens', PARA]],
    ['words-photo', 'Words beside a photo', 'Words on the left, a photo on the right', 'H([<h:32 b>:mid] p1.2)', 32, ['Sky Gardens', PARA]],
    ['photo-three', 'Three photos', 'Three across, with even gaps', 'H[p p p]', 24, []],
    ['photo-captions', 'Photos with captions', 'Three photos, each with a line under it', 'H[{p c.2} {p c.2} {p c.2}]', 28, ['[Caption]', '[Caption]', '[Caption]']],
    ['photo-window', 'Photo in the logo window', 'A photo cut to the shape of the logo', 'H[p1.1:window <h:32 b>:mid]', 32, ['Light where you live', PARA]],
    ['photo-colour', 'Photo and colour', 'A photo with a title on colour beside it', 'H(p1.3 [h:40:mid]@lead)', 28, ['Homes that suit the street']],
  ],
  'Quotes and sign-offs': [
    ['quote', 'Quote', 'Large words with a name under them', '[<q:40 c>:mid]', 24, ['[One sentence, in their own words.]', '[Name, and who they are]']],
    ['quote-colour', 'Quote on colour', 'The same, on a dark strip', '[<q:40 c>:mid]', 24, ['[One sentence, in their own words.]', '[Name, and who they are]'], 'dark'],
    ['sign', 'Sign-off', 'A name with the job title under it', '[<k h:25 s:18>:end]', 14, ['Ben Ferris', 'Director']],
    ['sign-line', 'Sign-off with a last line', 'A closing line, then the name and title', 'H[b1.6:end <h:25 s:18>:end]', 18, ['Call and you talk to Ben.', 'Ben Ferris', 'Director']],
    ['sign-two', 'Two people sign', 'Two names, each with a title', 'H[<k h:25 s:18>:end <k h:25 s:18>:end]', 16, ['Ben Ferris', 'Director', '[Name]', '[Job title]']],
    ['people', 'People', 'Who is who, with a mark for each', '[d:people]', 28, ['Ben Ferris: Director\n[Name]: [Role]\n[Name]: [Role]']],
  ],
  Contact: [
    ['call', 'Call to action', 'One line and how to reach us, on colour', '[<h:40 s w>:mid]', 24, ['Have a block in mind?', 'We will tell you plainly what it could be.'], 'lead'],
    ['contact', 'Logo and contact', 'A quiet strip for the foot of a page', 'H[l:end w:end:right]', 12, []],
    ['qr', 'Words with a QR code', 'Point a phone at it', 'H[<h:32 b>2:mid r]', 20, ['See the plans', 'Point your phone here.']],
  ],
  'Lists and tables': [
    ['table', 'Table', 'Rows and columns, with a heading row', '[h:25.25 d:table]', 32, ['Lots at Weedon Street', 'Lot | Area\nLot 1 | 760 sqm\nLot 2 | 1,735 sqm\nLot 3 | 2,112 sqm']],
    ['checks', 'Checklist', 'Done, under way and to come', '[h:32.35 d:checks]', 26, ['Where things stand', 'Title search: done\nSite walk: under way\nCouncil meeting: to come']],
    ['list', 'Window list', 'Points with the logo window beside them', '[h:32.35 d:list]', 32, ['What is close by', 'Shops: A short walk away\nParks: Room to run\nBuses: At the end of the street']],
    ['prices', 'Price list', 'What, and how much', '[h:32.35 d:prices]', 26, ['Prices', 'One bedroom: [Price]\nTwo bedroom: [Price]\nThree bedroom: [Price]']],
    ['status', 'Status table', 'On track, watch or action', '[h:32.35 d:status]', 26, ['This month', 'Programme: On track\nCost: Watch\nApprovals: Action']],
    ['contents', 'Contents', 'Headings with page numbers', '[h:32.35 d:contents]', 28, ['In this report', 'The year in short: 02\nWhere we work: 04\nWhat comes next: 08']],
    ['questions', 'Questions', 'Each question with its answer', '[d:questions]', 28, ['Do I have to sell?: No. You can wait, or share\nWill you tell me what it is worth?: We show you the working']],
    ['minutes', 'Minutes on foot', 'How far to walk', 'H[<h:32 b> d1.4:minutes]', 26, ['A short walk', LINE, '[Station]: 4\n[Shops]: 7\n[Park]: 9']],
  ],
}

export const COMPONENTS: Component[] = COMPONENT_GROUPS.flatMap((group) =>
  ENTRIES[group].map(([id, name, about, recipe, h, words, fill]) => ({ id, group, name, about, recipe, h, words, fill })),
)

/** Words that every component shares, such as the contact lines. */
export const SHARED_WORDS: Record<string, string> = { w: `${COMPANY.email}\n${COMPANY.website}`, x: COMPANY.name, r: `https://${COMPANY.website}` }
