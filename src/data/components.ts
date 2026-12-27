import { COMPANY } from './copy'

/**
 * Ready-made strips that stack down a page, the way sections stack on a website.
 * Each one is a short recipe, so it fits its words and data to whatever height it is given.
 */
export type Component = { id: string; group: ComponentGroup; name: string; about: string; recipe: string; words: string[]; /** Share of an upright page. */ h: number; fill?: string }
export const COMPONENT_GROUPS = ['Headings and copy', 'Figures', 'Charts', 'Compare', 'Time and steps', 'Photos', 'Quotes and sign-offs', 'Contact', 'Lists and tables'] as const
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
