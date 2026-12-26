// The pictures in the minigame, one letter per pixel.
//   #  outline    w  fur    s  shade    d  darker shade    .  empty
export type Art = readonly string[]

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
