# Academic homepage

Open [index.html](index.html) directly or serve this directory locally.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

The static page runs without a package install, remote fonts, or a backend. The cover supports scrolling, swiping, keyboard entry, skipping, and replay. The site follows the device color scheme until a visitor picks a theme. Reduced motion shows the completed illustration immediately.

## Editing

- Edit the biography, contact buttons and dated news in `src/page.html`.
- Edit papers, projects, education and internships in `src/research.json`. All entries appear by default. The order of the works array controls the display order. Set `selected` to true to highlight a primary contribution and include it in the Selected view. Each project ID is a linkable anchor.
- Education and internship records contain dates, institution, role and an array of local file names from `assets/orgs/`. Use two marks for joint appointments. The optional fifth field accepts lists of `mentors` and `friends`. Add verified links under `profiles` using the same names.
- Use a trailing asterisk in `authors` for equal contribution. List corresponding authors by exact name, without symbols, in `corresponding`. The build renders † for that role regardless of the source paper’s symbol.
- Save each static teaser as `assets/teasers/<id>.webp`. Record the image width, height and source URL in the entry’s `teaser` field.
- Edit the opening illustration in `src/scene.svg`. Brush drawing and timing live in `ink.js`. Navigation, theme and filters live in `site.js`. Typography, layout and colors live in `style.css`.
- Run `node build.mjs` after editing the templates or data. This regenerates `index.html`. Do not edit the generated page directly.

## Optional developer tools

With Google Chrome installed and Playwright available to Node, run the following from the project root. Only the optional scripts use Playwright.

```sh
node tools/check.cjs
```

## Files for static hosting

For GitHub Pages, publish the root of the main branch. Keep the profile README at the repository root.

Copy `index.html`, `style.css`, `ink.js`, `site.js` and the entire `assets/` directory. All internal URLs are relative. The site uses no remote scripts. The footer uses the counter described below.

The avatar is the supplied illustration. The teaser images come from the linked publications and project pages. LingBot uses the competition report cover, Spirit v1.8 uses the opening chart and LeHome uses Figure 1 of the paper. Newsreader and DM Sans are bundled with their OFL licenses in `assets/fonts/`.

## Footer page views

Each public page load sends one increment request to [Count API](https://countapi.mileshilliard.com/). Reloads count again. Intro replays, filter changes and section links do not. The counter measures page views and does not identify unique visitors. The site sends a shared public counter ID without cookies or a referring URL. The service receives ordinary request metadata, including the visitor's IP address and browser origin. Counts are approximate because the endpoint is public and requests may be blocked. If that request fails, the footer makes one read-only lookup to avoid counting a visit twice. It shows an ellipsis while waiting and a dash if neither request returns a valid total.

File previews, localhost and private network previews show a separate **Local views** count stored in that browser. They never increment the public counter. Keep the counter ID in `site.js` stable across deployments. If you reuse this site for a different project, generate a different ID.
