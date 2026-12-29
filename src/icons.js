const paths = {
  photo: 'M3 4H21V20H3Z M6 4V20M18 4V20M3 9H6M3 15H6M18 9H21M18 15H21M6 12H18',
  pause: 'M6 5h4v14H6zM14 5h4v14h-4z',
  play: 'M6 4l14 8L6 20z',
  rewind: 'M11 5L2 12l9 7zM22 5l-9 7 9 7z',
  back: 'M3 4v6h6M3 10a9 9 0 1 1 2 8M12 7v5l3 2',
  layers: 'M12 2l10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5',
  audio: 'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14',
  muted: 'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',
  settings:
    'M9 3l.6-1h4.8l.6 2 2 1 2.1-.4 2.4 4-1.5 1.9v3l1.5 1.9-2.4 4L17 19l-2 1-.6 2H9.6L9 20l-2-1-2.1.4-2.4-4 1.5-1.9v-3L2.5 8.6l2.4-4L7 5l2-1zM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3c-1 .4-1 1-1 2m0 3v.3',
  compass: 'M12 2l8 19-8-4-8 4zM12 2v15',
  focus: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6m13-3a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  info: 'M6 3h8l5 5v13H5V3zM14 3v6h5M8 13h8m-8 4h6',
  check: 'M3 12l6 6L21 5',
  diamond: 'M12 2l10 10-10 10L2 12zM12 9l3 3-3 3-3-3z',
  eye: 'M2 12q10-15 20 0-10 15-20 0zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  stealth: 'M3 3l18 18M6 6q-2 1-4 6 4 7 10 7 3 0 6-2M10 5q8-1 12 7l-2 3M9 9a4 4 0 0 0 6 6',
  mask: 'M2 6Q6 4 12 8q6-4 10-2c0 10-4 14-10 9C6 20 2 16 2 6zM6 10l3 2m6 0 3-2',
  signal:
    'M4 5q-6 7 0 14M20 5q6 7 0 14M7.5 8q-4 4 0 8M16.5 8q4 4 0 8M13.5 12a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
  plus: 'M4 12h16M12 4v16',
  minus: 'M4 12h16',
  close: 'M5 5l14 14M19 5L5 19',
  mouse: 'M5 9a7 7 0 0 1 14 0v6a7 7 0 0 1-14 0zM5 10h14M12 2v8',
  reset: 'M3 4v6h6M3 10a9 9 0 1 1 2 8',
  save: 'M4 3h13l4 4v14H3V3zM8 3v6h8V3M7 21v-8h10v8',
  team: 'M13 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 20v-2a7 5 0 0 1 14 0v2M17 4a4 4 0 0 1 0 7m1 3q4 1 4 5',
  stop: 'M5 5h14v14H5z',
  flag: 'M5 22V3c5 4 10-3 15 1v11c-5-4-10 3-15-1',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
}
export function icon(key, size = 20) {
  return (
    '<svg width="' +
    size +
    '" height="' +
    size +
    '" viewBox="0 0 24 24" fill="' +
    (['pause', 'play', 'rewind', 'stop'].includes(key) ? 'currentColor' : 'none') +
    '" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
    paths[key] +
    '"/></svg>'
  )
}
