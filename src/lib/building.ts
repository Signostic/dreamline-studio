import type { BuildingStyle } from '../types'

export const BUILDING_STYLE_OPTIONS: { id: BuildingStyle; label: string }[] = [
  { id: 'full', label: 'Full isometric building' },
  { id: 'outline', label: 'Architectural outline' },
  { id: 'cropped', label: 'Cropped bleed' },
  { id: 'single-wing', label: 'Single-wing elevation' },
  { id: 'twin-towers', label: 'Twin towers' },
  { id: 'stacked', label: 'Stacked storeys' },
]

export const BUILDING_WINDOWS = [
  'M16.00 215.19 L201.51 99.27 L201.51 16.00 L16.00 154.94 L16.00 215.19',
  'M16.00 315.92 L201.51 238.67 L201.51 155.40 L16.00 255.68 L16.00 315.92',
  'M16.00 416.60 L201.51 378.00 L201.51 294.73 L16.00 356.41 L16.00 416.60',
  'M16.00 517.33 L201.51 517.33 L201.51 434.06 L16.00 457.15 L16.00 517.33',
  'M419.02 215.19 L233.50 99.27 L233.50 16.00 L419.02 154.94 L419.02 215.19',
  'M419.02 315.92 L233.50 238.67 L233.50 155.40 L419.02 255.68 L419.02 315.92',
  'M419.02 416.60 L233.50 378.00 L233.50 294.73 L419.02 356.41 L419.02 416.60',
  'M419.02 517.33 L233.50 517.33 L233.50 434.06 L419.02 457.15 L419.02 517.33',
]

export type BuildingPart = {
  id: number
  label: string
}

export function buildingParts(
  style: BuildingStyle,
  floors: number,
  bays: number,
): BuildingPart[] {
  const requestedFloors = Math.max(2, Math.min(6, Math.round(floors)))
  const floorCount =
    style === 'stacked' ? requestedFloors : Math.min(4, requestedFloors)
  const bayCount = Math.max(1, Math.min(2, Math.round(bays)))

  if (style === 'stacked') {
    return Array.from({ length: floorCount }, (_, i) => ({
      id: i,
      label: `Storey ${floorCount - i}`,
    }))
  }

  if (style === 'single-wing') {
    return Array.from({ length: floorCount }, (_, i) => ({
      id: i,
      label: `Storey ${floorCount - i}`,
    }))
  }

  if (style === 'twin-towers') {
    const parts: BuildingPart[] = []
    for (let tower = 0; tower < 2; tower += 1) {
      for (let floor = 0; floor < floorCount; floor += 1) {
        parts.push({
          id: tower * floorCount + floor,
          label: `Tower ${tower + 1}, storey ${floorCount - floor}`,
        })
      }
    }
    return parts
  }

  const parts: BuildingPart[] = []
  for (let bay = 0; bay < bayCount; bay += 1) {
    for (let floor = 0; floor < floorCount; floor += 1) {
      parts.push({
        id: bay * 4 + floor,
        label: `${bay === 0 ? 'Left' : 'Right'} wing, storey ${floorCount - floor}`,
      })
    }
  }
  return parts
}

export function presetLitParts(
  preset: 'top' | 'single' | 'alternating' | 'clear',
  style: BuildingStyle,
  floors: number,
  bays: number,
): number[] {
  const parts = buildingParts(style, floors, bays)
  if (preset === 'clear' || parts.length === 0) return []
  if (preset === 'single') return [parts[Math.min(1, parts.length - 1)].id]
  if (preset === 'alternating') return parts.filter((_, i) => i % 2 === 0).map((part) => part.id)
  if (style === 'twin-towers') {
    return parts.filter((part) => part.label.endsWith(`storey ${Math.max(2, floors)}`)).map((part) => part.id)
  }
  if (style === 'stacked' || style === 'single-wing') return [parts[0].id]
  return parts.filter((part) => part.label.includes('storey') && part.id % 4 === 0).map((part) => part.id)
}

export function usesBuildingGraphic(
  templateId: string,
  family: string | undefined,
  archElement: string,
  graphic: boolean,
): boolean {
  if (archElement === 'building') return true
  if (!graphic) return false
  return (
    templateId === 'S06' ||
    templateId === 'B06' ||
    templateId === 'B19' ||
    templateId === 'R25' ||
    templateId === 'L25' ||
    family === 'lockup'
  )
}
