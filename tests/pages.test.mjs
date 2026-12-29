import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { build, renderPage } from '../build.mjs';

const profile = JSON.parse(readFileSync(new URL('../profile.json', import.meta.url)));
const visible = html => html.replace(/<!--[\s\S]*?-->/g, '');

test('editing one profile updates both static pages, including links and metadata', () => {
  const next = structuredClone(profile);
  next.name = 'A & B';
  next.email = 'test.person@example.org';
  next.education.find(entry => entry.id === next.affiliation).school = 'New University';
  next.research = 'I study {interests}.';
  next.interests = [{label: 'one < two', view: 'detect'}, {label: 'painting'}];
  next.toys.push({name: 'Tool', url: 'https://example.org/?a=1&b=2', description: 'Tea & coffee'});
  for (const edition of ['planet', 'spectrum']) {
    const html = visible(renderPage(next, edition));
    assert.match(html, /<title>A &amp; B/);
    assert.match(html, /<meta name="description" content="[^"]*New University[^"]*one &lt; two and painting/);
    assert.match(html, /<p>I study <strong[^>]*>one &lt; two<\/strong> and <strong>painting<\/strong>\.<\/p>/);
    assert.match(html, /href="mailto:test.person@example.org"/);
    assert.match(html, /<h3>New University<\/h3>/);
    assert.match(html, /href="https:\/\/example.org\/\?a=1&amp;b=2"/);
    assert.match(html, /<p>Tea &amp; coffee<\/p>/);
    assert.equal(html.includes('data-view="detect"'), edition === 'spectrum');
    assert.equal(html.includes(profile.email), false);
  }
});

test('invalid profile references and unsafe links fail the build', () => {
  assert.throws(() => renderPage({...profile, bio: '{missing}'}, 'planet'), /Unknown profile reference/);
  assert.throws(() => renderPage({...profile, affiliation: 'missing'}, 'spectrum'), /affiliation/);
  assert.throws(() => renderPage({...profile, github: 'javascript:alert(1)'}, 'planet'), /HTTPS/);
});

test('Planet is the default and both editions link back to each other without scripts', t => {
  const output = mkdtempSync(join(tmpdir(), 'homepage-'));
  t.after(() => rmSync(output, {recursive: true, force: true}));
  build(output);
  const planet = visible(readFileSync(join(output, 'index.html'), 'utf8'));
  const spectrum = visible(readFileSync(join(output, 'spectrum/index.html'), 'utf8'));
  assert.match(planet, /id="planet"/);
  assert.match(spectrum, /<canvas class="light"/);
  assert.match(planet, /<footer[^>]*>[\s\S]*class="edition-link to-spectrum" href="\.\/spectrum\/"/);
  assert.match(spectrum, /<footer[^>]*>[\s\S]*class="edition-link to-planet" href="\.\.\/"/);
  assert.equal(existsSync(join(output, 'profile.json')), false);
  const external = html => [...html.matchAll(/<a [^>]*href="(https:\/\/[^"]+|mailto:[^"]+)"/g)].map(m => m[1]).sort();
  assert.deepEqual(external(planet), external(spectrum));
  for (const [dir, html] of [['', planet], ['spectrum', spectrum]]) {
    assert.doesNotMatch(html, /\{\{\w+\}\}/);
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
    assert.equal(ids.length, new Set(ids).size);
    for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(id), id);
    const base = pathToFileURL(join(output, dir, 'index.html'));
    const css = readFileSync(new URL('style.css', base), 'utf8');
    const paths = [...html.matchAll(/(?:href|src)="(\.[^"]+)"/g), ...css.matchAll(/url\('(\.[^']+)'\)/g)];
    for (const [, path] of paths) assert.ok(existsSync(new URL(path, base)), path);
  }
});
