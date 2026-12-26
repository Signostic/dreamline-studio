import { library, type Entry } from './build'

const LOTS = 'Lot 1: 760\nLot 2: 1735\nLot 3: 2112\nLot 4: 2206\nLot 5: 2113\nLot 6: 5004'
const APPROVED = 'Sky Gardens: 112\nTrudgian Street: 42\nMenser Street: 23\nWeedon Street: 6'
const OWN = '[Example figures. Put in your own, with their source and date]'

const entries: Entry[] = [
  // Covers
  ['Report cover, storeys', 'Open the annual report', 'cover', 'c', '([t s.35]1 m1.4:storeys [x].25)', ['The year in plain words', 'Annual report, [year]']],
  ['Report cover, towers', 'Open the report with two towers', 'cover', 'b', 'H([t:end s.4 x.15]1.2 m:towers)', ['Made to outlast us', 'Annual report, [year]']],
  ['Report cover, year', 'Open with the year as the picture', 'cover', 'd', '[n:300:end n:300 s.3 x.15]', ['20', '[00]', 'Annual report']],
  ['Report cover, photo and band', 'Open with a place and a colour band', 'cover', 'w', '(p2 H([t:mid]1.6@lead [s x:end]))', ['What we said, what we did', 'Annual report, [year]'], 'report', 'front'],
  ['Report cover, parcels', 'Open a land or half-year report', 'cover', 'k', '([t s.35 x.2]1 m1.2:parcels)', ['Ground covered', 'Half-year report, [month and year]']],
  ['Report cover, lights', 'Open with a wall of lit windows', 'cover', 'b', '(m1.8:lights [t s.35 x.2]1)', ['Who is home', 'Annual report, [year]']],
  ['Report cover, type only', 'A cover with words and space', 'cover', 'p', '[t _2 k.02 H{s x}.3]', ['We said we would, so here it is', 'Annual report, [year]']],
  ['Report cover, photo window', 'A cover with one framed view', 'cover', 'm', '[p2:slant t.8:end s.25 x.15]', ['The long view', 'Annual report, [year]'], 'report', 'aerial'],
  // Chapter openers
  ['Chapter, colour and line', 'Start a chapter with one line', 'cover', 'c', '[_1.4 t1:end s.5]', ['Where the money went', 'What came in, what went out and what is left.']],
  ['Chapter, photo half', 'Start a chapter with a photo', 'cover', 'b', 'H(p1.2 [t:end s.5])', ['Places', 'Four sites, told plainly.']],
  ['Chapter, contours', 'Start a chapter on land', 'cover', 'd', '(m1.5:contours [t s.5]1)', ['Land', 'What we looked at, and why we said no to most of it.']],
  ['Chapter, corner', 'Start a chapter on projects', 'cover', 'w', '(H([t]1 m:corner)1.6 [s].7@quiet)', ['Projects', 'What stands, what is approved and what comes next.']],
  ['Chapter, horizon', 'Start a chapter on the year ahead', 'cover', 'b', '([t s.4]1 m1:horizon)', ['The year ahead', 'Three things we will do, and how you can check.']],
  ['Chapter, big word', 'Start a chapter with one large word', 'cover', 'k', '[n1:200:end k.01 s.6]', ['Risk', 'What could go wrong, who watches it, and what we do first.']],
  ['Chapter, window and list', 'Start a chapter and show what is in it', 'list', 'p', '(H([t:end]1.3 m:window)1.2 [d:contents]1)', ['People', 'The team: 22\nSafety: 24\nPay: 26']],
  ['Chapter, blades', 'Start a chapter on governance', 'cover', 's', 'H(m.7:blades [t:mid s.5]1.4)', ['How decisions get made', 'Who signs, who checks and who can say stop.']],
  // Contents and summaries
  ['Contents, wide figures', 'What is in the report', 'list', 'w', '[t:48.5 d2.4:contents]', ['Contents', 'From the director: 3\nThe year in figures: 5\nPlaces: 8\nMoney: 14\nPeople: 20\nRisk: 24\nThe year ahead: 28']],
  ['Contents with a photo', 'What is in the report, with a view', 'list', 'p', '(p1 [t:40.4 d1.4:contents]1.6)', ['Inside', 'From the director: 3\nThe year in figures: 5\nPlaces: 8\nMoney: 14\nPeople: 20'], 'report', 'aerial'],
  ['Summary on one page', 'The whole report for a busy reader', 'list', 'p', '[t:40.5 H{{h:25.3 b} {h:25.3 b}}1 k.02 H{{h:25.3 b} {h:25.3 b}}1]', ['If you only read one page', 'What we did', '[Two sentences.]', 'What it cost', '[Two sentences.]', 'What went wrong', '[Two sentences.]', 'What is next', '[Two sentences.]']],
  ['Said and did', 'Hold last year’s promises up to the light', 'table', 'w', '[t:40.5 d2.4:status c.15]', ['What we said, and what happened', '[Promise from last year]: Done\n[Promise from last year]: Done\n[Promise from last year]: Watch\n[Promise from last year]: Action\n[Promise from last year]: Done', 'Watch means late. Action means we need to change something.']],
  ['Three points', 'Three things to take away', 'list', 'c', '[t:48.7 d2.4:steps]', ['Three things to remember', '[First point]: [Evidence in one line]\n[Second point]: [Evidence in one line]\n[Third point]: [Evidence in one line]']],
  ['Headline and proof', 'One claim with its evidence beside it', 'chart', 'p', 'H([t:40:end s.6]@lead [d:bars c.15]1.5)', ['Four places, and what each one holds', 'Apartments, homes and lots, by address.', APPROVED, 'Sky Gardens developed. Trudgian Street and Menser Street approved, sites then sold. Weedon Street subdivided.']],
  // Letters
  ['Director’s letter, wide', 'A letter with room to breathe', 'words', 'w', '[t:48.7 H{_ {s.4 b2 h:21.15 c.15}2.6}3]', ['To everyone who took our calls', '[Start with what went well, in one sentence.]', '[Four short paragraphs. Say what went wrong too, and what you changed because of it.]', 'Ben Ferris', 'Director']],
  ['Director’s letter, portrait', 'A letter beside a portrait', 'words', 'p', 'H((p1.2 m.8:storeys).8 [t:32.5 b2.4 h:21.15 c.15]1.8)', ['What this year taught us', '[Four short paragraphs.]', 'Ben Ferris', 'Director']],
  ['Director’s letter, line first', 'A letter that opens on one line', 'words', 'k', '([t:mid]1@lead [H{b b}2 c.2]1.6)', ['We were late once, and we said so', '[First column.]', '[Second column.]', 'Ben Ferris, Director']],
  ['Essay with side notes', 'A long read with notes in the margin', 'words', 'w', '[t:40.45 H{{s.4 b2}2.2 {c c c}.8}2.6]', ['Why small sites matter', '[Your opening line.]', '[Your essay.]', '[Side note]', '[Side note]', '[Side note]']],
  ['Essay, three columns', 'A long read across a wide page', 'words', 'p', '[t:48.6 k.01 H{b b b}2.4]', ['The case for the corner block', '[First column.]', '[Second column.]', '[Third column.]'], 'reportwide'],
  ['Essay and chart', 'A read with one chart inside it', 'chart', 'w', '[t:40.45 H{b2 {h:21.2 d1.6:columns c.2}2.2}2.6]', ['What six lots look like in numbers', '[Three paragraphs that explain the chart, starting with what it shows.]', 'Lot sizes at Weedon Street', LOTS, 'Square metres. A land subdivision.']],
  ['Quiet statement', 'One line with a page to itself', 'words', 'd', '[_1.6 t:56 _1 c.15]', ['A date is a promise with a number on it', 'From our rules for ourselves']],
  ['Statement and photo', 'One line over a place', 'words', 'b', '([t:48:mid]1 p1.4)', ['Good places are mostly patience'], 'report', 'aerial'],
  // Figures
  ['Year in figures', 'Six figures with one that leads', 'figure', 'p', '[t:40.4 d2.4:facts c.12]', ['The year in figures', 'Sky Gardens apartments: 112\nHomes approved at Trudgian Street: 42\nLots approved at Menser Street: 23\nLots at Weedon Street: 6\n[Label]: [00]\n[Label]: [00]', 'Developed, approved and subdivided work is counted apart.']],
  ['One figure, one reason', 'A number and why it matters', 'figure', 'c', '[n2:end s.5 b.7]', ['42', 'homes approved at 1 Trudgian Street, Sunnybank', 'Approval secured by Dreamline Developments for 24 townhouses and 18 apartments. The site was then sold.']],
  ['Figure and photo', 'A number beside its place', 'figure', 'b', 'H([n:end s.4 b.4]1.1 p)', ['112', 'apartments', 'Sky Gardens, 1 to 5 Cremin Street, Upper Mount Gravatt.'], 'report', 'front'],
  ['Figure ladder', 'Four figures, one under another', 'figure', 'k', '[t:40.4 d2.6:prices]', ['From smallest to largest', 'Lots at Weedon Street: 6\nLots approved at Menser Street: 23\nHomes approved at Trudgian Street: 42\nApartments at Sky Gardens: 112']],
  ['Two figures, compared', 'This year against last year', 'compare', 'w', '([t:40].5 H([c.2 n:end b.35]@quiet [c.2 n:end b.35]@lead)2 [b].5)', ['[What changed]', '[Last year]', '[00]', '[Unit]', '[This year]', '[00]', '[Unit]', '[Why it changed, in one sentence.]']],
  ['Figure over lights', 'A count you can see', 'figure', 'b', '([n1:end s.3] m1.3:lights)', ['112', 'homes at Sky Gardens, one window each']],
  ['Dashboard page', 'A figure, a chart and a status list', 'chart', 'w', '[t:40.35 H{{n:end b.3} {h:21.2 d2:columns}1.6}1.3 k.01 {h:21.15 d1.4:status}1.2 c.1]', ['[Month] at a glance', '[00]', '[What this counts]', '[Measure by month]', '[Jan]: 3\n[Feb]: 5\n[Mar]: 4\n[Apr]: 7', 'Where things stand', '[Project]: Done\n[Project]: Watch\n[Project]: Action', OWN]],
  // Charts
  ['Bars, full page', 'Rank a set of numbers', 'chart', 'w', '[t:40.45 d2.6:bars c.15]', ['Sky Gardens is our largest place so far', APPROVED, 'Apartments, homes and lots. Trudgian Street and Menser Street were approved, then sold.']],
  ['Columns, full page', 'Show size across a set', 'chart', 'p', '[t:40.45 d2.6:columns c.15]', ['Lot 6 is more than a third of the land', LOTS, 'Square metres. Weedon Street, Mansfield, a land subdivision. 13,930 sqm in all.']],
  ['Line, full page', 'Show change over time', 'chart', 'w', '[t:40.45 d2.4:line b.4 c.12]', ['[What the line shows]', '[Year 1]: 12\n[Year 2]: 18\n[Year 3]: 15\n[Year 4]: 24\n[Year 5]: 31', '[Say what happened at the dip, and why it came back.]', OWN]],
  ['Share bar page', 'Show parts of one whole', 'chart', 'k', '[t:40.5 d1.2:split b.6 c.15]', ['More townhouses than apartments', 'Townhouses: 24\nApartments: 18', '1 Trudgian Street was approved for 42 homes, a little over half of them townhouses with four bedrooms.', 'Approval secured by Dreamline Developments, site then sold.']],
  ['Areas page', 'Show land at its true share', 'chart', 'b', '[t:40.45 d2.6:areas c.15]', ['One block, drawn at its true shares', LOTS, 'Square metres, Weedon Street, Mansfield.']],
  ['Counted windows page', 'Count things one by one', 'chart', 'w', '[t:40.45 d2.4:lights c.15]', ['One window, one home', 'Townhouses: 24\nAll homes: 42', 'Lit windows are townhouses. 1 Trudgian Street, Sunnybank. Approval secured, site then sold.']],
  ['Levels page', 'Show how full or finished things are', 'chart', 'p', '[t:40.45 d2.4:levels c.15]', ['How far along each stage is', '[Design]: 100\n[Approval]: 80\n[Works]: 35\n[Handover]: 0', OWN]],
  ['Before and after page', 'Show two points in time', 'chart', 'w', 'H([t:40:end b.6]1 [d:slope c.12]1.4@quiet)', ['One became six', 'The block at Weedon Street, before and after the subdivision.', 'Lots | 1 | 6', 'Weedon Street, Mansfield.']],
  ['Two charts', 'Set two charts side by side', 'chart', 'p', '[t:40.4 H{{h:21.2 d2:columns c.2} {h:21.2 d2:bars c.2}}2.4]', ['Two ways to look at the same work', 'Lots at Weedon Street', LOTS, 'Square metres', 'Homes and lots by place', APPROVED, 'Counted in [month]']],
  ['Chart with takeaways', 'A chart and what to make of it', 'chart', 'b', '([t:40.4 d2:bars]2 [d:list].8@lead)', ['[What the chart shows]', '[Label]: 48\n[Label]: 36\n[Label]: 21\n[Label]: 12', '[What it means]\n[What we will do about it]\n[Who is responsible]']],
  ['Priorities grid', 'Sort what matters by effort and effect', 'chart', 'w', '[t:40.4 d2.6:quadrant c.12]', ['What to do first', '[Task]: 20, 80\n[Task]: 70, 85\n[Task]: 35, 30\n[Task]: 80, 25', 'Across is effort. Up is how much it helps.']],
  // Money
  ['Income and costs', 'The main money table', 'table', 'w', '[t:40.4 d2.6:table b.4]', ['Money in, money out', '$ thousands | [This year] | [Last year]\nIncome | [0] | [0]\nCost of land | [0] | [0]\nCost of works | [0] | [0]\nPeople | [0] | [0]\nWhat is left | [0] | [0]', '[One sentence on the biggest change.]']],
  ['What we own and owe', 'A simple balance page', 'table', 'p', '[t:40.4 H{{h:25.25 d2:prices} {h:25.25 d2:prices}}2 n.8:end c.2]', ['What we own, what we owe', 'Own', '[Cash]: [0]\n[Land]: [0]\n[Work under way]: [0]', 'Owe', '[Bank]: [0]\n[Suppliers]: [0]\n[Tax]: [0]', '[$0]', '[The difference, and what it means]']],
  ['Where each dollar went', 'Split a dollar into its parts', 'chart', 'c', '[t:48.6 d1.4:split s.5 c.12]', ['Where each dollar went', '[Land]: 34\n[Works]: 48\n[People]: 10\n[Fees]: 8', '[Name the biggest part and why.]', OWN]],
  ['Budget and actual', 'Compare a plan with what happened', 'table', 'w', '[t:40.4 d2.2:table d1:bars c.12]', ['Planned against spent', 'Item | Planned | Spent | Difference\n[Item] | [0] | [0] | [0]\n[Item] | [0] | [0] | [0]\n[Item] | [0] | [0] | [0]\nTotal | [0] | [0] | [0]', '[Item]: 12\n[Item]: 7\n[Item]: 3', OWN]],
  ['Loans and lenders', 'State what is borrowed, from whom', 'table', 'p', 'H([t:40 b]@quiet [d:table]1.8)', ['What we have borrowed', '[How much, on what terms, and when it is due back.]', 'Lender | Amount | Due\n[Lender] | [0] | [Date]\n[Lender] | [0] | [Date]\n[Lender] | [0] | [Date]'], 'reportwide'],
  ['Cost figure page', 'One cost, explained', 'figure', 'k', '[c.15 n1.6:end k.01 H{b b}1]', ['[What was spent]', '[$00]', '[What it bought.]', '[What we would do differently.]']],
  // Projects
  ['Project, photo and table', 'One project with its facts', 'place', 'w', '(p1.2 [t:40 H{b1.1 d1.4:prices}2]1.4)', ['Sky Gardens', '112 apartments in two towers, developed by Dreamline Developments.', 'Address: 1 to 5 Cremin Street\nSuburb: Upper Mount Gravatt\nApartments: 112\nTowers: 2'], 'report', 'front'],
  ['Project, land page', 'One subdivision with its lots', 'place', 'p', '[t:40.4 H{m:divide d:columns}1.6 b.4 c.12]', ['Weedon Street, one block into six', LOTS, 'A land subdivision in Mansfield, developed by Dreamline Developments.', 'Lot sizes in square metres. Drawing, not a survey plan.']],
  ['Project, approval page', 'One approval, told exactly', 'place', 'b', 'H([t:end b.6]1.1 [d:facts]@lead)', ['1 Trudgian Street', 'Approval secured by Dreamline Developments for 42 homes in Sunnybank. The site was then sold.', 'Townhouses: 24\nApartments: 18\nSquare metres: 8,910']],
  ['Project, approval by others', 'State who secured an approval', 'place', 'k', '(m1:street [t:40 b.6 d1:facts]1.7)', ['58 Menser Street', 'Approval secured for 23 lots in Calamvale by Menser Projects, led by our director. The site was then sold.', 'Lots approved: 23\nSquare metres: 14,455']],
  ['Projects table', 'Every project in one table', 'table', 'w', '[t:40.4 d2.4:table c.15]', ['Four places, four different jobs', 'Place | Suburb | Count | Status\nSky Gardens | Upper Mount Gravatt | 112 apartments | Developed\nWeedon Street | Mansfield | 6 lots | Subdivided\nTrudgian Street | Sunnybank | 42 homes | Approved, then sold\nMenser Street | Calamvale | 23 lots | Approved, then sold', 'Menser Street approval secured by Menser Projects, led by our director.'], 'reportwide'],
  ['Project photo page', 'One photo that proves the point', 'photo', 'b', 'O(p {_5 H{<h c>@plain _}1})', ['Sky Gardens, from Cremin Street', 'Photographed at dusk'], 'report', 'front'],
  ['Project progress', 'Stages done, under way and to come', 'timeline', 'p', '(m.8:progress [t:40 d2:checks]2)', ['Two stages done, one under way', '[Design]: done\n[Approval]: done\n[Works]: under way\n[Handover]: to come']],
  ['Four photos, four places', 'A visual index of projects', 'photo', 'w', '[t:40.35 H{{p2 c.4} {p2 c.4}}1.6 H{{p2 c.4} {p2 c.4}}1.6]', ['Sky Gardens, inside and out', 'Living room', 'Balcony', 'Kitchen', 'Entry'], 'report', 'living,balcony,kitchen,entry'],
  // Time
  ['Year timeline', 'The year, month by month', 'timeline', 'w', '[t:40.4 d2.8:timeline]', ['The year as it happened', '[Month]: [What happened]\n[Month]: [What happened]\n[Month]: [What happened]\n[Month]: [What happened]\n[Month]: [What happened]\n[Month]: [What happened]']],
  ['Programme page', 'Every stage against the calendar', 'timeline', 'p', '[t:40.4 d2.6:gantt c.15]', ['Who is busy, and when', '[Design]: 1-4\n[Approval]: 3-9\n[Civil works]: 9-14\n[Homes]: 13-24\n[Handover]: 24-26', 'Months from [date]. If a date moves, you hear it from us first.']],
  ['Year ahead', 'What will happen next, and when', 'timeline', 'd', '([t s.4]1 [d:agenda]1.3@lead)', ['What we will do next year', 'Check us on these.', '[Quarter 1]: [Promise]\n[Quarter 2]: [Promise]\n[Quarter 3]: [Promise]\n[Quarter 4]: [Promise]']],
  ['From start to now', 'How the company got here', 'timeline', 'k', '(m.7:route [t:40.5 d2:timeline]2.2)', ['Since 2016', '2016: Dreamline Developments starts\n[Year]: [Milestone]\n[Year]: [Milestone]\n[Year]: [Milestone]']],
  // People
  ['Team grid', 'Everyone, on one page', 'people', 'p', '[t:40.35 d2.8:people]', ['Everyone you might talk to', 'Ben Ferris: Director\n[Name]: [Role]\n[Name]: [Role]\n[Name]: [Role]\n[Name]: [Role]\n[Name]: [Role]\n[Name]: [Role]\n[Name]: [Role]']],
  ['Profile and quote', 'One person in their own words', 'people', 'b', 'H(p.9 [q:32:end h:21.2 c.15]1.3)', ['“[What they said, word for word, with permission]”', '[Name]', '[Role]']],
  ['Who decides what', 'Show who signs off which decisions', 'table', 'w', '[t:40.4 d2.4:table c.12]', ['Who signs what', 'Decision | Suggests | Checks | Signs\n[Buy land] | [Role] | [Role] | [Role]\n[Choose a builder] | [Role] | [Role] | [Role]\n[Change a price] | [Role] | [Role] | [Role]\n[Move a date] | [Role] | [Role] | [Role]', '[When this was last checked]']],
  ['Partners page', 'Name who you worked with', 'people', 'k', '[t:40.5 H{h:25 h:25 h:25}.7 H{h:25 h:25 h:25}.7 b.4]', ['We did not do this alone', '[Partner]', '[Partner]', '[Partner]', '[Partner]', '[Partner]', '[Partner]', '[One sentence of thanks.]']],
  ['Safety page', 'Report on safety without varnish', 'figure', 's', '(H([n:end b.4] m:progress)1.3 [t:40.5 b]1)', ['[00]', '[Days, or incidents. Say which]', 'Everyone went home', '[What happened, what we changed, and who checks.]']],
  // Risk and rules
  ['Risk table', 'Name each risk, its owner and the next step', 'table', 'w', '[t:40.4 d2.8:table]', ['What could go wrong', 'Risk | How likely | Owner | First step\n[Rates go up] | [Likely] | [Name] | [Step]\n[Approval runs late] | [Possible] | [Name] | [Step]\n[Builder leaves] | [Unlikely] | [Name] | [Step]\n[Costs go up] | [Likely] | [Name] | [Step]']],
  ['Risk map', 'Place each risk by chance and harm', 'chart', 'p', 'H([t:40 b]@quiet [d:quadrant]1.9)', ['Which ones keep us up at night', '[Across is how likely. Up is how much it would hurt.]', '[Rates]: 75, 55\n[Approval]: 55, 75\n[Builder]: 25, 85\n[Weather]: 60, 25'], 'reportwide'],
  ['One risk, in full', 'Explain one risk properly', 'words', 'b', '([t:mid]1.2@urgent [H{{h:21.25 b} {h:21.25 b}}]1.3)', ['[The risk, in plain words]', 'What we are doing', '[Two sentences.]', 'How you will know', '[Two sentences.]']],
  ['Promises page', 'Set out what you can be held to', 'list', 'c', '[t:48.6 d2.4:checks]', ['Hold us to these', '[Promise with a date]\n[Promise with a number]\n[Promise with a name]\n[Promise with a date]']],
  ['Status report', 'Each item on track, on watch or needing action', 'table', 'p', '(m.5:windows [t:40.4 d2:status c.15]2.4)', ['On track, on watch, or needs action', '[Item]: On track\n[Item]: Watch\n[Item]: Action\n[Item]: On track\n[Item]: On track', '[Month and year]']],
  // Board and working papers
  ['Decision paper', 'Ask a board for one decision', 'words', 'w', '([c.12 t:40:mid]1@lead [{h:21.2 b} k.02 {h:21.2 b} k.02 {h:21.2 b}]2)', ['For decision, [date]', '[What you want them to agree to]', 'Why now', '[Two sentences.]', 'What it costs', '[Two sentences.]', 'If we do nothing', '[Two sentences.]']],
  ['Options compared', 'Set out choices for a board', 'compare', 'p', '[t:40.4 d2.4:compare b.4]', ['Three ways to go', '| [Option 1] | [Option 2] | [Option 3]\nCost | [0] | [0] | [0]\nTime | [Months] | [Months] | [Months]\nRisk | [Low] | [Middle] | [High]', '[Which one we suggest, and why.]']],
  ['Minutes page', 'What was agreed, and who does it', 'table', 'w', '[t:32.35 b.35 d2.4:table c.1]', ['What we agreed on [date]', '[Who was there, and who sent apologies.]', 'Agreed | Who | By when\n[Action] | [Name] | [Date]\n[Action] | [Name] | [Date]\n[Action] | [Name] | [Date]\n[Action] | [Name] | [Date]', 'Next meeting [date].']],
  ['Monthly note', 'A one-page update for a lender or partner', 'news', 'k', '(H([t:40:end] m.7:corner).9 [h:21.15 b.6 h:21.15 d1.2:checks]1.8@plain)', ['[Project], [month]', 'In short', '[Two or three sentences.]', 'Since last month', '[Thing]: done\n[Thing]: under way\n[Thing]: to come']],
  ['Method page', 'Say where the figures come from', 'words', 'p', '[t:40.4 H{{h:21.2 b} {h:21.2 b} {h:21.2 b}}2]', ['How we counted', 'What we counted', '[Definition.]', 'What we left out', '[And why.]', 'Who checked', '[Name and date.]']],
  ['Appendix table', 'A long table for the back', 'table', 'w', '[h:32.2 d3:table c.1]', ['[Appendix title]', '[Column] | [Column] | [Column] | [Column]\n[Row] | [0] | [0] | [0]\n[Row] | [0] | [0] | [0]\n[Row] | [0] | [0] | [0]\n[Row] | [0] | [0] | [0]\n[Row] | [0] | [0] | [0]\n[Row] | [0] | [0] | [0]\n[Row] | [0] | [0] | [0]\n[Row] | [0] | [0] | [0]', '[Source and date]']],
  ['Words explained', 'A short list of terms', 'questions', 'p', '[t:40.35 H{d:questions d:questions}2.6]', ['Words we had to look up too', 'Easement: A strip of land someone else has a right to use\nFreehold: You own the land and the home\nCommunity title: You own a lot and share the rest', 'Subdivision: One block of land becomes several lots\nApproval: Council says yes, with conditions\nDefects period: The time a builder must fix faults']],
  // Photo pauses and shapes
  ['Pause, one view', 'A photo page between chapters', 'photo', 'b', '(p6 [c].5)', ['Sky Gardens, Upper Mount Gravatt, at dusk'], 'report', 'aerial'],
  ['Pause, two windows', 'Two framed views, no headline', 'photo', 'c', '[H{p:window p:window-flip}3 c.15]', ['Sky Gardens, inside and outside'], 'report', 'living,balcony'],
  ['Pause, lights', 'A pattern page between chapters', 'words', 'b', '(m3:lights [s].5)', ['Somebody is always home']],
  ['Pause, pattern', 'A quiet pattern page', 'words', 'k', '(m3:pattern [c].35)', ['One window, many times']],
  ['Pause, louvres and line', 'A line under a field of shade', 'words', 'd', '(m1.5:louvres [t:40:mid])', ['The best cooling is a deep eave']],
  ['Photo essay page', 'Three photos and a paragraph', 'photo', 'w', '[H{p1.6 {p p}}2 H{t:32 b1.2}.8]', ['An hour at Sky Gardens', '[What changed in that hour, in three sentences.]']],
  // Slides
  ['Slide, cover', 'Open a presentation', 'cover', 'b', 'H([t:end s.4 x.2]1.3 [m:parcels]@lead)', ['[What this meeting is about]', '[Audience], [date]'], 'reportwide'],
  ['Slide, one point', 'One idea, large', 'words', 'w', 'H([t:56:mid]1.6 m.7:window)', ['Say one thing on each slide'], 'reportwide'],
  ['Slide, chart', 'A chart that fills the slide', 'chart', 'p', '[t:40.4 d2.2:columns c.12]', ['One block, six lots, no two the same', LOTS, 'Square metres. Weedon Street, Mansfield.'], 'reportwide'],
  ['Slide, three columns', 'Three ideas side by side', 'list', 'k', '[t:40.5 H{{i.4:site h:25.3 b} {i.4:approval h:25.3 b} {i.4:handover h:25.3 b}}1.5]', ['Find, approve, hand over', 'Find', '[One sentence.]', 'Approve', '[One sentence.]', 'Hand over', '[One sentence.]'], 'reportwide'],
  ['Slide, photo and points', 'A place and three points', 'photo', 'b', 'H(p1.2 [t:40.6 d1.4:list])', ['What the street gives us', '[Point]: [Evidence]\n[Point]: [Evidence]\n[Point]: [Evidence]'], 'reportwide', 'aerial'],
  ['Slide, the ask', 'Say what you want from the room', 'contact', 'c', 'H([t:end]1.4 [s w.5]@dark)', ['What we need from you today', '[The decision, the amount, the date.]'], 'reportwide'],
  ['Slide, agenda', 'What the meeting will cover', 'list', 'p', 'H([t:48]@lead [d:agenda]1.6)', ['Today', '[Time]: [Topic]\n[Time]: [Topic]\n[Time]: [Topic]\n[Time]: Questions'], 'reportwide'],
  ['Complaints page', 'Report complaints and what was done', 'figure', 'w', '(H([n:end b.4]@quiet [n:end b.4]@lead)1.2 [t:40.5 b1]1)', ['[00]', 'complaints received', '[00]', 'settled within [days]', 'What people were unhappy about', '[The main causes, and what we changed.]']],
  ['Trees and water page', 'Report on land and climate', 'chart', 'k', '(m.7:horizon [t:40.4 d1.6:levels c.15]2.2)', ['What we planted, saved and kept', '[Trees kept]: 80\n[Water reused]: 45\n[Waste sorted]: 90', OWN]],
  ['Local work page', 'Show how much work stayed local', 'chart', 'b', '[t:40.45 d1.8:lights b.4 c.12]', ['How much of the work stayed in Brisbane', '[Local suppliers]: 27\n[All suppliers]: 40', '[Name two of them.]', OWN]],
]

export const REPORT = library('report', 'R', 101, entries)
