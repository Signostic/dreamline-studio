const PATHS = {
  undo: 'M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
  redo: 'm15 14 5-5-5-5M20 9H10a6 6 0 0 0 0 12h3',
  export: 'M12 15V3M7 8l5-5 5 5M4 15v5h16v-5',
  chevron: 'm6 9 6 6 6-6',
  close: 'M6 6l12 12M18 6 6 18',
  grip: 'M9 5v.01M15 5v.01M9 12v.01M15 12v.01M9 19v.01M15 19v.01',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM20 20l-4-4',
  filter: 'M4 6h16M7 12h10M10 18h4',
  layouts: 'M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z',
  photo: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9h.01',
  elements: 'M4 14 12 4l8 10zM4 18h16v2H4z',
  layout: 'M4 4h16v16H4zM4 9h16M10 9v11',
  copy: 'M5 6V4h14v2M12 4v16M9 20h6',
  duplicate: 'M8 8h12v12H8zM16 8V4H4v12h4',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  left: 'm14 6-6 6 6 6',
  right: 'm10 6 6 6-6 6',
  star: 'm12 4 2.5 5.2 5.5.8-4 4 1 5.7-5-2.8-5 2.8 1-5.7-4-4 5.5-.8z',
  guides: 'M8 3v18M16 3v18M3 8h18M3 16h18',
  compose: 'M4 5h10M4 10h16M4 15h16M4 20h8',
  panel: 'M4 4h16v16H4zM9 4v16',
  check: 'm5 12 5 5 9-10',
  alert: 'M12 4 2.5 20h19zM12 10v4M12 17h.01',
  keyboard: 'M3 6h18v12H3zM7 10h.01M11 10h.01M15 10h.01M8 14h8',
  theme: 'M12 4a8 8 0 1 0 0 16zM12 4a8 8 0 0 1 0 16',
  file: 'M6 3h8l4 4v14H6zM14 3v4h4',
  note: 'M4 4h16v12h-9l-5 4v-4H4zM8 8h8M8 12h5',
  play: 'M7 5v14l12-7z',
  pause: 'M8 5v14M16 5v14',
  motion: 'M3 7h8M3 12h5M3 17h8M13 6v12l8-6z',
  save: 'M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-7h8v7',
} as const

export type IconName = keyof typeof PATHS

export function Icon({ name, size = 16, style }: { name: IconName; size?: number; style?: React.CSSProperties }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="square" strokeLinejoin="miter" style={style} aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  )
}
