# Website Portfolio

My personal portfolio. A single page with a pixel art portrait, project cards and a few playful details.

**Live site: [agathaatienza.com](https://agathaatienza.com)**

| Dark | Light |
| --- | --- |
| ![The home section in dark mode](docs/dark.png) | ![The home section in light mode](docs/light.png) |

## Features

- **Portrait that follows the cursor.** Nine pixel art poses, one for each direction, in a dark and a light version.
- **A health bar.** Click the face to take a hit. After five, the portrait dissolves into pixels and respawns.
- **Dark and light mode.** Press the pixel moon or sun in the corner and a wave of square pixels sweeps over the page when the mode changes. The choice is remembered for the next visit.
- **Project cards.** Four cards in a fan. Browse them with the arrows, by clicking a card at the side, or by swiping on a phone.
- **Project pages.** "See more" on a card opens a page about the project: what it does, what it is built with, and a link to it.
- **Works on phones.** The layout adapts to small screens.

## Built with

| Tool | Used for |
| --- | --- |
| [React](https://react.dev) | The page and its components |
| [TypeScript](https://www.typescriptlang.org) | Type checking |
| [Vite](https://vite.dev) | Local development and builds |
| Tailwind CSS | Layout, themes and animation |
| [Oxlint](https://oxc.rs) | Linting |
| [Cloudflare Pages](https://pages.cloudflare.com) | Hosting |

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.12 or later.

```sh
git clone https://github.com/fortyy-tw0/Website-Portfolio.git
cd Website-Portfolio
npm install
npm run dev
```

Then open the address that the terminal shows, usually `http://localhost:5173`.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the site and reloads it as you edit |
| `npm run build` | Checks the types and builds the site into `dist` |
| `npm run preview` | Serves the finished build |
| `npm run lint` | Checks the code for common mistakes |

## Change the content

All the text is in [`src/content.ts`](src/content.ts): the bio, links, projects, hackathons, experience and stack.

To add a project, put its logo in `src/assets/projects`, import it at the top of the file, and add an entry to `projects`:

```ts
{
  name: 'Project name',
  slug: 'project-name', // Its page is at /projects/project-name.
  summary: 'What it does, in one short line.',
  logo: projectLogo,
  tag: 'Course project',
  languages: ['Next.js', 'TypeScript'],
  site: 'https://example.com', // Leave this out to hide the button on its page.
  siteNote: 'A short note under that button.', // Can be left out.
  about: ['One paragraph.', 'Another paragraph.'],
  features: [{ title: 'Feature', note: 'What it does.' }], // Can be left out.
  builtWith: [{ title: 'Framework', note: 'Next.js, with TypeScript' }],
},
```

The frameworks, languages and databases that have an icon are listed in [`src/languages.ts`](src/languages.ts).

To change when the Christmas theme shows, edit the dates in `christmas`. The snow above the contact section has its own dates in `snowPile`. Both repeat every year and use the visitor's own calendar.

## Project structure

```
public/               Tab icons
src/
  content.ts          All the text on the site
  App.tsx             Page layout, menu and theme switch
  Portrait.tsx        The portrait that follows the cursor
  dissolve.ts         The effect that breaks the portrait into pixels
  Projects.tsx        The fan of project cards
  ProjectPage.tsx     The page of one project
  pages.ts            The addresses of the project pages
  Stack.tsx           The gliding row of tools
  arrows.tsx          Arrow icons
  glass.ts            The bend at the edges of the glass
  Bend.tsx            The filter that applies it
  Christmas.tsx       Lights, parol and snow
  snowPile.ts         The snow to roll, throw and stack
  snowman.ts          The face, hat, scarf and arms
  season.ts           Checks which seasonal effects are on
  ThemeButton.tsx     The pixel sun and moon button
  sky.ts              The sun and moon artwork
  pixelWave.ts        The effect that plays when the theme changes
  Minigame.tsx        The button at the end of the page and the game's window
  leaderboard.ts      Saves the player's name and scores
  playerName.ts       The rules for a name on the leaderboard
  rabbitGame.ts       The rules and drawing of the rabbit game
  rabbitScene.ts      The sky, mountains and hills behind it
  rabbitArt.ts        The rabbit, its ears and its food, pixel by pixel
  sound.ts            The 8-bit sounds
  languages.ts        Language icons
  lists.tsx           Section headings, facts and tables
  looks.ts            Tailwind classes that components share
  index.css           The Tailwind theme: colors, sizes, animations and effects
  assets/             Portraits, hats, project logos and pixel fades
```

## Hosting

Cloudflare Pages builds and publishes the site every time `main` changes.

| Setting | Value |
| --- | --- |
| Build command | `npm run build` |
| Build output directory | `dist` |
| D1 database | `rabbit-game`, bound as `DB` |

The minigame keeps its leaderboard in that database through [`functions/api/scores.ts`](functions/api/scores.ts). Without it, the game still plays but shows no leaderboard.

## Credits

- Typeface: [Instrument Sans](https://fonts.google.com/specimen/Instrument+Sans), under the SIL Open Font License
- Language icons: [Simple Icons](https://simpleicons.org), under CC0

## Contact

For work and collabs: [atienzasofiaagatha@gmail.com](mailto:atienzasofiaagatha@gmail.com)
