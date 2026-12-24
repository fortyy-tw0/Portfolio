# Website Portfolio

The personal portfolio of Sofia Agatha Atienza, a computer science student at PLM. It's a single page with a pixel art portrait, project cards and a few playful details.

**Live site: [agathaatienza.com](https://agathaatienza.com)**

| Dark | Light |
| --- | --- |
| ![The home section in dark mode](docs/dark.png) | ![The home section in light mode](docs/light.png) |

## Features

- **Portrait that follows the cursor.** Nine pixel art poses, one for each direction, in a dark and a light version.
- **Dark and light mode.** A wave of square pixels sweeps over the page when the mode changes. The choice is remembered for the next visit.
- **8-bit sounds.** Buttons play short notes made with the Web Audio API, so there are no audio files to download.
- **Project cards.** Four cards in a fan. Browse them with the arrows, by clicking a card at the side, or by swiping on a phone.
- **Christmas theme.** A Santa hat, string lights, a parol and pixel snow appear from December 1 to 30, then turn off by themselves.
- **Works on phones.** The layout adapts to small screens.
- **Respects reduced motion.** The entrance, snow, light and mode-change animations are off for visitors who ask their device for less motion.

## Built with

| Tool | Used for |
| --- | --- |
| [React](https://react.dev) | The page and its components |
| [TypeScript](https://www.typescriptlang.org) | Type checking |
| [Vite](https://vite.dev) | Local development and builds |
| Plain CSS | Layout, themes and animation |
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
  summary: 'What it does, in one short line.',
  logo: projectLogo,
  tag: 'Course project',
  languages: ['TypeScript', 'React'],
  site: 'https://example.com', // Leave this out to hide the button.
},
```

The languages that have an icon are listed in [`src/languages.ts`](src/languages.ts).

To change when the Christmas theme shows, edit the dates in `christmas`. They repeat every year and use the visitor's own calendar.

## Project structure

```
public/               Tab icons
src/
  content.ts          All the text on the site
  App.tsx             Page layout, menu and theme switch
  Portrait.tsx        The portrait that follows the cursor
  Projects.tsx        The fan of project cards
  Christmas.tsx       Lights, parol and snow
  season.ts           Checks if the Christmas theme is on
  pixelWave.ts        The effect that plays when the theme changes
  sound.ts            The 8-bit button sounds
  languages.ts        Language icons
  index.css           All the styles
  assets/             Portraits, hats, project logos and pixel fades
```

## Hosting

Cloudflare Pages builds and publishes the site every time `main` changes.

| Setting | Value |
| --- | --- |
| Build command | `npm run build` |
| Build output directory | `dist` |

## Credits

- Typeface: [Archivo](https://fonts.google.com/specimen/Archivo), under the SIL Open Font License
- Language icons: [Simple Icons](https://simpleicons.org), under CC0

## Contact

For work and collabs: [atienzasofiaagatha@gmail.com](mailto:atienzasofiaagatha@gmail.com)
