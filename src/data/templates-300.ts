import { COMPANY, DATE_LINE, PROJECTS } from './copy'
import { A3, A4L, A4P, A5, DL, LI, PT, SIGN, SQ, SPREAD, STORY } from './sizes'
import type { Family, Recipe, StyleTag, Surface, TemplateDef, TextSlot } from '../types'

const SKY = PROJECTS[0]
const MENSER = PROJECTS[1]
const WEEDON = PROJECTS[2]
const TRUDGIAN = PROJECTS[3]

function slot(
  key: string,
  label: string,
  kind: TextSlot['kind'],
  max: number,
  multiline = false,
): TextSlot {
  return { key, label, kind, max, multiline }
}

function t(
  partial: Omit<TemplateDef, 'code' | 'accentAllowed'> & { accentAllowed?: boolean },
): TemplateDef {
  return {
    accentAllowed: partial.accentAllowed ?? true,
    code: partial.id,
    ...partial,
  }
}

const socialSurfaces: Surface[] = ['basalt', 'cobalt', 'paper']
const printLight: Surface[] = ['paper', 'mist']
const printDark: Surface[] = ['cobalt', 'basalt']

type Spec = {
  id: string
  name: string
  job: string
  family: Family
  tags: StyleTag[]
  sizes: TemplateDef['sizes']
  defaultSize: string
  surfaces?: Surface[]
  defaultSurface?: Surface
  photoSlots?: number
  logo?: TemplateDef['logo']
  slots?: TextSlot[]
  copy?: Record<string, string>
  layout?: TemplateDef['defaultLayout']
  recipe?: Recipe
}

function fromSpec(category: TemplateDef['category'], spec: Spec): TemplateDef {
  const photoSlots = spec.photoSlots ?? (spec.tags.includes('photo') ? 1 : 0)
  return t({
    id: spec.id,
    name: spec.name,
    category,
    job: spec.job,
    sizes: spec.sizes,
    defaultSize: spec.defaultSize,
    surfaces: spec.surfaces ?? (category === 'social' ? socialSurfaces : printLight),
    defaultSurface: spec.defaultSurface ?? (category === 'social' ? 'basalt' : 'paper'),
    photoSlots,
    logo: spec.logo ?? (category === 'report' ? 'none' : 'svg'),
    slots: spec.slots ?? [
      slot('title', 'Title', 'title', 42),
      slot('body', 'Body', 'body', 180, true),
      slot('caption', 'Caption', 'caption', 72),
    ],
    defaultCopy: spec.copy ?? {
      title: spec.name,
      body: SKY.line,
      caption: COMPANY.website,
    },
    defaultLayout: spec.layout ?? {},
    recipe: spec.recipe ?? { family: spec.family, photoShare: photoSlots ? 58 : undefined },
    tags: spec.tags,
  })
}

const SOCIAL: Spec[] = [
  { id: 'S26', name: 'LinkedIn market snapshot', job: 'One figure and a one-sentence reading of the market.', family: 'hero-stat', tags: ['giant', 'linkedin', 'data'], sizes: [SQ, PT, LI], defaultSize: 'linkedin', copy: { figure: '112', figureUnit: 'apartments', finding: 'Sky Gardens holds the Upper Mount Gravatt pipeline', credit: SKY.line } },
  { id: 'S27', name: 'Carousel cover figure', job: 'Square carousel opener with one giant number.', family: 'stat', tags: ['giant', 'carousels'], sizes: [SQ, PT], defaultSize: 'square', copy: { figure: '6', figureUnit: 'lots', finding: '1 block into 6 lots', credit: WEEDON.line } },
  { id: 'S28', name: 'Executive commentary', job: 'LinkedIn thought-leadership plate with a short director line.', family: 'statement', tags: ['linkedin', 'editorial'], sizes: [LI, SQ], defaultSize: 'linkedin', copy: { title: 'We walk every site before we plan it', body: COMPANY.who } },
  { id: 'S29', name: 'Deal anatomy', job: 'Three-beat LinkedIn card: site, approval, addresses.', family: 'process', tags: ['linkedin', 'data'], sizes: [LI, SQ], defaultSize: 'linkedin', layout: { stages: 3, strip: 'horizontal' } },
  { id: 'S30', name: 'Approval announcement', job: 'Milestone post for a secured approval.', family: 'hero-stat', tags: ['giant', 'linkedin'], sizes: [SQ, LI], defaultSize: 'square', copy: { figure: '23', figureUnit: 'lots', finding: MENSER.short, credit: MENSER.line } },
  { id: 'S31', name: 'Process explainer', job: 'Five-step LinkedIn explainer of how a conversation starts.', family: 'process', tags: ['linkedin', 'carousels'], sizes: [PT, LI], defaultSize: 'portrait', layout: { stages: 5 } },
  { id: 'S32', name: 'Mirrored project slide', job: 'Asymmetric LinkedIn slide with photo on the right.', family: 'dusk-split', tags: ['photo', 'linkedin'], sizes: [LI, SQ], defaultSize: 'linkedin', photoSlots: 1, layout: { photoSide: 'right', splitRatio: 58 } },
  { id: 'S33', name: 'Skyline strip', job: 'Wide LinkedIn banner with a dusk elevation.', family: 'photo-band', tags: ['photo', 'linkedin'], sizes: [LI, LI], defaultSize: 'linkedin', photoSlots: 1 },
  { id: 'S34', name: 'Architectural quote plate', job: 'Quiet quote card with a hairline accent.', family: 'quote-edge', tags: ['editorial', 'linkedin'], sizes: [SQ, PT], defaultSize: 'square', photoSlots: 1 },
  { id: 'S35', name: 'Partner spotlight', job: 'JV spotlight card for LinkedIn.', family: 'briefing', tags: ['linkedin', 'editorial'], sizes: [LI, SQ], defaultSize: 'linkedin' },
  { id: 'S36', name: 'Portrait data carousel', job: '4:5 carousel slide with one figure and one sentence.', family: 'hero-stat', tags: ['giant', 'carousels', 'data'], sizes: [PT, SQ], defaultSize: 'portrait', copy: { figure: '42', figureUnit: 'homes', finding: TRUDGIAN.short, credit: TRUDGIAN.line } },
  { id: 'S37', name: 'Story milestone', job: 'Tall story announcing a delivery beat.', family: 'statement', tags: ['covers'], sizes: [STORY, PT], defaultSize: 'story', defaultSurface: 'cobalt', surfaces: socialSurfaces },
  { id: 'S38', name: 'Lot yield card', job: 'Social card pairing lot count with total area.', family: 'lot-bars', tags: ['data', 'giant'], sizes: [SQ, PT], defaultSize: 'square', layout: { drawing: true, lotStyle: 'angled' } },
  { id: 'S39', name: 'Suburb context square', job: 'Square post placing the project in its suburb.', family: 'suburb-context', tags: ['photo'], sizes: [SQ, PT], defaultSize: 'square', photoSlots: 1 },
  { id: 'S40', name: 'Belief stack story', job: 'Story with stacked belief bands.', family: 'belief-stack', tags: ['editorial'], sizes: [STORY, PT], defaultSize: 'story' },
  { id: 'S41', name: 'Twin dusk carousel', job: 'Two window photos stacked for a carousel.', family: 'twin-window', tags: ['photo', 'carousels'], sizes: [PT, SQ], defaultSize: 'portrait', photoSlots: 2 },
  { id: 'S42', name: 'LinkedIn cover lockup', job: 'Wide cover with the main line and a quiet photo.', family: 'lockup', tags: ['linkedin', 'covers'], sizes: [LI], defaultSize: 'linkedin', photoSlots: 0, defaultSurface: 'cobalt' },
  { id: 'S43', name: 'Fact stack portrait', job: 'Three key facts stacked for a 4:5 post.', family: 'facts-stack', tags: ['data', 'carousels'], sizes: [PT, SQ], defaultSize: 'portrait' },
  { id: 'S44', name: 'Compare homes card', job: 'Side-by-side apartment comparison for social.', family: 'compare-rows', tags: ['data'], sizes: [SQ, PT], defaultSize: 'square' },
  { id: 'S45', name: 'Chapter teaser', job: 'Social teaser for an annual-report chapter.', family: 'chapter', tags: ['covers', 'editorial'], sizes: [SQ, LI], defaultSize: 'square', defaultSurface: 'basalt' },
  { id: 'S46', name: 'Pipeline social', job: 'Delivery pipeline as a LinkedIn strip.', family: 'pipeline', tags: ['data', 'linkedin'], sizes: [LI, SQ], defaultSize: 'linkedin' },
  { id: 'S47', name: 'Impact figure', job: 'Community housing impact as one giant number.', family: 'impact', tags: ['giant', 'data'], sizes: [SQ, PT], defaultSize: 'square' },
  { id: 'S48', name: 'Photo card dusk', job: 'Photo-led card with a short caption.', family: 'photo-card', tags: ['photo'], sizes: [SQ, PT], defaultSize: 'square', photoSlots: 1 },
  { id: 'S49', name: 'Invite to talk', job: 'Social invitation with contact details.', family: 'invite', tags: ['editorial'], sizes: [SQ, LI], defaultSize: 'square' },
  { id: 'S50', name: 'Stepped facade post', job: 'Massing graphic with a short finding.', family: 'stepped-strip', tags: ['data'], sizes: [SQ, PT], defaultSize: 'square', layout: { graphic: true, archElement: 'stepped-facade' } },
  { id: 'S51', name: 'LinkedIn Q and A', job: 'One question and a short director answer.', family: 'qa', tags: ['linkedin', 'editorial'], sizes: [LI, SQ], defaultSize: 'linkedin' },
  { id: 'S52', name: 'Materials square', job: 'Material notes beside a dusk crop.', family: 'materials', tags: ['photo', 'editorial'], sizes: [SQ], defaultSize: 'square', photoSlots: 1 },
  { id: 'S53', name: 'Breather slide', job: 'Quiet carousel breather with one line.', family: 'breather', tags: ['carousels', 'editorial'], sizes: [SQ, PT], defaultSize: 'square' },
  { id: 'S54', name: 'Figure grid social', job: 'Four figures in a square index.', family: 'figure-grid', tags: ['giant', 'data'], sizes: [SQ], defaultSize: 'square', recipe: { family: 'figure-grid', figures: 4 } },
  { id: 'S55', name: 'Letter excerpt', job: 'Short director letter excerpt for LinkedIn.', family: 'letter', tags: ['editorial', 'linkedin'], sizes: [LI, PT], defaultSize: 'linkedin' },
  { id: 'S56', name: 'Risk note social', job: 'Plain-language risk note for stakeholders.', family: 'risk', tags: ['editorial'], sizes: [SQ, LI], defaultSize: 'square' },
  { id: 'S57', name: 'Deal sheet social', job: 'Three ways to deal, cut for LinkedIn.', family: 'deal-sheet', tags: ['linkedin', 'data'], sizes: [LI, SQ], defaultSize: 'linkedin' },
  { id: 'S58', name: 'Site sign social', job: 'Social crop of a site-sign lockup.', family: 'sign', tags: ['covers'], sizes: [LI, SQ], defaultSize: 'linkedin' },
  { id: 'S59', name: 'Apartment frame post', job: 'Window-framed apartment photo.', family: 'apartment-frame', tags: ['photo'], sizes: [PT, SQ], defaultSize: 'portrait', photoSlots: 1 },
  { id: 'S60', name: 'Side column LinkedIn', job: 'Narrow type column beside a dusk photo.', family: 'side-column', tags: ['photo', 'linkedin'], sizes: [LI, SQ], defaultSize: 'linkedin', photoSlots: 1 },
  { id: 'S61', name: 'Suburb lockup square', job: 'Suburb name and project lockup.', family: 'suburb-lockup', tags: ['covers'], sizes: [SQ], defaultSize: 'square' },
  { id: 'S62', name: 'Lot divider story', job: 'Story that splits on a lot drawing.', family: 'lot-divider', tags: ['data'], sizes: [STORY, PT], defaultSize: 'story', layout: { drawing: true } },
  { id: 'S63', name: 'Progress story', job: 'Tall progress marks for a campaign.', family: 'progress', tags: ['data'], sizes: [STORY, PT], defaultSize: 'story', layout: { stages: 4, strip: 'vertical' } },
  { id: 'S64', name: 'L-frame portrait', job: 'Hairline frame around a short statement.', family: 'lframe', tags: ['editorial'], sizes: [PT, SQ], defaultSize: 'portrait' },
  { id: 'S65', name: 'Compare photos post', job: 'Two photos compared on one square.', family: 'compare-photos', tags: ['photo'], sizes: [SQ, LI], defaultSize: 'square', photoSlots: 2 },
  { id: 'S66', name: 'Teaser dusk', job: 'Photo teaser with a short line.', family: 'teaser', tags: ['photo'], sizes: [SQ, PT], defaultSize: 'square', photoSlots: 1 },
  { id: 'S67', name: 'Spec columns social', job: 'Three specification columns for LinkedIn.', family: 'spec-columns', tags: ['data', 'linkedin'], sizes: [LI, SQ], defaultSize: 'linkedin' },
  { id: 'S68', name: 'Marginalia square', job: 'Main line with a quiet side note.', family: 'marginalia', tags: ['editorial'], sizes: [SQ, PT], defaultSize: 'square' },
  { id: 'S69', name: 'Window reveal story', job: 'Tall dusk photo with a lit window.', family: 'window-reveal', tags: ['photo', 'covers'], sizes: [STORY, PT], defaultSize: 'story', photoSlots: 1 },
  { id: 'S70', name: 'Giant yield LinkedIn', job: 'Landscape giant figure for a land yield.', family: 'hero-stat', tags: ['giant', 'linkedin', 'data'], sizes: [LI], defaultSize: 'linkedin', copy: { figure: '13,930', figureUnit: 'm²', finding: WEEDON.short, credit: WEEDON.line } },
  { id: 'S71', name: 'Carousel closer', job: 'Final carousel slide with contact and logo.', family: 'lockup', tags: ['carousels', 'covers'], sizes: [SQ, PT], defaultSize: 'square', defaultSurface: 'cobalt' },
  { id: 'S72', name: 'JV commentary', job: 'Partner note with a short finding.', family: 'briefing', tags: ['linkedin'], sizes: [LI], defaultSize: 'linkedin' },
  { id: 'S73', name: 'Homes approved post', job: 'Approval figure for 42 homes.', family: 'stat', tags: ['giant'], sizes: [SQ, PT], defaultSize: 'square', copy: { figure: '42', figureUnit: 'homes', finding: TRUDGIAN.short, credit: TRUDGIAN.line } },
  { id: 'S74', name: 'Date line story', job: 'Story carrying the date promise.', family: 'statement', tags: ['editorial'], sizes: [STORY], defaultSize: 'story', copy: { title: DATE_LINE, body: COMPANY.who } },
  { id: 'S75', name: 'LinkedIn closer', job: 'Landscape closer with the main line.', family: 'invite', tags: ['linkedin', 'covers'], sizes: [LI], defaultSize: 'linkedin', copy: { title: 'Life, better placed', body: COMPANY.contact } },
]

const BROCHURE: Spec[] = [
  { id: 'B26', name: 'Asymmetric 4-8 spread', job: 'Mirrored brochure spread with a narrow type column.', family: 'side-column', tags: ['editorial', 'photo'], sizes: [SPREAD, A4L], defaultSize: 'a4-spread', photoSlots: 1 },
  { id: 'B27', name: 'Asymmetric 8-4 spread', job: 'Wide photo with a short capability column.', family: 'dusk-split', tags: ['photo'], sizes: [SPREAD], defaultSize: 'a4-spread', photoSlots: 1, layout: { photoSide: 'left', splitRatio: 66 } },
  { id: 'B28', name: 'Lower-half photo', job: 'Full-bleed lower photo with the title floating above.', family: 'photo-band', tags: ['photo', 'covers'], sizes: [A4P, A4L], defaultSize: 'a4-portrait', photoSlots: 1 },
  { id: 'B29', name: 'Hairline ledger grid', job: 'Visible ledger grid for capability facts.', family: 'spec-columns', tags: ['data', 'editorial'], sizes: [A4P, SPREAD], defaultSize: 'a4-portrait' },
  { id: 'B30', name: 'Minimal quote cover', job: 'Quiet cover with one line and generous paper.', family: 'breather', tags: ['covers', 'editorial'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'B31', name: 'Precinct matrix', job: 'Proximity and precinct specification matrix.', family: 'spec-columns', tags: ['data'], sizes: [A4L, A4P], defaultSize: 'a4-landscape' },
  { id: 'B32', name: 'Lot comparison table', job: 'Apartment and lot comparison rows.', family: 'compare-rows', tags: ['data'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'B33', name: 'Director letter', job: 'Capability brochure letter from the director.', family: 'letter', tags: ['editorial'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'B34', name: 'Detail diptych', job: 'Two architectural details side by side.', family: 'compare-photos', tags: ['photo'], sizes: [A4L, SPREAD], defaultSize: 'a4-landscape', photoSlots: 2 },
  { id: 'B35', name: 'Detail triptych', job: 'Three photo slots across a landscape page.', family: 'twin-window', tags: ['photo'], sizes: [A4L], defaultSize: 'a4-landscape', photoSlots: 2 },
  { id: 'B36', name: 'Dusk hero spread', job: 'Full dusk photograph with a short capability line.', family: 'teaser', tags: ['photo', 'covers'], sizes: [SPREAD, A4L], defaultSize: 'a4-spread', photoSlots: 1 },
  { id: 'B37', name: 'Capability contents', job: 'Brochure contents as a quiet index.', family: 'facts-stack', tags: ['editorial'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'B38', name: 'Project monograph', job: 'Single project page with facts and credit.', family: 'briefing', tags: ['editorial', 'photo'], sizes: [A4P], defaultSize: 'a4-portrait', photoSlots: 1 },
  { id: 'B39', name: 'Apartment schedule', job: 'Apartment types set as a schedule.', family: 'figure-grid', tags: ['data'], sizes: [A4P, A4L], defaultSize: 'a4-portrait', recipe: { family: 'figure-grid', figures: 4 } },
  { id: 'B40', name: 'Materials board', job: 'Material notes for a capability leave-behind.', family: 'materials', tags: ['photo', 'editorial'], sizes: [A4P], defaultSize: 'a4-portrait', photoSlots: 1 },
  { id: 'B41', name: 'Team belief page', job: 'Five beliefs as a brochure chapter.', family: 'belief-stack', tags: ['editorial'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'B42', name: 'Process walkthrough', job: 'How a project moves from site to addresses.', family: 'process', tags: ['data'], sizes: [A4P, A4L], defaultSize: 'a4-portrait', layout: { stages: 5 } },
  { id: 'B43', name: 'JV capability', job: 'What Dreamline brings to a joint venture.', family: 'deal-sheet', tags: ['data'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'B44', name: 'Suburb essay', job: 'Short suburb essay beside a dusk photo.', family: 'suburb-context', tags: ['photo', 'editorial'], sizes: [A4P], defaultSize: 'a4-portrait', photoSlots: 1 },
  { id: 'B45', name: 'Landscape lockup', job: 'Landscape closer with contact and logo.', family: 'lockup', tags: ['covers'], sizes: [A4L], defaultSize: 'a4-landscape', defaultSurface: 'cobalt', surfaces: printDark },
  { id: 'B46', name: 'Portrait cover dusk', job: 'Portrait brochure cover with a window reveal.', family: 'window-reveal', tags: ['covers', 'photo'], sizes: [A4P], defaultSize: 'a4-portrait', photoSlots: 1 },
  { id: 'B47', name: 'Quote edge spread', job: 'Spread with a quote on a solid edge panel.', family: 'quote-edge', tags: ['editorial', 'photo'], sizes: [SPREAD], defaultSize: 'a4-spread', photoSlots: 1 },
  { id: 'B48', name: 'Lot yield brochure', job: 'Land yield bars for a capability appendix.', family: 'lot-bars', tags: ['data'], sizes: [A4P], defaultSize: 'a4-portrait', layout: { drawing: true } },
  { id: 'B49', name: 'Pipeline brochure', job: 'Delivery pipeline for a capability document.', family: 'pipeline', tags: ['data'], sizes: [A4L, A4P], defaultSize: 'a4-landscape' },
  { id: 'B50', name: 'Impact brochure', job: 'Community impact figures for a brochure.', family: 'impact', tags: ['giant', 'data'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'B51', name: 'Q and A brochure', job: 'Director questions set as a brochure page.', family: 'qa', tags: ['editorial'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'B52', name: 'Chapter divider', job: 'Brochure chapter divider with a short line.', family: 'chapter', tags: ['covers'], sizes: [A4P, A4L], defaultSize: 'a4-portrait', defaultSurface: 'basalt', surfaces: printDark },
  { id: 'B53', name: 'Risk brochure', job: 'Plain risk notes for a capability pack.', family: 'risk', tags: ['editorial'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'B54', name: 'Invite brochure', job: 'Invitation page to start a conversation.', family: 'invite', tags: ['editorial'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'B55', name: 'Site sign brochure', job: 'Site-sign artwork prepared as a brochure page.', family: 'sign', tags: ['covers'], sizes: [A4L, SIGN], defaultSize: 'a4-landscape' },
  { id: 'B56', name: 'Apartment frame page', job: 'Framed apartment photograph with facts.', family: 'apartment-frame', tags: ['photo'], sizes: [A4P], defaultSize: 'a4-portrait', photoSlots: 1 },
  { id: 'B57', name: 'Marginalia brochure', job: 'Main essay with a side note column.', family: 'marginalia', tags: ['editorial'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'B58', name: 'Stepped massing page', job: 'Massing bars explaining building form.', family: 'stepped-strip', tags: ['data'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'B59', name: 'L-frame capability', job: 'Hairline frame around a capability statement.', family: 'lframe', tags: ['editorial'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'B60', name: 'Progress brochure', job: 'Delivery steps shown as progress marks.', family: 'progress', tags: ['data'], sizes: [A4P], defaultSize: 'a4-portrait', layout: { stages: 4 } },
  { id: 'B61', name: 'Lot divider brochure', job: 'Brochure page split by a lot drawing.', family: 'lot-divider', tags: ['data'], sizes: [A4P, A4L], defaultSize: 'a4-portrait', layout: { drawing: true } },
  { id: 'B62', name: 'Photo card brochure', job: 'Photo card with a caption band.', family: 'photo-card', tags: ['photo'], sizes: [A4P], defaultSize: 'a4-portrait', photoSlots: 1 },
  { id: 'B63', name: 'Statement brochure', job: 'Full-page statement for a capability pack.', family: 'statement', tags: ['covers', 'editorial'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'B64', name: 'Hero stat brochure', job: 'One giant figure introducing a project.', family: 'hero-stat', tags: ['giant'], sizes: [A4P], defaultSize: 'a4-portrait', copy: { figure: '112', figureUnit: 'apartments', finding: SKY.short, credit: SKY.line } },
  { id: 'B65', name: 'Stat trio brochure', job: 'Three project figures on one page.', family: 'stat', tags: ['giant', 'data'], sizes: [A4L], defaultSize: 'a4-landscape' },
  { id: 'B66', name: 'Suburb lockup brochure', job: 'Suburb lockup for a project opener.', family: 'suburb-lockup', tags: ['covers'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'B67', name: 'Facts stack landscape', job: 'Landscape fact stack for a leave-behind.', family: 'facts-stack', tags: ['data'], sizes: [A4L], defaultSize: 'a4-landscape' },
  { id: 'B68', name: 'Compare photos spread', job: 'Before and after dusk photographs.', family: 'compare-photos', tags: ['photo'], sizes: [SPREAD], defaultSize: 'a4-spread', photoSlots: 2 },
  { id: 'B69', name: 'Briefing portrait', job: 'Short project briefing with contact.', family: 'briefing', tags: ['editorial'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'B70', name: 'Dusk split portrait', job: 'Portrait dusk split for a brochure.', family: 'dusk-split', tags: ['photo'], sizes: [A4P], defaultSize: 'a4-portrait', photoSlots: 1 },
  { id: 'B71', name: 'Twin window brochure', job: 'Two window photographs on a portrait page.', family: 'twin-window', tags: ['photo'], sizes: [A4P], defaultSize: 'a4-portrait', photoSlots: 2 },
  { id: 'B72', name: 'A3 capability poster', job: 'A3 poster version of the capability cover.', family: 'lockup', tags: ['covers'], sizes: [A3, A4P], defaultSize: 'a3', defaultSurface: 'cobalt', surfaces: printDark },
  { id: 'B73', name: 'A5 capability card', job: 'A5 card with the main line and contact.', family: 'invite', tags: ['editorial'], sizes: [A5, A4P], defaultSize: 'a5' },
  { id: 'B74', name: 'Landscape essay', job: 'Two-column monograph essay.', family: 'marginalia', tags: ['editorial'], sizes: [A4L, SPREAD], defaultSize: 'a4-landscape' },
  { id: 'B75', name: 'Brochure closer', job: 'Final brochure page with logo and contact.', family: 'lockup', tags: ['covers'], sizes: [A4P], defaultSize: 'a4-portrait', defaultSurface: 'basalt', surfaces: printDark },
]

const REPORT: Spec[] = [
  { id: 'R26', name: 'Swiss 12-column cover', job: 'Annual-report cover on a quiet Swiss grid.', family: 'chapter', tags: ['covers', 'editorial'], sizes: [A4P], defaultSize: 'a4-portrait', defaultSurface: 'basalt', surfaces: ['paper', 'basalt'] },
  { id: 'R27', name: 'Giant number plate', job: 'Hero plate with one giant annual figure.', family: 'hero-stat', tags: ['giant'], sizes: [A4P], defaultSize: 'a4-portrait', copy: { figure: '112', figureUnit: 'apartments', finding: SKY.short, body: SKY.facts } },
  { id: 'R28', name: 'Dual KPI spread', job: 'Two giant figures across a landscape spread.', family: 'figure-grid', tags: ['giant', 'data'], sizes: [SPREAD, A4L], defaultSize: 'a4-spread', recipe: { family: 'figure-grid', figures: 2 } },
  { id: 'R29', name: 'Triple KPI index', job: 'Three KPI figures in a report index.', family: 'figure-grid', tags: ['giant', 'data'], sizes: [A4P], defaultSize: 'a4-portrait', recipe: { family: 'figure-grid', figures: 3 } },
  { id: 'R30', name: 'Hairline ledger table', job: 'Visible hairline table of project results.', family: 'spec-columns', tags: ['data', 'editorial'], sizes: [A4P, A4L], defaultSize: 'a4-portrait' },
  { id: 'R31', name: 'ESG impact spread', job: 'Community housing impact for the annual report.', family: 'impact', tags: ['data', 'giant'], sizes: [A4P, SPREAD], defaultSize: 'a4-portrait' },
  { id: 'R32', name: 'Delivery pipeline', job: 'Annual delivery pipeline timeline.', family: 'pipeline', tags: ['data'], sizes: [A4L, A4P], defaultSize: 'a4-landscape' },
  { id: 'R33', name: 'Chairman Q and A', job: 'Director questions and answers.', family: 'qa', tags: ['editorial'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'R34', name: 'Pull-quote retention', job: 'Retention beat with a pull quote.', family: 'quote-edge', tags: ['editorial', 'photo'], sizes: [A4P], defaultSize: 'a4-portrait', photoSlots: 1 },
  { id: 'R35', name: 'Full-bleed divider', job: 'Chapter divider with a full colour field.', family: 'chapter', tags: ['covers'], sizes: [A4P, A4L], defaultSize: 'a4-portrait', defaultSurface: 'cobalt', surfaces: printDark },
  { id: 'R36', name: 'Land-lot yield', job: 'Lot area and yield breakdown.', family: 'lot-bars', tags: ['data', 'giant'], sizes: [A4P], defaultSize: 'a4-portrait', layout: { drawing: true, lotStyle: 'angled' } },
  { id: 'R37', name: 'Two-column essay', job: 'Monograph essay in two columns.', family: 'marginalia', tags: ['editorial'], sizes: [A4P, SPREAD], defaultSize: 'a4-portrait' },
  { id: 'R38', name: 'Portfolio summary', job: 'Project portfolio summary grid.', family: 'facts-stack', tags: ['data'], sizes: [A4P, A4L], defaultSize: 'a4-portrait' },
  { id: 'R39', name: 'Director letter report', job: 'Opening letter from the director.', family: 'letter', tags: ['editorial'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'R40', name: 'Risk register', job: 'Plain-language risk notes.', family: 'risk', tags: ['editorial'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'R41', name: 'Sky Gardens chapter', job: 'Project chapter for Sky Gardens.', family: 'briefing', tags: ['photo', 'editorial'], sizes: [A4P], defaultSize: 'a4-portrait', photoSlots: 1 },
  { id: 'R42', name: 'Weedon Street chapter', job: 'Land subdivision chapter with lot bars.', family: 'lot-bars', tags: ['data'], sizes: [A4P], defaultSize: 'a4-portrait', layout: { drawing: true } },
  { id: 'R43', name: 'Menser Street chapter', job: 'Approval chapter for 23 lots.', family: 'hero-stat', tags: ['giant'], sizes: [A4P], defaultSize: 'a4-portrait', copy: { figure: '23', figureUnit: 'lots', finding: MENSER.short, body: MENSER.facts } },
  { id: 'R44', name: 'Trudgian Street chapter', job: 'Approval chapter for 42 homes.', family: 'hero-stat', tags: ['giant'], sizes: [A4P], defaultSize: 'a4-portrait', copy: { figure: '42', figureUnit: 'homes', finding: TRUDGIAN.short, body: TRUDGIAN.facts } },
  { id: 'R45', name: 'Year in figures', job: 'Four annual figures on one page.', family: 'figure-grid', tags: ['giant', 'data'], sizes: [A4P], defaultSize: 'a4-portrait', recipe: { family: 'figure-grid', figures: 4 } },
  { id: 'R46', name: 'Contents ledger', job: 'Annual-report contents as a ledger.', family: 'facts-stack', tags: ['editorial'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'R47', name: 'Governance note', job: 'Short governance statement.', family: 'statement', tags: ['editorial'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'R48', name: 'Outlook page', job: 'Forward outlook with a quiet finding.', family: 'breather', tags: ['editorial'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'R49', name: 'Photo essay dusk', job: 'Dusk photograph essay for the report.', family: 'photo-band', tags: ['photo'], sizes: [A4P, A4L], defaultSize: 'a4-portrait', photoSlots: 1 },
  { id: 'R50', name: 'Window reveal report', job: 'Report opener with a lit window.', family: 'window-reveal', tags: ['photo', 'covers'], sizes: [A4P], defaultSize: 'a4-portrait', photoSlots: 1 },
  { id: 'R51', name: 'Split narrative wide', job: 'Landscape narrative beside a masked photo.', family: 'dusk-split', tags: ['photo', 'editorial'], sizes: [A4L, SPREAD], defaultSize: 'a4-landscape', photoSlots: 1 },
  { id: 'R52', name: 'Compare projects', job: 'Project comparison rows.', family: 'compare-rows', tags: ['data'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'R53', name: 'Process report', job: 'How Dreamline works, set for the report.', family: 'process', tags: ['data'], sizes: [A4P], defaultSize: 'a4-portrait', layout: { stages: 5 } },
  { id: 'R54', name: 'Progress report', job: 'Delivery progress marks.', family: 'progress', tags: ['data'], sizes: [A4P], defaultSize: 'a4-portrait', layout: { stages: 4 } },
  { id: 'R55', name: 'Deal structure', job: 'How land is brought into the pipeline.', family: 'deal-sheet', tags: ['data'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'R56', name: 'Suburb context report', job: 'Suburb essay for a project chapter.', family: 'suburb-context', tags: ['photo'], sizes: [A4P], defaultSize: 'a4-portrait', photoSlots: 1 },
  { id: 'R57', name: 'Apartment frame report', job: 'Framed apartment photograph.', family: 'apartment-frame', tags: ['photo'], sizes: [A4P], defaultSize: 'a4-portrait', photoSlots: 1 },
  { id: 'R58', name: 'Materials report', job: 'Material notes for a completed project.', family: 'materials', tags: ['photo'], sizes: [A4P], defaultSize: 'a4-portrait', photoSlots: 1 },
  { id: 'R59', name: 'Beliefs report', job: 'The five beliefs as a report page.', family: 'belief-stack', tags: ['editorial'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'R60', name: 'L-frame report', job: 'Hairline frame around a report statement.', family: 'lframe', tags: ['editorial'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'R61', name: 'Stepped facade report', job: 'Massing study for a tower project.', family: 'stepped-strip', tags: ['data'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'R62', name: 'Lot divider report', job: 'Report page split by a subdivision drawing.', family: 'lot-divider', tags: ['data'], sizes: [A4P], defaultSize: 'a4-portrait', layout: { drawing: true } },
  { id: 'R63', name: 'Side column report', job: 'Narrow notes beside a project photograph.', family: 'side-column', tags: ['photo'], sizes: [A4P], defaultSize: 'a4-portrait', photoSlots: 1 },
  { id: 'R64', name: 'Twin photo report', job: 'Two project photographs on one page.', family: 'compare-photos', tags: ['photo'], sizes: [A4L], defaultSize: 'a4-landscape', photoSlots: 2 },
  { id: 'R65', name: 'Invite report close', job: 'Closing invitation from the director.', family: 'invite', tags: ['editorial'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'R66', name: 'Lockup close', job: 'Final report page with logo and legal line.', family: 'lockup', tags: ['covers'], sizes: [A4P], defaultSize: 'a4-portrait', defaultSurface: 'basalt', surfaces: printDark },
  { id: 'R67', name: 'Landscape KPI', job: 'Landscape giant figure with finding.', family: 'stat', tags: ['giant'], sizes: [A4L], defaultSize: 'a4-landscape' },
  { id: 'R68', name: 'Spread essay', job: 'Wide monograph essay across a spread.', family: 'marginalia', tags: ['editorial'], sizes: [SPREAD], defaultSize: 'a4-spread' },
  { id: 'R69', name: 'Impact figures', job: 'Three impact figures for the year.', family: 'impact', tags: ['giant', 'data'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'R70', name: 'Pipeline landscape', job: 'Landscape delivery pipeline.', family: 'pipeline', tags: ['data'], sizes: [A4L, SPREAD], defaultSize: 'a4-landscape' },
  { id: 'R71', name: 'Quote plate report', job: 'Quiet quote plate between chapters.', family: 'breather', tags: ['editorial'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'R72', name: 'Photo card report', job: 'Captioned dusk photograph.', family: 'photo-card', tags: ['photo'], sizes: [A4P], defaultSize: 'a4-portrait', photoSlots: 1 },
  { id: 'R73', name: 'Suburb lockup report', job: 'Suburb lockup opening a project chapter.', family: 'suburb-lockup', tags: ['covers'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'R74', name: 'Spec matrix report', job: 'Specification matrix for a completed project.', family: 'spec-columns', tags: ['data'], sizes: [A4L], defaultSize: 'a4-landscape' },
  { id: 'R75', name: 'Report back cover', job: 'Back cover with contact and legal line.', family: 'lockup', tags: ['covers'], sizes: [A4P], defaultSize: 'a4-portrait', defaultSurface: 'cobalt', surfaces: printDark },
]

const LAND: Spec[] = [
  { id: 'L26', name: 'Suburb opportunity brief', job: 'One-page brief on a suburb opportunity.', family: 'suburb-context', tags: ['editorial', 'photo'], sizes: [A4P, A5], defaultSize: 'a4-portrait', photoSlots: 1 },
  { id: 'L27', name: 'DL landowner mailer', job: 'DL mailer introducing a conversation.', family: 'invite', tags: ['editorial'], sizes: [DL, A5], defaultSize: 'dl' },
  { id: 'L28', name: 'A5 landowner mailer', job: 'A5 mailer with the landowner line.', family: 'statement', tags: ['covers'], sizes: [A5, A4P], defaultSize: 'a5', copy: { title: 'Land into addresses', body: COMPANY.who } },
  { id: 'L29', name: 'Site acquisition flyer', job: 'Flyer for a site Dreamline wants to acquire.', family: 'teaser', tags: ['photo'], sizes: [A4P, A5], defaultSize: 'a4-portrait', photoSlots: 1 },
  { id: 'L30', name: 'JV structure sheet', job: 'Plain sheet setting out a joint-venture structure.', family: 'deal-sheet', tags: ['data'], sizes: [A4P, A4L], defaultSize: 'a4-portrait' },
  { id: 'L31', name: 'Council one-pager', job: 'Stakeholder one-pager for council.', family: 'briefing', tags: ['editorial'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'L32', name: 'A3 campaign poster', job: 'A3 poster with the landowner line.', family: 'lockup', tags: ['covers'], sizes: [A3, A4P], defaultSize: 'a3', defaultSurface: 'cobalt', surfaces: printDark },
  { id: 'L33', name: 'LinkedIn campaign banner', job: 'Wide banner for a landowner campaign.', family: 'statement', tags: ['linkedin'], sizes: [LI], defaultSize: 'linkedin' },
  { id: 'L34', name: 'Web banner', job: 'Short web banner with the main line.', family: 'lockup', tags: ['covers'], sizes: [LI], defaultSize: 'linkedin', defaultSurface: 'basalt', surfaces: printDark },
  { id: 'L35', name: 'Development process', job: 'Walkthrough from first talk to a date.', family: 'process', tags: ['data'], sizes: [A4P], defaultSize: 'a4-portrait', layout: { stages: 5 } },
  { id: 'L36', name: 'Approval to address', job: 'Case study from approval to addresses.', family: 'pipeline', tags: ['data'], sizes: [A4P, A4L], defaultSize: 'a4-portrait' },
  { id: 'L37', name: 'Lot yield mailer', job: 'Mailer showing a subdivision yield.', family: 'lot-bars', tags: ['data'], sizes: [A4P, DL], defaultSize: 'a4-portrait', layout: { drawing: true } },
  { id: 'L38', name: 'Options letter', job: 'Letter setting out three ways to deal.', family: 'letter', tags: ['editorial'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'L39', name: 'Site walk invite', job: 'Invitation to walk the site.', family: 'invite', tags: ['editorial'], sizes: [A5, DL], defaultSize: 'a5' },
  { id: 'L40', name: 'Progress steps A5', job: 'A5 card of conversation steps.', family: 'progress', tags: ['data'], sizes: [A5, A4P], defaultSize: 'a5', layout: { stages: 4, strip: 'vertical' } },
  { id: 'L41', name: 'Stakeholder Q and A', job: 'Questions landowners usually ask.', family: 'qa', tags: ['editorial'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'L42', name: 'Risk note landowner', job: 'Plain notes on timing and approval.', family: 'risk', tags: ['editorial'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'L43', name: 'Dusk site photo', job: 'Site photograph with a short caption.', family: 'photo-card', tags: ['photo'], sizes: [A4P, SQ], defaultSize: 'a4-portrait', photoSlots: 1 },
  { id: 'L44', name: 'Window reveal mailer', job: 'Mailer with a lit window on dusk.', family: 'window-reveal', tags: ['photo'], sizes: [A5, A4P], defaultSize: 'a5', photoSlots: 1 },
  { id: 'L45', name: 'Compare options', job: 'Direct sale, approval, or develop together.', family: 'compare-rows', tags: ['data'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'L46', name: 'Fact stack mailer', job: 'Three facts for a landowner pack.', family: 'facts-stack', tags: ['data'], sizes: [A4P, A5], defaultSize: 'a4-portrait' },
  { id: 'L47', name: 'Giant lots flyer', job: 'Flyer led by a lot-count figure.', family: 'hero-stat', tags: ['giant', 'data'], sizes: [A4P, A5], defaultSize: 'a4-portrait', copy: { figure: '6', figureUnit: 'lots', finding: WEEDON.short, body: WEEDON.facts } },
  { id: 'L48', name: 'Homes approved flyer', job: 'Flyer for a 42-home approval.', family: 'stat', tags: ['giant'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'L49', name: 'Chapter landowner', job: 'Campaign chapter divider.', family: 'chapter', tags: ['covers'], sizes: [A4P], defaultSize: 'a4-portrait', defaultSurface: 'basalt', surfaces: printDark },
  { id: 'L50', name: 'Quote landowner', job: 'Landowner quote on a dusk edge.', family: 'quote-edge', tags: ['editorial', 'photo'], sizes: [A4P], defaultSize: 'a4-portrait', photoSlots: 1 },
  { id: 'L51', name: 'Beliefs mailer', job: 'The five beliefs for a landowner pack.', family: 'belief-stack', tags: ['editorial'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'L52', name: 'L-frame flyer', job: 'Hairline frame around a landowner line.', family: 'lframe', tags: ['editorial'], sizes: [A4P, A5], defaultSize: 'a4-portrait' },
  { id: 'L53', name: 'Lot divider flyer', job: 'Flyer split by a lot drawing.', family: 'lot-divider', tags: ['data'], sizes: [A4P], defaultSize: 'a4-portrait', layout: { drawing: true } },
  { id: 'L54', name: 'Side column brief', job: 'Brief with a photo and a notes column.', family: 'side-column', tags: ['photo'], sizes: [A4P], defaultSize: 'a4-portrait', photoSlots: 1 },
  { id: 'L55', name: 'Twin photo flyer', job: 'Two site photographs on one flyer.', family: 'compare-photos', tags: ['photo'], sizes: [A4L, A4P], defaultSize: 'a4-landscape', photoSlots: 2 },
  { id: 'L56', name: 'Stepped massing flyer', job: 'Massing graphic for a townhouse site.', family: 'stepped-strip', tags: ['data'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'L57', name: 'Spec columns flyer', job: 'Site specifications in three columns.', family: 'spec-columns', tags: ['data'], sizes: [A4P, A4L], defaultSize: 'a4-portrait' },
  { id: 'L58', name: 'Suburb lockup flyer', job: 'Suburb lockup for a local campaign.', family: 'suburb-lockup', tags: ['covers'], sizes: [A4P, A5], defaultSize: 'a4-portrait' },
  { id: 'L59', name: 'Apartment frame flyer', job: 'Framed apartment image for a campaign.', family: 'apartment-frame', tags: ['photo'], sizes: [A4P], defaultSize: 'a4-portrait', photoSlots: 1 },
  { id: 'L60', name: 'Materials flyer', job: 'Material notes for a proposed scheme.', family: 'materials', tags: ['photo'], sizes: [A4P], defaultSize: 'a4-portrait', photoSlots: 1 },
  { id: 'L61', name: 'Breather mailer', job: 'Quiet mailer with one line.', family: 'breather', tags: ['editorial'], sizes: [DL, A5], defaultSize: 'dl' },
  { id: 'L62', name: 'Impact landowner', job: 'What a completed project leaves in the suburb.', family: 'impact', tags: ['data'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'L63', name: 'Figure grid flyer', job: 'Four site figures on one flyer.', family: 'figure-grid', tags: ['giant', 'data'], sizes: [A4P], defaultSize: 'a4-portrait', recipe: { family: 'figure-grid', figures: 4 } },
  { id: 'L64', name: 'Marginalia brief', job: 'Brief with a side note for the landowner.', family: 'marginalia', tags: ['editorial'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'L65', name: 'Dusk split flyer', job: 'Photo split flyer for a site.', family: 'dusk-split', tags: ['photo'], sizes: [A4P, A4L], defaultSize: 'a4-portrait', photoSlots: 1 },
  { id: 'L66', name: 'Twin window flyer', job: 'Two window photographs on a flyer.', family: 'twin-window', tags: ['photo'], sizes: [A4P], defaultSize: 'a4-portrait', photoSlots: 2 },
  { id: 'L67', name: 'Site sign A3', job: 'A3 site sign with project and web address.', family: 'sign', tags: ['covers'], sizes: [A3, SIGN], defaultSize: 'a3' },
  { id: 'L68', name: 'Landscape JV sheet', job: 'Landscape partner sheet.', family: 'deal-sheet', tags: ['data'], sizes: [A4L], defaultSize: 'a4-landscape' },
  { id: 'L69', name: 'DL closer', job: 'DL closer with contact details.', family: 'invite', tags: ['editorial'], sizes: [DL], defaultSize: 'dl', copy: { title: 'Start a conversation', body: COMPANY.contact } },
  { id: 'L70', name: 'A5 closer', job: 'A5 closer with the main line.', family: 'lockup', tags: ['covers'], sizes: [A5], defaultSize: 'a5', defaultSurface: 'cobalt', surfaces: printDark },
  { id: 'L71', name: 'Photo band mailer', job: 'DL mailer with a dusk band.', family: 'photo-band', tags: ['photo'], sizes: [DL, A5], defaultSize: 'dl', photoSlots: 1 },
  { id: 'L72', name: 'Statement A3', job: 'A3 statement poster.', family: 'statement', tags: ['covers'], sizes: [A3], defaultSize: 'a3', defaultSurface: 'basalt', surfaces: printDark },
  { id: 'L73', name: 'Pipeline landowner', job: 'What happens after a site is secured.', family: 'pipeline', tags: ['data'], sizes: [A4P], defaultSize: 'a4-portrait' },
  { id: 'L74', name: 'Briefing A5', job: 'A5 briefing card.', family: 'briefing', tags: ['editorial'], sizes: [A5, A4P], defaultSize: 'a5' },
  { id: 'L75', name: 'Campaign closer', job: 'Final campaign page with contact and logo.', family: 'lockup', tags: ['covers'], sizes: [A4P, A3], defaultSize: 'a4-portrait', defaultSurface: 'cobalt', surfaces: printDark },
]

export const MORE_TEMPLATES: TemplateDef[] = [
  ...SOCIAL.map((spec) => fromSpec('social', spec)),
  ...BROCHURE.map((spec) => fromSpec('brochure', spec)),
  ...REPORT.map((spec) => fromSpec('report', spec)),
  ...LAND.map((spec) => fromSpec('landowner', spec)),
]
