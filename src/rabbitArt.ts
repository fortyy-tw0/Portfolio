// The pictures in the minigame, one letter per pixel.
//   #  outline    w  main color    s  shade    d  darker shade    .  empty
export type Art = readonly string[]
export type Paint = Record<string, string>

// The game has its own colors, the same in dark and light mode.
export const fur: Paint = { '#': '#5e3c22', w: '#d9b083', s: '#b98a5c' }
export const pelletPaint: Paint = { w: '#c99a5f', s: '#8f5f35', d: '#5f3b1e' }
export const hayPaint: Paint = { '#': '#7d5a1b', w: '#f7d873', s: '#deb040', d: '#b98724' }
export const carrotPaint = { edge: '#94420f', main: '#f58b2b', shade: '#db6c18', crease: '#b9540f' }
export const land = { grass: '#6cbb4a', blade: '#4f9a36', soil: '#91603a', stone: '#744a2b' }
export const sky = { top: '#7cc4f2', low: '#b5e0f8', cloud: '#ffffff', mist: '#dff1fb' }

export const cloud: Art = [
  '.......wwwww..........',
  '.....wwwwwwwww..www...',
  '..wwwwwwwwwwwwwwwwwww.',
  '.wwwwwwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwwwwwww.',
  '..sssssssssssssssss...',
]

export const body: Art = [
  '............#####....',
  '..........##wwwww##..',
  '.....#####wwwwwwwww#.',
  '...##wwwwwwwwwww#ww#.',
  '..#wwwwwwwwwwwww#wws#',
  '.##wwwwwwwwwwwwwwwww#',
  '#ww#wwwwwwwwswwwwww#.',
  '#ww#wwwwwwwwwsssss#..',
  '.##wwwwwwwwwwwwww#...',
  '..#wwswwwwwwwwwww#...',
  '..#wwwsswwwwwwww#....',
  '...##wwww##www##.....',
  '.....####..###.......',
]

// The ears flap instead of wings. They stand up, or press down on a hop.
export const earsUp: Art = [
  '.##..##..',
  '#ww##ww#.',
  '#sw##sw#.',
  '#sww#sww#',
  '.#sw##sw#',
  '.#sww#sw#',
  '..#ww#ww#',
  '..#wwwww#',
]
export const earsDown: Art = [
  '...####.......',
  '.##wwww####...',
  '#wsssswwwww##.',
  '.####ssswwwww#',
  '#wwww####wwww#',
  '.##sssswwwwww#',
  '...##########.',
]

export const pellet: Art = ['.sss.', 'swwss', 'swsss', 'ssssd', '.sdd.']

// A bale, tied twice, with loose straws on top.
export const hay: Art = [
  '...#....#..#..',
  '#...#..#..#...',
  '.############.',
  '#wsw#wwsw#wsw#',
  '#sww#swww#wws#',
  '#wws#wwsw#sww#',
  '#sww#wsww#wsw#',
  '#dds#sdds#dsd#',
  '.############.',
]
