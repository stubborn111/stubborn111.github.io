// Build the static site with Node.js. No package installation or network access required.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const load = (name) => readFileSync('src/' + name, 'utf8');
const { works, education, internships, profiles, linkedAuthors } = JSON.parse(load('research.json'));
const theme =
  '<button class="theme icon" aria-label="Switch theme"><svg class="moon"><use href="#moon-icon"/></svg><svg class="sun"><use href="#sun-icon"/></svg></button>';
const escape = (s) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const link = (url, text) => `<a href="${escape(url)}">${escape(text)}</a>`;
function figure({id, title, teaser}) {
  const path = 'assets/teasers/' + id + '.webp';
  if (!existsSync(path)) throw new Error('Missing teaser: ' + path);
  return `<img loading="lazy" decoding="async" src="${path}" width="${teaser.width}" height="${teaser.height}" alt="${escape(title.split(':')[0])} overview">`;
}
// Normalize author roles across papers, whose original symbols vary.
function authorList({ id, authors, corresponding = [] }) {
  const names = authors.split(', ');
  for (const person of corresponding) {
    if (!names.some(name => name.replace(/\*$/, '') === person)) {
      throw new Error(`Unknown corresponding author for ${id}: ${person}`);
    }
  }
  return names.map(raw => {
    const name = raw.replace(/\*$/, '');
    const label = name === 'Zhenhao Shen' ? '<strong>Zhenhao Shen</strong>'
      : linkedAuthors.includes(name) ? link(profiles[name], name) : escape(name);
    const marks = (raw.endsWith('*') ? '*' : '') + (corresponding.includes(name) ? '†' : '');
    return marks ? `<span class="byline-name">${label}<sup>${marks}</sup></span>` : label;
  }).join(', ');
}
function article(p) {
  const title = escape(p.title);
  const authors = authorList(p);
  return `<article id="${p.id}" class="work${p.selected ? ' selected' : ''}">
    <a class="figure" href="${p.links.Project}" aria-label="Visit ${title}">${figure(p)}</a>
    <div>
      <h3>${link(p.links.Project, p.title)}</h3>
      <p class="authors">${authors}</p>
      <p class="venue">${escape(p.venue)}${p.award ? '<span>' + escape(p.award) + '</span>' : ''}</p>
      <div class="links">${Object.entries(p.links)
        .map(([key, url]) => link(url, key))
        .join(' ')}</div>
    </div>
  </article>`;
}
const list = new Intl.ListFormat('en', { style: 'long', type: 'conjunction' });
function people(names) {
  return list.format(names.map(name => {
    const text = profiles[name] ? link(profiles[name], name) : escape(name);
    return `<span class="person">${text}</span>`;
  }));
}
function internshipNotes(details) {
  if (!details) return '';
  return `<div class="intern-notes">
        <p>Mentored by ${people(details.mentors)}.</p>
        <p>I’m glad I got to know ${people(details.friends)}.</p>
      </div>`;
}
function experience(rows) {
  return rows.map(([dates, name, role, icons, details]) => {
    const marks = icons.map((file) => {
      const path = 'assets/orgs/' + file;
      if (!existsSync(path)) throw new Error('Missing organization mark: ' + path);
      return `<img src="${path}" alt="" width="48" height="48" loading="lazy">`;
    }).join('');
    return `<li>
      <div class="org-marks" aria-hidden="true">${marks}</div>
      <div><h3>${escape(name)}</h3><p>${escape(role)}</p></div>
      <span class="dates">${escape(dates)}</span>${details ? '\n      ' + internshipNotes(details) : ''}
    </li>`;
  }).join('\n');
}
const markup = load('page.html')
  .replaceAll('{{THEME}}', theme)
  .replace('{{SCENE}}', load('scene.svg'))
  .replace('{{WORKS}}', works.map(article).join('\n'))
  .replace('{{EDUCATION}}', experience(education))
  .replace('{{INTERNSHIPS}}', experience(internships));
writeFileSync('index.html', markup);
