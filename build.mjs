import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
const read = file => readFileSync(join(root, file), 'utf8');
const version = file => createHash('sha256').update(read(file)).digest('hex').slice(0, 10);
const list = new Intl.ListFormat('en-US', { type: 'conjunction' });
const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };

function text(value) {
  if (typeof value !== 'string' || !value.trim()) throw new Error('Expected non-empty profile text');
  return value.replace(/[&<>"]/g, c => entities[c]);
}

function url(value) {
  if (new URL(value).protocol !== 'https:') throw new Error(`Expected an HTTPS link: ${value}`);
  return text(value);
}

function link({name, url: href}, label = text(name)) {
  return `<a href="${url(href)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
}

function advisors(entry) {
  return list.format((entry.advisors ?? []).map(person => link(person)));
}

function education(entry, spectrum) {
  const date = `<span class="date">${text(entry.dates)}</span>`;
  let detail = `<h3>${text(entry.school)}</h3><p>${text(entry.degree)}</p>`;
  if (entry.advisors?.length) {
    const prefix = spectrum ? 'Advised by' : entry.advisors.length === 1 ? 'Advisor:' : 'Advisors:';
    detail += `<p class="${spectrum ? 'mentor' : 'secondary'}">${prefix} ${advisors(entry)}</p>`;
  }
  const body = `${date}<div>${detail}</div>`;
  return spectrum ? `<li>${body}</li>` : `<div class="timeline-entry">${body}</div>`;
}

function toy(item, spectrum) {
  const description = `<p>${text(item.description)}</p>`;
  if (!spectrum) return `<li><h3>${link(item)}</h3>${description}</li>`;
  const arrow = '<svg aria-hidden="true"><use href="#arrow"/></svg>';
  const title = `<h3>${text(item.name)}${arrow}</h3>`;
  return `<li>${link(item, title + description)}</li>`;
}

// Only template-controlled markup is inserted as HTML. Free text is escaped
// before resolving references to schools, people and research topics.
function expand(template, values) {
  return template.replace(/\{(\w+)\}/g, (_, key) => {
    if (!Object.hasOwn(values, key)) throw new Error(`Unknown profile reference: ${key}`);
    return values[key];
  });
}

export function renderPage(profile, edition) {
  const spectrum = edition === 'spectrum';
  const dir = spectrum ? 'spectrum/' : '';
  const current = profile.education.find(entry => entry.id === profile.affiliation);
  if (!current) throw new Error('The affiliation must reference an education id');
  const schools = Object.fromEntries(profile.education.map(entry => [entry.id, text(entry.school)]));
  if (Object.keys(schools).length !== profile.education.length) throw new Error('Duplicate education id');
  const name = text(profile.name);
  const affiliation = text(current.school);
  const interests = list.format(profile.interests.map(({label, view}) => {
    if (view && !['generate', 'spectral', 'detect'].includes(view)) throw new Error(`Unknown preview: ${view}`);
    const data = spectrum && view ? ` data-view="${view}"` : '';
    return `<strong${data}>${text(label)}</strong>`;
  }));
  const plain = {...schools, name, affiliation, interests: list.format(profile.interests.map(topic => text(topic.label)))};
  const rich = {...plain, interests, advisors: advisors(current)};
  const fields = {
    name, chineseName: text(profile.chineseName), position: text(profile.position),
    affiliation, portrait: text(profile.portrait), wechat: text(profile.wechat),
    email: text(profile.email), maskedEmail: text(profile.email).replaceAll('.', ' [dot] ').replace('@', ' [at] '),
    scholar: url(profile.scholar), github: url(profile.github),
    description: expand(text(profile.description), plain),
    bio: expand(text(profile.bio), rich), research: expand(text(profile.research), rich),
    education: profile.education.map(entry => education(entry, spectrum)).join('\n'),
    toysIntro: text(profile.toysIntro), toys: profile.toys.map(item => toy(item, spectrum)).join('\n'),
    styleVersion: version(dir + 'style.css'), editionsVersion: version('editions.css'),
    scriptVersion: version(spectrum ? 'spectrum/main.js' : 'script.js'),
    filmVersion: spectrum ? version('spectrum/film.js') : ''
  };
  return read(dir + 'index.html').replace(/(^ *)?\{\{(\w+)\}\}/gm, (_, indent = '', key) => {
    if (!Object.hasOwn(fields, key)) throw new Error(`Unknown page field: ${key}`);
    return indent + fields[key].replaceAll('\n', '\n' + indent);
  });
}

export function build(output = join(root, '_site')) {
  const profile = JSON.parse(read('profile.json'));
  for (const image of [profile.portrait, profile.wechat]) {
    if (basename(image) !== image) throw new Error('Images must be filenames in imgs/');
  }
  const files = [
    '.nojekyll', 'favicon.svg', 'style.css', 'script.js', 'editions.css',
    'planet-day.js', 'planet-time.mjs', 'planet-layout.mjs', 'planet-motion.mjs', 'planet-crew.mjs', 'planet-scenes.mjs',
    'imgs/' + profile.portrait, 'imgs/' + profile.wechat,
    'spectrum/style.css', 'spectrum/main.js', 'spectrum/film.js', 'spectrum/mark.svg',
    ...['manrope.woff2', 'manrope-LICENSE.txt', 'film.webp', 'film-dark.webp', 'film-small.webp', 'film-small-dark.webp']
      .map(file => 'spectrum/assets/' + file)
  ];
  for (const file of files) {
    mkdirSync(join(output, dirname(file)), {recursive: true});
    copyFileSync(join(root, file), join(output, file));
  }
  writeFileSync(join(output, 'index.html'), renderPage(profile, 'planet'));
  writeFileSync(join(output, 'spectrum/index.html'), renderPage(profile, 'spectrum'));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  build();
  console.log('Built Planet and Spectrum in _site/');
}
