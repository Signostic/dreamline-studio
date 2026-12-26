export const FINAL_LINES = [
  { id: 'main', label: 'Main line', text: 'Life, better placed', audience: 'Everyone' },
  { id: 'buyers', label: 'Buyers', text: 'We’d live here', audience: 'Buyers' },
  { id: 'landowners', label: 'Landowners', text: 'Land into addresses', audience: 'Landowners' },
  {
    id: 'institutions',
    label: 'Banks, councils, State government',
    text: 'Made to outlast us',
    audience: 'Institutions',
  },
] as const

export const DATE_LINE = 'You get a date. If it moves, you hear it from us first.'

export const PROJECTS = [
  {
    key: 'sky_gardens',
    name: 'Sky Gardens',
    address: '1 to 5 Cremin Street, Upper Mount Gravatt',
    facts: '112 apartments in two towers, developed by Dreamline Developments.',
    short: 'Sky Gardens, 112 apartments, Upper Mount Gravatt',
    credit: 'Developed by Dreamline Developments',
    line: 'Sky Gardens, 112 apartments, Upper Mount Gravatt, developed by Dreamline Developments.',
  },
  {
    key: 'menser_street',
    name: '58 Menser Street',
    address: '58 Menser Street, Calamvale',
    facts:
      'Approval secured for 23 lots by Menser Projects, led by our director, site then sold. A 14,455 sqm parcel planned as 17 freehold and 6 community title lots.',
    short: '58 Menser Street, Calamvale, approval secured for 23 lots',
    credit: 'Approval secured by Menser Projects, led by our director, site then sold',
    line: '58 Menser Street, Calamvale. Approval secured for 23 lots by Menser Projects, led by our director, site then sold.',
  },
  {
    key: 'weedon_street',
    name: '62 Weedon Street',
    address: '62 Weedon Street, Mansfield',
    facts:
      'A land subdivision, 1 block into 6 lots, developed by Dreamline Developments. Lots of 760, 1,735, 2,112, 2,206, 2,113 and 5,004 sqm, 13,930 sqm in all.',
    short: 'Weedon Street, Mansfield, 1 block into 6 lots',
    credit: 'Developed by Dreamline Developments',
    line: 'Weedon Street, Mansfield. A land subdivision, 1 block into 6 lots, developed by Dreamline Developments.',
  },
  {
    key: 'trudgian_street',
    name: '1 Trudgian Street',
    address: '1 Trudgian Street, Sunnybank',
    facts:
      'Approval secured by Dreamline Developments for 42 homes (24 four-bedroom townhouses and 18 apartments), site then sold. 8,910 sqm.',
    short: '1 Trudgian Street, Sunnybank, 42 homes approved',
    credit: 'Approval secured by Dreamline Developments, site then sold',
    line: '1 Trudgian Street, Sunnybank. Approval secured by Dreamline Developments for 42 homes, site then sold.',
  },
] as const

export const COMPANY = {
  name: 'Dreamline Developments',
  descriptor: 'Residential property developer, Brisbane',
  email: 'hello@dreamlinedevelopments.com.au',
  website: 'dreamlinedevelopments.com.au',
  contact: 'Ben Ferris, Director · hello@dreamlinedevelopments.com.au · dreamlinedevelopments.com.au',
  legal:
    'DREAMLINE DEVELOPMENT CORPORATION PTY LTD trading as Dreamline Developments. ABN 38 619 574 202.',
  disclaimer: '[Lawyer: disclaimer]',
  who: 'Dreamline Developments is a Brisbane property developer. We find land, secure approval and turn it into addresses.',
}

export const STORY_SHORT =
  'Dreamline Developments is a Brisbane residential developer. We develop apartments, land subdivisions, townhouses and houses, placed where people can live well.'

export const STORY_LONG = [
  'Dreamline Developments is a residential property developer based in Brisbane. We develop apartments, land subdivisions, townhouses and lowset and highset houses.',
  'Sky Gardens, Upper Mount Gravatt, developed by Dreamline Developments. 58 Menser Street, Calamvale, approval secured for 23 lots by Menser Projects, led by our director, site then sold. Weedon Street, Mansfield, a land subdivision, 1 block into 6 lots, developed by Dreamline Developments. 1 Trudgian Street, Sunnybank, approval secured by Dreamline Developments for 42 homes, site then sold.',
  'We start with the site and the suburb, we set out the options plainly, and the people we deal with talk directly with our director.',
]
