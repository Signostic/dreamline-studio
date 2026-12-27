import { library, type Entry } from './build'

const NOTE = 'Drawing, not a survey plan.'
const LINE = 'Land into addresses'

const entries: Entry[] = [
  // First contact
  ['First letter, plain', 'Write to a landowner for the first time', 'words', 'w', '[l.25 t:40.5 b2 <h:21 s:18>.25 w.35]', ['May we talk about your block?', '[Who you are, in one sentence.]\n\n[Why this block, in two sentences. Name something you saw from the street.]\n\n[What happens if they call, and that there is no rush.]', 'Ben Ferris', 'Director']],
  ['First letter, side shape', 'A first letter with a brand edge', 'words', 'p', 'H(m.35:storeys [t:32.4 b2 <h:21 s:18>.25 w.35]2)', ['A short letter about [address]', '[Three short paragraphs.]', 'Ben Ferris', 'Director']],
  ['Second letter', 'Follow up without pushing', 'words', 'k', '[t:40.5 b1.4 k.02 H{<h:21 s:18> w}.4]', ['Still happy to talk, still no rush', '[Say what has changed since the first letter. If nothing has, say that.]', 'Ben Ferris', 'Director']],
  ['Card through the door', 'A small card for when nobody is home', 'contact', 'c', 'H([t:mid]1.3 [b w])', ['Sorry we missed you', 'We would like to talk about your land. Call when it suits you.'], 'dl'],
  ['Card, one question', 'A card that asks one thing', 'questions', 'b', 'H([t:40:mid w.5]1.4 m:divide)', ['Have you thought about six addresses?'], 'dl'],
  ['Card, neighbours', 'Tell neighbours what you are asking', 'news', 'm', 'H([t:32:end] [b w.6]1.2@plain)', ['We are talking to your street', '[What we are asking about, and what it does not mean.]'], 'dl'],
  ['Flyer, parcels', 'A letterbox flyer for a suburb', 'cover', 'c', '(m1.3:parcels@dark [t s.4 w.4]1.4)', [LINE, 'We look for blocks in [suburb]. Yours might be one.'], 'a5'],
  ['Flyer, photo', 'A flyer with finished work on it', 'photo', 'w', '(p1.4 [t:48 b.5 w.4]1.3)', ['Good land deserves a good plan', 'Sky Gardens, Upper Mount Gravatt, 112 apartments, developed by Dreamline Developments.'], 'a5', 'front'],
  ['Flyer, three steps', 'A flyer that explains the start', 'list', 'k', '[t:48.7 d2:steps w.35]', ['What happens if you call', 'We listen: Tell us about the block\nWe look: Zoning, slope, water, access\nWe show you: Every option, in writing'], 'a5'],
  // Covers
  ['Offer cover, corner', 'Open a proposal to a landowner', 'cover', 'b', '([t s.4 x.2]1 H(_.3 m:corner)1.5)', [LINE, 'A proposal for [address]']],
  ['Offer cover, divide', 'Open a proposal with the land drawn', 'cover', 'p', '([m:divide]1.2 [t s.4 x.2])', ['What your block could be', '[Address], [date]']],
  ['Offer cover, aerial', 'Open a proposal on a photo from above', 'cover', 'c', '(p1.5:slant [t s.4 x.2]1.1)', ['Your land, seen fresh', '[Address], [date]'], 'letter', 'aerial'],
  ['Offer cover, pegs', 'Open a proposal before anything is drawn', 'cover', 'd', '([m:pegs]1.4 [t s.4 x.2])', ['Before we draw a line', 'A first look at [address]']],
  // The land
  ['The block today', 'Describe the land as it stands', 'place', 'w', '(p1.3 [t:40 H{b d:prices}1.6]1.3)', ['What we saw from the street', '[Three sentences about the land, the trees and the slope.]', '[Area]: [Size]\n[Street front]: [Metres]\n[Zoning]: [Code and name]'], 'letter', 'aerial'],
  ['Lay of the land', 'Explain slope, water and access', 'place', 'k', '(H([m:contours] [t:32:end])1.2 [H{{h:21.3 b} {h:21.3 b} {h:21.3 b}}])', ['What the ground says', 'Slope', '[One sentence.]', 'Water', '[One sentence.]', 'Access', '[One sentence.]']],
  ['What the rules allow', 'Explain zoning in plain words', 'questions', 'p', '[t:40.5 d2.2:questions c.15]', ['What you can do here, by the rules', 'What is it zoned?: [Zone, and what that means in one line]\nHow high can it go?: [Storeys]\nHow small can a lot be?: [Size]\nWhat is protected?: [Trees, creek, heritage]', 'From the council plan on [date].']],
  ['Lots drawn', 'Show a possible split of the land', 'place', 'w', '[t:40.4 d2.2:areas b.4 c.12]', ['One way to cut it', '[Lot 1]: 6\n[Lot 2]: 6\n[Lot 3]: 5\n[Lot 4]: 8\n[Lot 5]: 7', '[Why this shape, and what would change it.]', NOTE]],
  ['Two ways to cut it', 'Compare two layouts of the same land', 'compare', 'p', '[t:40.4 H{{d2:areas h:25.3 b.6} {d2:areas h:25.3 b.6}}2.4 c.12]', ['Fewer and larger, or more and smaller', '[Lot 1]: 10\n[Lot 2]: 12\n[Lot 3]: 9', '[Three lots]', '[Who would buy them.]', '[Lot 1]: 6\n[Lot 2]: 5\n[Lot 3]: 6\n[Lot 4]: 7\n[Lot 5]: 6', '[Five lots]', '[Who would buy them.]', NOTE]],
  ['Street context', 'Show what is around the block', 'place', 'd', '(m1.1:blocks [t:40.6 b]1)', ['The gap on the street', '[What is next door, across the road and around the corner.]']],
  // Options
  ['Three options', 'Set out sell, share or wait', 'compare', 'w', '[t:40.4 d2.4:compare b.4]', ['Sell, share or wait', '| Sell now | Share it | Wait\nYour part | Sign once | Stay to the end | Nothing yet\nYou are paid | [When] | [When] | [When]\nThe risk | [Whose] | [Whose] | [Whose]', '[Waiting is a real option. Say when it would be the best one.]']],
  ['Option page, sell', 'Explain a straight sale', 'words', 'p', '([t:48:end].9@lead [s.4 d1.4:checks c.2]1.6)', ['Sell now', '[One sentence on how it works.]', '[What you sign]\n[When you are paid]\n[What it costs you]\n[What you give up]', '[Take this to your own lawyer.]']],
  ['Option page, share', 'Explain a joint venture', 'words', 'k', '(H([t:48:end]1.2 m:pair).9 [s.4 d1.4:checks c.2]1.6)', ['Share it', '[One sentence on how it works.]', '[What you put in]\n[What we put in]\n[How it is split]\n[What happens if it goes wrong]', '[Take this to your own lawyer.]']],
  ['Option page, wait', 'Explain why waiting can be right', 'words', 'd', '(m.8:horizon [t:48 s.5 b]1.6)', ['Wait', 'Land does not go off.', '[What might change in the next few years, and what would make it worth a call.]']],
  ['Sharing the return', 'Show how a return would be split', 'chart', 'c', '[t:40.5 d1.2:split b.5 c.15]', ['Who gets what', '[You]: 50\n[Us]: 50', '[What the split is based on, and when it is paid.]', '[Example split. Put in the agreed figures.]']],
  ['Worked example', 'Show the sums, line by line', 'table', 'w', '[t:40.4 d2.4:table c.15]', ['The sums, line by line', 'Item | Low | Likely | High\n[Sales] | [0] | [0] | [0]\n[Works] | [0] | [0] | [0]\n[Fees and council] | [0] | [0] | [0]\n[Finance] | [0] | [0] | [0]\nLeft over | [0] | [0] | [0]', '[Estimates, not a promise. Checked by a lawyer.]']],
  ['One figure offer', 'State the offer on its own page', 'figure', 'b', '[c.2 n1.4:end k.01 b.8]', ['Our offer for [address]', '[$00]', '[What it includes, how long it stands and what it depends on.]']],
  // Process
  ['The path, on one page', 'Every step from hello to handover', 'timeline', 'k', '(m.7:route [t:40.4 d2:steps]2.3)', ['From a phone call to a street name', 'Talk: No papers, no cost\nCheck: [Weeks]\nAgree: Your lawyer reads it first\nApprove: [Months]\nDevelop: [Months]']],
  ['Dates we would work to', 'Put dates against each step', 'timeline', 'w', '[t:40.4 d2.4:gantt c.15]', ['The dates we would work to', '[Checks]: 1-2\n[Agreement]: 2-4\n[Approval]: 4-12\n[Works]: 12-20', 'Months from signing. If a date moves, you hear it from us first.']],
  ['Who does what', 'Split the work between owner and developer', 'compare', 'p', '([t:40].5 H([h:25.2 d:checks]@quiet [h:25.2 d:checks]@lead)2)', ['Your part and ours', 'You', '[Answer questions]\n[Let us walk the land]\n[See your lawyer]', 'Us', '[Plans and reports]\n[Council]\n[Neighbours]\n[Everything after that]']],
  ['What it costs you', 'Answer the money question first', 'questions', 'c', '[t:48.7 s.5 d1.6:prices]', ['What does this cost me?', '[Answer in one sentence.]', '[Reports]: [Who pays]\n[Council fees]: [Who pays]\n[Lawyer]: [Who pays]']],
  ['First visit', 'Tell them what will happen on the day', 'list', 'w', '(p1 [t:40.5 d1.6:list]1.6)', ['An hour on your land', 'Who comes: Ben, and [name]\nWhat we do: Walk, look, take photos\nWhat we need: A gate key and your questions\nWhat you get: Notes within [days]'], 'letter', 'entry'],
  // Questions
  ['Straight answers', 'Answer the questions owners ask', 'questions', 'w', '[t:40.4 d2.6:questions]', ['Straight answers', 'Do I have to move out?: [Answer]\nWhat if I change my mind?: [Answer]\nWho talks to the neighbours?: [Answer]\nCan my family see the plans?: [Answer]']],
  ['The hard question', 'Take on the biggest worry', 'questions', 'b', '([t:end]1.2 [s.5 b]1@lead)', ['What if it all goes wrong?', '[Answer in one sentence.]', '[What protects you, and which page of the agreement it is on.]']],
  ['Questions to ask anyone', 'Help an owner compare developers', 'list', 'p', '[t:40.5 d2.2:checks b.4]', ['Ask every developer these', 'Who will I deal with after I sign?\nWhat have you developed, and where?\nWho pays if it takes longer?\nCan I see the sums?\nWhat happens to the trees?', 'Ask us too.']],
  ['Words in the contract', 'Explain contract words', 'questions', 'k', '[t:40.4 H{d:questions d:questions}2.2 c.12]', ['Words you will see in the papers', 'Option: A right to buy later, at a set price\nSettlement: The day the money and the land change hands', 'Caveat: A note on the title that someone has an interest\nCondition: Something that must happen first', '[Checked by a lawyer on date.]']],
  // Proof
  ['Work you can visit', 'Send owners to see real places', 'place', 'w', '(p1.2 [t:40.4 d1.6:list]1.5)', ['Go and have a look', 'Sky Gardens, Upper Mount Gravatt: 112 apartments, developed by Dreamline Developments\nWeedon Street, Mansfield: 1 block into 6 lots, developed by Dreamline Developments'], 'letter', 'front'],
  ['Weedon Street story', 'Show one block that became six', 'place', 'b', '(H([m:divide]1.5 [d:facts])1.4 [t:40.6 b]1)', ['Blocks: 1\nLots: 6\nSquare metres: 13,930', 'How one block in Mansfield became six', 'Weedon Street, a land subdivision developed by Dreamline Developments.']],
  ['Approval story', 'Show an approval we secured', 'figure', 'c', '(H([n:end] m.8:corner)1.3 [t:40 b]1)', ['42', 'Homes approved in Sunnybank', '1 Trudgian Street. Approval secured by Dreamline Developments for 24 townhouses and 18 apartments, site then sold.']],
  ['An owner’s words', 'Something a landowner said', 'quote', 'k', '(m.6:pair [q1.4 c.3]1.6)', ['“[Quote, word for word, with permission]”', '[Name], [suburb]']],
  ['Meet Ben', 'Introduce the person they will deal with', 'people', 'p', 'H(p.8 [t:40.5 s.5 b w.4]1.3)', ['You will deal with Ben', 'From the first call to the last.', '[Three sentences: where Ben is from, why land, and one thing Ben will not do.]']],
  ['The people on your side', 'List who will work on it', 'people', 'w', '[t:40.4 d2:people b.4]', ['Who will walk your land', 'Ben Ferris: Director\n[Name]: [Planner]\n[Name]: [Engineer]\n[Name]: [Surveyor]', '[Say who pays them, and that your own lawyer should be someone else.]']],
  // Closing
  ['Next step', 'Ask for one small thing', 'contact', 'c', '([t:end s.4]1.4 H([w] [r])1)', ['Ring Ben, or don’t', 'If the answer is no, we will not ask again this year.']],
  ['Reply slip', 'A slip to send back', 'contact', 'w', '[t:40.4 b.4 d1.4:checks k.01 H{h:21 h:21}.4 w.3]', ['Send this back if you like', 'Tick one and post it, or send a photo of it.', 'Yes, call me\nNot now, try next year\nNo thank you', 'Name', 'Phone']],
  ['Terms in short', 'The agreement on one page', 'table', 'p', '[t:40.4 d2.4:prices c.2]', ['The agreement, in short', 'Price: [Amount]\nDeposit: [Amount and when]\nTime to decide: [Days]\nConditions: [What must happen first]\nEnds on: [Date]', '[A summary only. The signed agreement is what counts. Checked by a lawyer.]']],
  ['Thank you, either way', 'Close well, even on a no', 'words', 'd', '([_ t:48 b.6]1.8 m.5:storeys)', ['Thank you for hearing us out', '[One sentence. If they said no, wish them well and mean it.]']],
  ['Back page', 'Close a proposal with the logo', 'contact', 'b', '(m1.2:street [t:48 w.4 l.35:end]1.2)', [LINE]],
  ['Family page', 'Help a family decide together', 'list', 'k', '(H([t:40:end]1.4 m:window) [d:questions]1.6)', ['For when the whole family is at the table', 'Who needs to agree?: [Everyone on the title]\nWhat if one of us is not sure?: Then it waits\nCan we all come to the meeting?: Yes. We will bring more chairs']],
  ['What stays', 'Promise what will not be touched', 'list', 'd', '([t:48:end]1.2 [d:checks]1.3@lead)', ['What stays', '[The big fig]\n[The creek line]\n[The street name]\n[Your front fence, if you want it]']],
]

export const LANDOWNER = library('landowner', 'L', 101, entries)

export const BLANKS = [
  ...library('social', 'S', 0, [['Blank post', 'Start from nothing and add what you need', 'blank', 'w', '[_]', []]]),
  ...library('brochure', 'B', 0, [['Blank brochure page', 'Start from nothing and add what you need', 'blank', 'w', '[_]', []]]),
  ...library('report', 'R', 0, [['Blank report page', 'Start from nothing and add what you need', 'blank', 'w', '[_]', []]]),
  ...library('landowner', 'L', 0, [['Blank landowner page', 'Start from nothing and add what you need', 'blank', 'w', '[_]', []]]),
].map((item) => ({ ...item, id: `${item.id}0`, code: `${item.id}0` }))
