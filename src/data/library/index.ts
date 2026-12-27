import type { TemplateDef } from '../../types'
import { ACCENTS } from './accents'
import { BROCHURE } from './brochure'
import { BLANKS, LANDOWNER } from './landowner'
import { LIVING } from './living'
import { MOVING } from './moving'
import { PLACED } from './places'
import { REPORT } from './report'
import { SOCIAL } from './social'

export const LIBRARY: TemplateDef[] = [...BLANKS, ...SOCIAL, ...PLACED, ...MOVING, ...BROCHURE, ...REPORT, ...LANDOWNER, ...ACCENTS, ...LIVING]
