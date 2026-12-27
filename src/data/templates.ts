import { COMPANY, DATE_LINE, PROJECTS, STORY_LONG, STORY_SHORT } from './copy'
import { A3, A4L, A4P, A5, DL, LI, LI_COVER, PT, PT34, SQ, SPREAD, STORY } from './sizes'
import { LIBRARY } from './library'
import { EXTRA_TEMPLATES } from './templates-extra'
import { slotsPresent } from '../lib/slots'
import type { Topic, StyleTag } from '../types'
import { copyDefaultsFor } from '../lib/copySlots'
import { mergeLayout } from '../lib/layout'
import type { FormatId, LayoutState, SizeSpec, TemplateDef } from '../types'

const BASE_TEMPLATES: TemplateDef[] = [
  {
    id: 'S01',
    code: 'S01',
    name: 'Window reveal',
    category: 'social',
    job: 'A lit window inside a quieter dusk photo.',
    useFor: 'Use for: Square dusk post with one lit window and a short caption',
    sizes: [SQ, PT],
    defaultSize: 'square',
    surfaces: ['basalt', 'cobalt', 'paper'],
    defaultSurface: 'basalt',
    accentAllowed: true,
    photoSlots: 1,
    logo: 'svg',
    slots: [
      { key: 'title', label: 'Title', kind: 'title', max: 42 },
      { key: 'caption', label: 'Caption', kind: 'caption', max: 72 },
    ],
    defaultCopy: {
      title: 'Who left the lights on?',
      caption: 'Sky Gardens, 1 to 5 Cremin Street, Upper Mount Gravatt',
    },
    defaultLayout: { maskAnchor: 'upper-right', maskWidth: 64, maskMirror: false },
  },
  {
    id: 'S02',
    code: 'S02',
    name: 'Dusk split',
    category: 'social',
    job: 'A large photo with a calm colour base.',
    useFor: 'Use for: Portrait dusk split with photo above a colour base',
    sizes: [PT, SQ],
    defaultSize: 'portrait',
    surfaces: ['basalt', 'cobalt', 'paper'],
    defaultSurface: 'basalt',
    accentAllowed: true,
    photoSlots: 1,
    logo: 'svg',
    slots: [
      { key: 'title', label: 'Title', kind: 'title', max: 36 },
      { key: 'caption', label: 'Caption', kind: 'caption', max: 56 },
      { key: 'address', label: 'Address', kind: 'caption', max: 56 },
    ],
    defaultCopy: {
      title: 'We’d live here',
      caption: 'Sky Gardens · 112 apartments in two towers',
      address: '1 to 5 Cremin Street, Upper Mount Gravatt',
    },
    defaultLayout: { photoSide: 'top', splitRatio: 62 },
  },
  {
    id: 'S03',
    code: 'S03',
    name: 'Giant figure',
    category: 'social',
    job: 'One true figure, read in a second.',
    useFor: 'Use for: Giant lot-count figure beside a subdivision drawing',
    sizes: [SQ, PT, LI],
    defaultSize: 'square',
    surfaces: ['cobalt', 'basalt', 'paper'],
    defaultSurface: 'cobalt',
    accentAllowed: true,
    photoSlots: 0,
    logo: 'svg',
    slots: [
      { key: 'figure', label: 'Giant number', kind: 'figure', max: 8 },
      { key: 'figureUnit', label: 'Unit', kind: 'caption', max: 24 },
      { key: 'finding', label: 'Finding', kind: 'title', max: 36 },
      { key: 'credit', label: 'Credit', kind: 'body', max: 140, multiline: true },
      { key: 'drawingNote', label: 'Drawing note', kind: 'caption', max: 40 },
    ],
    defaultCopy: {
      figure: '6',
      figureUnit: 'lots',
      finding: '1 block into 6 lots',
      credit: PROJECTS[2].line,
      drawingNote: 'Drawing, not a survey plan.',
    },
    defaultLayout: { figurePos: 'left', drawing: true, drawingSide: 'right', lotStyle: 'angled' },
  },
  {
    id: 'S04',
    code: 'S04',
    name: 'Belief card',
    category: 'social',
    job: 'One belief, or all five in stacked bands.',
    useFor: 'Use for: Belief card with one line, or five stacked belief bands',
    sizes: [PT, SQ, STORY],
    defaultSize: 'portrait',
    surfaces: ['paper', 'mist', 'cobalt', 'basalt'],
    defaultSurface: 'paper',
    accentAllowed: true,
    photoSlots: 0,
    logo: 'svg',
    slots: [
      { key: 'belief', label: 'Belief', kind: 'title', max: 28 },
      { key: 'line', label: 'Line under', kind: 'body', max: 80, multiline: true },
    ],
    defaultCopy: {
      belief: 'Say it. Do it.',
      line: DATE_LINE,
    },
    defaultLayout: { beliefMode: 'single', align: 'left' },
  },
  {
    id: 'S05',
    code: 'S05',
    name: 'Project showcase',
    category: 'social',
    job: 'Landscape split for LinkedIn.',
    useFor: 'Use for: LinkedIn project showcase with photo beside a finding',
    sizes: [LI, LI_COVER],
    defaultSize: 'linkedin',
    surfaces: ['paper', 'basalt', 'cobalt'],
    defaultSurface: 'paper',
    accentAllowed: true,
    photoSlots: 1,
    logo: 'svg',
    slots: [
      { key: 'project', label: 'Project', kind: 'title', max: 28 },
      { key: 'finding', label: 'Finding', kind: 'body', max: 70 },
      { key: 'credit', label: 'Credit', kind: 'caption', max: 90 },
    ],
    defaultCopy: {
      project: 'Sky Gardens',
      finding: PROJECTS[0].short,
      credit: PROJECTS[0].credit,
    },
    defaultLayout: { photoSide: 'left', join: 'straight', splitRatio: 55 },
  },
  {
    id: 'S06',
    code: 'S06',
    name: 'Loud line',
    category: 'social',
    job: 'A whole page of colour and one line.',
    useFor: 'Use for: Full-colour social page with one loud line',
    sizes: [SQ, LI, STORY],
    defaultSize: 'square',
    surfaces: ['cobalt', 'basalt', 'paper'],
    defaultSurface: 'cobalt',
    accentAllowed: true,
    photoSlots: 0,
    logo: 'svg',
    slots: [
      { key: 'line', label: 'Line', kind: 'title', max: 28 },
      { key: 'supporting', label: 'Supporting line', kind: 'body', max: 110, multiline: true },
      { key: 'web', label: 'Web address', kind: 'caption', max: 40 },
    ],
    defaultCopy: {
      line: 'Land into addresses',
      supporting: 'We find land, secure approval and turn it into addresses across Brisbane.',
      web: COMPANY.website,
    },
    defaultLayout: { graphic: true, graphicCorner: 'lower-right', textPos: 'centre' },
  },
  {
    id: 'B01',
    code: 'B01',
    name: 'Masked hero cover',
    category: 'brochure',
    job: 'Cover with the brand window over a dusk photo.',
    useFor: 'Use for: Full-bleed dusk brochure cover with vertical title band',
    sizes: [A4P, SPREAD],
    defaultSize: 'a4-portrait',
    surfaces: ['cobalt', 'basalt'],
    defaultSurface: 'cobalt',
    accentAllowed: true,
    photoSlots: 1,
    logo: 'name',
    slots: [
      { key: 'mainLine', label: 'Main line', kind: 'title', max: 24, multiline: true },
      { key: 'name', label: 'Company name', kind: 'label', max: 32 },
      { key: 'descriptor', label: 'Descriptor', kind: 'caption', max: 48 },
    ],
    defaultCopy: {
      mainLine: 'Life,\nbetter placed',
      name: COMPANY.name,
      descriptor: COMPANY.descriptor,
    },
    defaultLayout: { maskAnchor: 'lower-left', maskWidth: 38, maskMirror: false },
  },
  {
    id: 'B02',
    code: 'B02',
    name: 'L-frame feature',
    category: 'brochure',
    job: 'Photo inside an L of solid colour.',
    useFor: 'Use for: Brochure feature with photo inside an L of colour',
    sizes: [SPREAD, A4P],
    defaultSize: 'a4-spread',
    surfaces: ['cobalt', 'basalt', 'mist', 'paper'],
    defaultSurface: 'cobalt',
    accentAllowed: true,
    photoSlots: 1,
    logo: 'none',
    slots: [
      { key: 'heading', label: 'Heading', kind: 'title', max: 56, multiline: true },
      { key: 'body', label: 'Body', kind: 'body', max: 260, multiline: true },
      { key: 'caption', label: 'Caption', kind: 'caption', max: 80 },
    ],
    defaultCopy: {
      heading: 'Homes and land in Brisbane',
      body: 'Dreamline Developments develops apartments, land subdivisions, townhouses and lowset and highset houses. We start with the site and the people who will live there, and we work plainly with the landowners, partners and buyers involved.',
      caption: 'Sky Gardens, Upper Mount Gravatt, developed by Dreamline Developments.',
    },
    defaultLayout: { lSide: 'left', sideBand: 32, bottomBand: 16 },
  },
  {
    id: 'B03',
    code: 'B03',
    name: 'Twin window pairing',
    category: 'brochure',
    job: 'Two facing window masks, one pair of photos.',
    useFor: 'Use for: Spread pairing two facing window photographs',
    sizes: [SPREAD],
    defaultSize: 'a4-spread',
    surfaces: ['paper', 'basalt', 'cobalt'],
    defaultSurface: 'paper',
    accentAllowed: true,
    photoSlots: 2,
    logo: 'none',
    slots: [
      { key: 'heading', label: 'Heading', kind: 'title', max: 42 },
      { key: 'captionA', label: 'Caption, left', kind: 'caption', max: 48 },
      { key: 'captionB', label: 'Caption, right', kind: 'caption', max: 48 },
    ],
    defaultCopy: {
      heading: 'Two towers. 112 front doors.',
      captionA: 'Sky Gardens, the entry',
      captionB: 'Sky Gardens, a balcony at dusk',
    },
    defaultLayout: { pairPos: 'centred', gap: 6 },
  },
  {
    id: 'B04',
    code: 'B04',
    name: 'Asymmetric editorial story',
    category: 'brochure',
    job: 'Photo page beside two reading columns.',
    useFor: 'Use for: Editorial story with a photo page beside two reading columns',
    sizes: [SPREAD, A4P],
    defaultSize: 'a4-spread',
    surfaces: ['paper', 'white'],
    defaultSurface: 'paper',
    accentAllowed: true,
    photoSlots: 1,
    logo: 'none',
    slots: [
      { key: 'heading', label: 'Heading', kind: 'title', max: 42 },
      { key: 'opening', label: 'Opening line', kind: 'body', max: 170, multiline: true },
      { key: 'body', label: 'Body', kind: 'body', max: 900, multiline: true },
      { key: 'pull', label: 'Pull line', kind: 'title', max: 28 },
    ],
    defaultCopy: {
      heading: 'Placed where people can live well',
      opening: STORY_SHORT,
      body: STORY_LONG.join('\n\n'),
      pull: 'Life, better placed',
    },
    defaultLayout: { photoSide: 'left', photoEdge: 'window' },
  },
  {
    id: 'B05',
    code: 'B05',
    name: 'Project facts spread',
    category: 'brochure',
    job: 'Four projects, equal columns.',
    useFor: 'Use for: Four-project facts spread in equal columns',
    sizes: [SPREAD],
    defaultSize: 'a4-spread',
    surfaces: ['paper', 'mist'],
    defaultSurface: 'paper',
    accentAllowed: false,
    photoSlots: 1,
    logo: 'none',
    slots: [
      { key: 'heading', label: 'Heading', kind: 'title', max: 40 },
      { key: 'p1name', label: 'Project 1 name', kind: 'title', max: 28 },
      { key: 'p1facts', label: 'Project 1 facts', kind: 'body', max: 160, multiline: true },
      { key: 'p1credit', label: 'Project 1 credit', kind: 'caption', max: 80 },
      { key: 'p2name', label: 'Project 2 name', kind: 'title', max: 28 },
      { key: 'p2facts', label: 'Project 2 facts', kind: 'body', max: 200, multiline: true },
      { key: 'p2credit', label: 'Project 2 credit', kind: 'caption', max: 90 },
      { key: 'p3name', label: 'Project 3 name', kind: 'title', max: 28 },
      { key: 'p3facts', label: 'Project 3 facts', kind: 'body', max: 220, multiline: true },
      { key: 'p3credit', label: 'Project 3 credit', kind: 'caption', max: 80 },
      { key: 'p4name', label: 'Project 4 name', kind: 'title', max: 28 },
      { key: 'p4facts', label: 'Project 4 facts', kind: 'body', max: 200, multiline: true },
      { key: 'p4credit', label: 'Project 4 credit', kind: 'caption', max: 90 },
    ],
    defaultCopy: {
      heading: 'Projects we have worked on',
      p1name: PROJECTS[0].name,
      p1facts: PROJECTS[0].facts,
      p1credit: PROJECTS[0].credit,
      p2name: PROJECTS[1].name,
      p2facts: PROJECTS[1].facts,
      p2credit: PROJECTS[1].credit,
      p3name: PROJECTS[2].name,
      p3facts: PROJECTS[2].facts,
      p3credit: PROJECTS[2].credit,
      p4name: PROJECTS[3].name,
      p4facts: PROJECTS[3].facts,
      p4credit: PROJECTS[3].credit,
    },
    defaultLayout: { photoOn: true },
  },
  {
    id: 'B06',
    code: 'B06',
    name: 'Closing lockup',
    category: 'brochure',
    job: 'Last page: contact, main line, logo once.',
    useFor: 'Use for: Brochure closer with contact, main line and logo once',
    sizes: [A4P, A4L],
    defaultSize: 'a4-portrait',
    surfaces: ['cobalt', 'basalt'],
    defaultSurface: 'cobalt',
    accentAllowed: true,
    photoSlots: 0,
    logo: 'svg',
    slots: [
      { key: 'heading', label: 'Heading', kind: 'title', max: 32 },
      { key: 'contact', label: 'Contact', kind: 'body', max: 90, multiline: true },
      { key: 'mainLine', label: 'Main line', kind: 'title', max: 24 },
      { key: 'legal', label: 'Legal', kind: 'caption', max: 120, multiline: true },
      { key: 'disclaimer', label: 'Disclaimer', kind: 'caption', max: 40 },
    ],
    defaultCopy: {
      heading: 'Start a conversation',
      contact: COMPANY.contact,
      mainLine: 'Life, better placed',
      legal: COMPANY.legal,
      disclaimer: COMPANY.disclaimer,
    },
    defaultLayout: { logoPos: 'lower-left', graphic: true, graphicCorner: 'upper-right' },
  },
  {
    id: 'R01',
    code: 'R01',
    name: 'Three-speed snapshot',
    category: 'report',
    job: 'Heading, figures, then body. Built for skimmers.',
    useFor: 'Use for: Annual snapshot with heading, figures, then body',
    sizes: [A4P, A4L],
    defaultSize: 'a4-portrait',
    surfaces: ['paper', 'basalt'],
    defaultSurface: 'paper',
    accentAllowed: true,
    photoSlots: 1,
    logo: 'none',
    slots: [
      { key: 'heading', label: 'Heading', kind: 'title', max: 56, multiline: true },
      { key: 'f1', label: 'Figure 1', kind: 'figure', max: 12 },
      { key: 'f1line', label: 'Figure 1 line', kind: 'body', max: 48 },
      { key: 'f2', label: 'Figure 2', kind: 'figure', max: 12 },
      { key: 'f2line', label: 'Figure 2 line', kind: 'body', max: 48 },
      { key: 'f3', label: 'Figure 3', kind: 'figure', max: 12 },
      { key: 'f3line', label: 'Figure 3 line', kind: 'body', max: 48 },
      { key: 'f4', label: 'Figure 4', kind: 'figure', max: 12 },
      { key: 'f4line', label: 'Figure 4 line', kind: 'body', max: 48 },
      { key: 'body', label: 'Body', kind: 'body', max: 700, multiline: true },
    ],
    defaultCopy: {
      heading: 'A year of land, approval and addresses',
      f1: '112',
      f1line: 'apartments at Sky Gardens',
      f2: '6',
      f2line: 'lots at Weedon Street',
      f3: '23',
      f3line: 'lots approved at Menser Street',
      f4: '42',
      f4line: 'homes approved at Trudgian Street',
      body: 'Sky Gardens, Upper Mount Gravatt, developed by Dreamline Developments. Weedon Street, Mansfield, a land subdivision, 1 block into 6 lots, developed by Dreamline Developments. 58 Menser Street, approval secured for 23 lots by Menser Projects, led by our director, site then sold. 1 Trudgian Street, approval secured by Dreamline Developments for 42 homes, site then sold.\n\nA skimmer reads the heading and the figures. A careful reader goes on to this text.',
    },
    defaultLayout: { figureCount: 3, figureRow: 'above', photoOn: false },
  },
  {
    id: 'R02',
    code: 'R02',
    name: 'Figure and finding',
    category: 'report',
    job: 'One large figure with its meaning beside it.',
    useFor: 'Use for: Report page with one giant figure and its finding',
    sizes: [A4P],
    defaultSize: 'a4-portrait',
    surfaces: ['paper', 'basalt'],
    defaultSurface: 'paper',
    accentAllowed: true,
    photoSlots: 0,
    logo: 'none',
    slots: [
      { key: 'figure', label: 'Giant number', kind: 'figure', max: 12 },
      { key: 'figureUnit', label: 'Unit', kind: 'caption', max: 28 },
      { key: 'finding', label: 'Finding', kind: 'title', max: 48, multiline: true },
      { key: 'body', label: 'Body', kind: 'body', max: 700, multiline: true },
    ],
    defaultCopy: {
      figure: '112',
      figureUnit: 'apartments',
      finding: 'Sky Gardens, two towers, Upper Mount Gravatt',
      body: 'Sky Gardens, 1 to 5 Cremin Street, Upper Mount Gravatt, developed by Dreamline Developments. 112 apartments in two towers.\n\nWe start with the site and the suburb, we set out the options plainly, and the people we deal with talk directly with our director. Dreamline Developments is a Brisbane property developer. We find land, secure approval and turn it into addresses.',
    },
    defaultLayout: { figurePos: 'left', panel: 'mist' },
  },
  {
    id: 'R03',
    code: 'R03',
    name: 'Split narrative',
    category: 'report',
    job: 'Body text beside a masked dusk photo.',
    useFor: 'Use for: Report narrative beside a masked dusk photograph',
    sizes: [A4P, A4L],
    defaultSize: 'a4-portrait',
    surfaces: ['paper'],
    defaultSurface: 'paper',
    accentAllowed: true,
    photoSlots: 1,
    logo: 'none',
    slots: [
      { key: 'heading', label: 'Heading', kind: 'title', max: 48, multiline: true },
      { key: 'body', label: 'Body', kind: 'body', max: 900, multiline: true },
      { key: 'caption', label: 'Caption', kind: 'caption', max: 72 },
    ],
    defaultCopy: {
      heading: 'We start with the site and the people who will live there',
      body: 'Place first. Every project starts with where it sits: the street, the suburb and the people who will live there.\n\nPlain dealing. Clear options, clear steps and a direct conversation with the director.\n\nA range of homes. Apartments, land subdivisions, townhouses and lowset and highset houses.',
      caption: 'Sky Gardens, Upper Mount Gravatt, developed by Dreamline Developments.',
    },
    defaultLayout: { photoSide: 'right', maskMirror: false, maskWidth: 44 },
  },
  {
    id: 'R04',
    code: 'R04',
    name: 'Side-by-side comparison',
    category: 'report',
    job: 'Two or three options in equal solid panels.',
    useFor: 'Use for: Landowner mailer comparing 3 sale options',
    sizes: [A4P, A4L],
    defaultSize: 'a4-portrait',
    surfaces: ['paper'],
    defaultSurface: 'paper',
    accentAllowed: false,
    photoSlots: 0,
    logo: 'none',
    slots: [
      { key: 'heading', label: 'Heading', kind: 'title', max: 40 },
      { key: 'c1name', label: 'Column 1 name', kind: 'title', max: 28 },
      { key: 'c1text', label: 'Column 1 text', kind: 'body', max: 180, multiline: true },
      { key: 'c2name', label: 'Column 2 name', kind: 'title', max: 28 },
      { key: 'c2text', label: 'Column 2 text', kind: 'body', max: 180, multiline: true },
      { key: 'c3name', label: 'Column 3 name', kind: 'title', max: 28 },
      { key: 'c3text', label: 'Column 3 text', kind: 'body', max: 180, multiline: true },
    ],
    defaultCopy: {
      heading: 'Three ways to sell',
      c1name: 'Direct sale',
      c1text: 'Draft. You sell your land to Dreamline. Terms are agreed in a contract, with your own legal advice.',
      c2name: 'Subject to approval',
      c2text: 'Draft. We lead the planning and council approval process, with costs and settlement terms agreed upfront.',
      c3name: 'Develop together',
      c3text: 'Draft. You contribute the land, and both parties agree the structure and sharing of costs and returns upfront.',
    },
    defaultLayout: { columns: 3 },
  },
  {
    id: 'R05',
    code: 'R05',
    name: 'Milestone strip',
    category: 'report',
    job: 'Progress as the lot shape, with a word for each state.',
    useFor: 'Use for: Milestone strip showing where a project stands',
    sizes: [A4L, A4P],
    defaultSize: 'a4-landscape',
    surfaces: ['paper', 'basalt'],
    defaultSurface: 'paper',
    accentAllowed: false,
    photoSlots: 0,
    logo: 'none',
    slots: [
      { key: 'heading', label: 'Heading', kind: 'title', max: 48 },
      { key: 's1', label: 'Stage 1', kind: 'label', max: 28 },
      { key: 's2', label: 'Stage 2', kind: 'label', max: 28 },
      { key: 's3', label: 'Stage 3', kind: 'label', max: 28 },
      { key: 's4', label: 'Stage 4', kind: 'label', max: 28 },
      { key: 's5', label: 'Stage 5', kind: 'label', max: 28 },
      { key: 's6', label: 'Stage 6', kind: 'label', max: 28 },
    ],
    defaultCopy: {
      heading: '[Where the project stands]',
      s1: 'Site found',
      s2: 'Approval',
      s3: 'Build under way',
      s4: 'Handover',
      s5: 'Stage 5',
      s6: 'Stage 6',
    },
    defaultLayout: { stages: 4, strip: 'horizontal' },
  },
  {
    id: 'L01',
    code: 'L01',
    name: 'Landowner feature card',
    category: 'landowner',
    job: 'Direct mail card: front line, back message, logo once.',
    useFor: 'Use for: DL landowner card with front line and back message',
    sizes: [DL, A5],
    defaultSize: 'dl',
    surfaces: ['cobalt', 'basalt'],
    defaultSurface: 'cobalt',
    accentAllowed: true,
    photoSlots: 0,
    logo: 'svg',
    slots: [
      { key: 'frontLine', label: 'Front line', kind: 'title', max: 28 },
      { key: 'mainLine', label: 'Main line', kind: 'title', max: 24 },
      { key: 'message', label: 'Message', kind: 'body', max: 140, multiline: true },
      { key: 'ways', label: 'Three ways', kind: 'body', max: 180, multiline: true },
      { key: 'contact', label: 'Contact', kind: 'caption', max: 70 },
    ],
    defaultCopy: {
      frontLine: 'Land into addresses',
      mainLine: 'Life, better placed',
      message:
        'If you own land that could suit residential development, we’d like to hear from you.',
      ways: 'Direct sale.\nSubject to approval.\nDevelop together.\nDraft options, for Ben to confirm.',
      contact: 'Ben Ferris, Director\nhello@dreamlinedevelopments.com.au',
    },
    defaultLayout: { drawing: true, cardView: 'both' },
  },
  {
    id: 'L02',
    code: 'L02',
    name: 'Joint venture partner sheet',
    category: 'landowner',
    job: 'A4 sheet for builders and developers.',
    useFor: 'Use for: A4 joint-venture sheet for builders and developers',
    sizes: [A4P],
    defaultSize: 'a4-portrait',
    surfaces: ['paper'],
    defaultSurface: 'paper',
    accentAllowed: true,
    photoSlots: 1,
    logo: 'svg',
    slots: [
      { key: 'heading', label: 'Heading', kind: 'title', max: 32 },
      { key: 'opening', label: 'Opening', kind: 'body', max: 140, multiline: true },
      { key: 'c1lead', label: 'Column 1 lead-in', kind: 'title', max: 28 },
      { key: 'c1text', label: 'Column 1 text', kind: 'body', max: 120, multiline: true },
      { key: 'c2lead', label: 'Column 2 lead-in', kind: 'title', max: 28 },
      { key: 'c2text', label: 'Column 2 text', kind: 'body', max: 120, multiline: true },
      { key: 'c3lead', label: 'Column 3 lead-in', kind: 'title', max: 28 },
      { key: 'c3text', label: 'Column 3 text', kind: 'body', max: 120, multiline: true },
      { key: 'projects', label: 'Projects', kind: 'body', max: 420, multiline: true },
      { key: 'contact', label: 'Contact', kind: 'caption', max: 90 },
    ],
    defaultCopy: {
      heading: 'Joint ventures',
      opening:
        'We are open to joint ventures with builders and developers on residential projects in Brisbane.',
      c1lead: 'What we develop',
      c1text: 'Apartments, land subdivisions, townhouses and lowset and highset houses. Draft, for Ben to confirm.',
      c2lead: 'How we deal',
      c2text: 'Direct dealing with the director, and plain communication with partners. Draft, for Ben to confirm.',
      c3lead: 'Who we partner with',
      c3text: 'Builders and developers with a site, or looking for a development partner. Draft, for Ben to confirm.',
      projects: PROJECTS.map((p) => p.line).join('\n'),
      contact: COMPANY.contact,
    },
    defaultLayout: { photoOn: true, photoSide: 'top' },
  },
  {
    id: 'L03',
    code: 'L03',
    name: 'Project release poster',
    category: 'landowner',
    job: 'Poster or site sign: photo above, colour panel below.',
    useFor: 'Use for: A3 release poster with photo above a colour panel',
    sizes: [A3, A4P],
    defaultSize: 'a3',
    surfaces: ['cobalt', 'basalt'],
    defaultSurface: 'cobalt',
    accentAllowed: true,
    photoSlots: 1,
    logo: 'svg',
    slots: [
      { key: 'project', label: 'Project', kind: 'title', max: 28 },
      { key: 'line', label: 'Line', kind: 'title', max: 40 },
      { key: 'mainLine', label: 'Main line', kind: 'title', max: 24 },
      { key: 'web', label: 'Web address', kind: 'caption', max: 40 },
    ],
    defaultCopy: {
      project: '[Project name]',
      line: 'Coming soon',
      mainLine: 'Life, better placed',
      web: COMPANY.website,
    },
    defaultLayout: { photoSide: 'top', join: 'straight', splitRatio: 66 },
  },
]

function isLotTemplate(template: TemplateDef): boolean {
  const family = template.recipe?.family
  return (
    family === 'lot-bars' ||
    family === 'lot-divider' ||
    template.id === 'S03' ||
    template.id === 'B05' ||
    template.id === 'L01' ||
    template.id === 'R02' ||
    template.id === 'R13'
  )
}

function inferTags(template: TemplateDef): StyleTag[] {
  if (template.tags?.length) return template.tags
  const tags = new Set<StyleTag>()
  const family = template.recipe?.family
  if (
    template.slots.some((slot) => slot.kind === 'figure') ||
    family === 'hero-stat' ||
    family === 'stat' ||
    family === 'figure-grid' ||
    family === 'lot-bars'
  ) {
    tags.add('giant')
  }
  if (template.photoSlots > 0) tags.add('photo')
  if (
    family === 'lot-bars' ||
    family === 'lot-divider' ||
    family === 'figure-grid' ||
    family === 'spec-columns' ||
    family === 'pipeline' ||
    family === 'impact' ||
    family === 'progress'
  ) {
    tags.add('data')
  }
  if (template.sizes.some((size) => size.id.startsWith('linkedin'))) tags.add('linkedin')
  if (family === 'letter' || family === 'chapter' || family === 'qa' || family === 'marginalia' || family === 'quote-edge') {
    tags.add('editorial')
  }
  if (family === 'chapter' || family === 'lockup' || family === 'statement' || /cover/i.test(template.name)) {
    tags.add('covers')
  }
  if (template.category === 'social' && (template.defaultSize === 'portrait' || /carousel/i.test(template.name))) {
    tags.add('carousels')
  }
  return [...tags]
}

/** Every portrait post also comes in the taller 3:4 size that fills the profile grid. */
function withTallPost(sizes: SizeSpec[]): SizeSpec[] {
  return sizes.flatMap((size) => (size.id === 'portrait' ? [size, PT34] : [size]))
}

const FAMILY_TOPIC: Record<string, Topic> = {
  'bar-chart': 'chart', 'line-chart': 'chart', share: 'chart', 'lot-bars': 'chart', table: 'table', 'deal-sheet': 'table', timeline: 'timeline', progress: 'timeline', process: 'list', pipeline: 'timeline',
  'compare-photos': 'compare', 'compare-rows': 'compare', contents: 'list', qa: 'questions', 'quote-edge': 'quote', statement: 'words', letter: 'words', marginalia: 'words', briefing: 'words', breather: 'words', chapter: 'cover', divider: 'cover', 'lot-divider': 'cover',
  'hero-stat': 'figure', stat: 'figure', 'figure-grid': 'figure', impact: 'figure', invite: 'news', teaser: 'news', lockup: 'contact', 'slide-close': 'contact', 'slide-cover': 'cover', 'slide-point': 'list', sign: 'cover', risk: 'table', materials: 'photo', 'spec-columns': 'list', 'facts-stack': 'place', 'suburb-context': 'place', 'suburb-lockup': 'place', 'case-study': 'place',
}
const FIRST_TOPIC: Record<string, Topic> = { S01: 'photo', S02: 'photo', S03: 'figure', S04: 'words', S05: 'photo', S06: 'words', B01: 'cover', B02: 'photo', B03: 'photo', B04: 'photo', B05: 'place', B06: 'contact', R01: 'figure', R02: 'figure', R03: 'photo', R04: 'list', R05: 'timeline', L01: 'contact', L02: 'list', L03: 'words' }

function enrich(template: TemplateDef): TemplateDef {
  const layout = mergeLayout({
    ...template.defaultLayout,
    figureCount:
      template.defaultLayout.figureCount ??
      template.recipe?.figures ??
      (template.id === 'R01' ? 3 : 4),
    columns: template.defaultLayout.columns ?? template.recipe?.columns ?? 3,
    projectCount: template.defaultLayout.projectCount ?? 4,
    beliefCount: 5,
    archElement: template.defaultLayout.archElement ?? 'none',
    elements: template.defaultLayout.elements,
  } as Partial<LayoutState>)
  const withSlots = {
    ...template,
    sizes: withTallPost(template.sizes),
    accentAllowed: template.accentAllowed || isLotTemplate(template),
    tags: inferTags(template),
    topic: template.topic ?? FIRST_TOPIC[template.id] ?? FAMILY_TOPIC[template.recipe?.family ?? ''] ?? (template.photoSlots > 0 ? 'photo' : 'words'),
    useFor: template.useFor ?? `Use for: ${template.job}`,
    defaultCopy: {
      ...copyDefaultsFor(template, layout),
      ...(template.id === 'R01'
        ? { exampleNote: 'Example figures stay marked until a true result is supplied.' }
        : {}),
      ...(template.id === 'R04'
        ? { optionsNote: 'Draft options, for Ben to confirm.' }
        : {}),
    },
    defaultLayout: { ...template.defaultLayout, ...layout },
  }
  const hasGiant = slotsPresent(withSlots).includes('hero')
  withSlots.defaultLayout = {
    ...withSlots.defaultLayout,
    showGiantNumber: hasGiant,
    showHeroNumber: hasGiant,
  }
  return withSlots
}

export const TEMPLATES: TemplateDef[] = [
  ...BASE_TEMPLATES,
  ...EXTRA_TEMPLATES,
].map(enrich).concat(LIBRARY.map(enrich))

export const TOPICS: { id: Topic | 'all'; label: string }[] = [
  { id: 'all', label: 'Any purpose' },
  { id: 'blank', label: 'Blank pages' },
  { id: 'cover', label: 'Covers and openers' },
  { id: 'photo', label: 'Photos' },
  { id: 'figure', label: 'Big numbers' },
  { id: 'words', label: 'Words' },
  { id: 'quote', label: 'Quotes' },
  { id: 'list', label: 'Lists and steps' },
  { id: 'chart', label: 'Charts' },
  { id: 'table', label: 'Tables and prices' },
  { id: 'timeline', label: 'Dates and progress' },
  { id: 'place', label: 'Places, plans and maps' },
  { id: 'people', label: 'People' },
  { id: 'compare', label: 'Compare' },
  { id: 'news', label: 'News and events' },
  { id: 'questions', label: 'Questions' },
  { id: 'contact', label: 'Contact and closing' },
]

const COUNT = {
  all: TEMPLATES.length,
  social: TEMPLATES.filter((t) => t.category === 'social').length,
  brochure: TEMPLATES.filter((t) => t.category === 'brochure').length,
  report: TEMPLATES.filter((t) => t.category === 'report').length,
  landowner: TEMPLATES.filter((t) => t.category === 'landowner').length,
}

export const CATEGORIES: { id: TemplateDef['category'] | 'all'; label: string }[] = [
  { id: 'all', label: `All ${COUNT.all}` },
  { id: 'social', label: `Social ${COUNT.social}` },
  { id: 'brochure', label: `Brochures ${COUNT.brochure}` },
  { id: 'report', label: `Annual report ${COUNT.report}` },
  { id: 'landowner', label: `Landowner ${COUNT.landowner}` },
]

export const STYLE_FILTERS: { id: StyleTag | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'giant', label: 'Giant figures' },
  { id: 'photo', label: 'Photo-led' },
  { id: 'data', label: 'Data & lots' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'editorial', label: 'Editorial' },
  { id: 'covers', label: 'Covers' },
  { id: 'carousels', label: 'Carousels' },
  { id: 'moving', label: 'Made for motion' },
  { id: 'accent', label: 'Coral and Lamp pages' },
  { id: 'living', label: 'Moving backgrounds' },
]

export const FORMATS: { id: FormatId | 'all'; label: string }[] = [
  { id: 'all', label: 'All formats' },
  { id: 'square', label: 'Square' },
  { id: 'portrait', label: 'Portrait' },
  { id: 'story', label: 'Story' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'a4-portrait', label: 'A4 portrait' },
  { id: 'a4-spread', label: 'A4 spread' },
  { id: 'a4-landscape', label: 'A4 landscape' },
  { id: 'dl', label: 'DL' },
  { id: 'a5', label: 'A5' },
  { id: 'a3', label: 'A3' },
  { id: 'banner', label: 'Banner' },
]

export function sizeFormat(size: SizeSpec): FormatId {
  if (size.id === 'square') return 'square'
  if (size.id.startsWith('portrait')) return 'portrait'
  if (size.id === 'story') return 'story'
  if (size.id.startsWith('linkedin')) return 'linkedin'
  if (size.id === 'a4-portrait') return 'a4-portrait'
  if (size.id === 'a4-spread') return 'a4-spread'
  if (size.id === 'a4-landscape') return 'a4-landscape'
  if (size.id === 'dl') return 'dl'
  if (size.id === 'a5') return 'a5'
  if (size.id === 'a3') return 'a3'
  return 'banner'
}

export function templateById(id: string): TemplateDef {
  return TEMPLATES.find((t) => t.id === id) ?? TEMPLATES[0]
}

export function sizeById(template: TemplateDef, sizeId: string): SizeSpec {
  return template.sizes.find((s) => s.id === sizeId) ?? template.sizes[0]
}
