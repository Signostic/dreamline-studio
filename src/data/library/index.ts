import type { TemplateDef } from '../../types'
import { BROCHURE } from './brochure'
import { BLANKS, LANDOWNER } from './landowner'
import { MOVING } from './moving'
import { PLACED } from './places'
import { REPORT } from './report'
import { SOCIAL } from './social'

export const LIBRARY: TemplateDef[] = [...BLANKS, ...SOCIAL, ...PLACED, ...MOVING, ...BROCHURE, ...REPORT, ...LANDOWNER]
