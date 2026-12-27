import type { TemplateDef } from '../../types'
import { BROCHURE } from './brochure'
import { BLANKS, LANDOWNER } from './landowner'
import { MOVING } from './moving'
import { REPORT } from './report'
import { SOCIAL } from './social'

export const LIBRARY: TemplateDef[] = [...BLANKS, ...SOCIAL, ...MOVING, ...BROCHURE, ...REPORT, ...LANDOWNER]
