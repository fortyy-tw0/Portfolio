// The pictures in the minigame, one letter per pixel.
//   #  outline    w  main color    s  shade    d  darker shade    .  empty
export type Art = readonly string[]
export type Paint = Record<string, string>

// The game has its own colors, the same in dark and light mode.
export const fur: Paint = { '#': '#5e3c22', w: '#d9b083', s: '#b98a5c' }
export const pelletPaint: Paint = { '#': '#3b3d20', w: '#c3bd80', s: '#8f8e4d', d: '#686a36' }
export const hayPaint: Paint = { '#': '#7d5a1b', w: '#f7d873', s: '#deb040', d: '#b98724' }
export const carrotPaint = { edge: '#94420f', main: '#f58b2b', shade: '#db6c18', crease: '#b9540f' }
export const land = { tip: '#bbea89', grass: '#8bcf7c', soil: '#91603a', stone: '#744a2b' }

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

// A short stick of pressed hay. The cut end on the left is lighter.
export const pellet: Art = [
  '......##..',
  '....##ss#.',
  '..##swsss#',
  '.#wwsssdd#',
  '#wwwssd##.',
  '#wwwd##...',
  '.####.....',
]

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
