// Tests du lecteur d'export Instagram (js/igexport.js), sur un faux export inventé.
// Lancer : node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import vm from 'node:vm';

const src = readFileSync(new URL('../js/igexport.js', import.meta.url), 'utf8');
const ctx = { TextDecoder, Blob, DecompressionStream, Response, Uint8Array, DataView, Math, JSON, Error, Set, Array, String, Object };
vm.createContext(ctx);
vm.runInContext(src + '\nthis.IgExport = IgExport;', ctx);
const { IgExport } = ctx;

// Encodage cassé comme dans les vrais exports : octets UTF-8 relus comme du Latin-1
const broken = s => Buffer.from(s, 'utf8').toString('latin1');

const post = (url, caption, { hashtags = [], user = 'cuisine.test', name = 'Cuisine Test' } = {}) => ({
  title: '',
  dict: [
    ...(url ? [{ label: 'URL', value: url, href: url }] : []),
    { label: 'Caption', value: broken(caption) },
    { label: 'Title', value: '' },
    { dict: hashtags.map(h => ({ dict: [{ label: 'Name', value: broken('#' + h) }], title: '' })), title: 'Hashtags' },
    { dict: [{ dict: [{ label: 'URL', value: 'https://exemple.test/bio' }, { label: 'Name', value: broken(name) }, { label: 'Username', value: user }], title: '' }], title: 'Owner' },
    { dict: [], title: 'Brand partner' },
  ],
});
const collection = (name, updated, posts) => ({
  timestamp: updated - 1000, media: [],
  label_values: [
    { label: 'Name', value: broken(name) }, { label: 'Type', value: 'Default' }, { label: 'Privacy', value: 'Private' },
    { label: 'Update time', timestamp_value: updated },
    { dict: posts },
  ],
});
const fakeExport = [
  collection('Sport', 1780000000, [post('https://www.instagram.com/reel/SportAAA111/', 'Gainage')]),
  collection('Idées repas', 1785000000, [
    post('https://www.instagram.com/reel/FakeReel001/', 'Crème brûlée 🍮 facile\n200 g de sucre', { hashtags: ['dessert', 'crèmebrûlée'] }),
    post('https://www.instagram.com/p/FakePost002/', 'Œufs cocotte'),
    post('https://www.instagram.com/someone/reel/FakeReel003/?igsh=abc', '#apero @ami.test\nHoumous express aux pois chiches et au citron confit, prêt en cinq minutes chrono'),
    post('', 'Publication sans lien'),
    post('https://www.instagram.com/reel/FakeReel001/', 'Doublon dans la même collection'),
  ]),
  collection('Sport', 1700000000, [post('https://www.instagram.com/reel/SportBBB222/', 'Squats')]),
];

test('répare l’encodage et lit les champs par leur label', () => {
  assert.equal(IgExport.fixText(broken('Crème brûlée 🍮')), 'Crème brûlée 🍮');
  assert.equal(IgExport.fixText('déjà correct ✓'), 'déjà correct ✓');
  assert.equal(IgExport.fixText('plain'), 'plain');
  const cols = IgExport.parseCollections(fakeExport);
  assert.equal(cols.length, 3);
  const repas = cols[1];
  assert.equal(repas.name, 'Idées repas');
  assert.equal(repas.posts.length, 5);
  assert.equal(repas.reels, 3);
  const p = repas.posts[0];
  assert.equal(p.code, 'FakeReel001');
  assert.equal(p.url, 'https://www.instagram.com/reel/FakeReel001/');
  assert.equal(p.caption, 'Crème brûlée 🍮 facile\n200 g de sucre');
  assert.deepEqual([...p.hashtags], ['dessert', 'crèmebrûlée']);
  assert.equal(p.owner.username, 'cuisine.test');
  assert.equal(p.owner.url, 'https://exemple.test/bio');
  assert.equal(repas.posts[1].kind, 'post');
  assert.equal(repas.posts[2].url, 'https://www.instagram.com/reel/FakeReel003/');
});

test('distingue deux collections du même nom', () => {
  const cols = IgExport.parseCollections(fakeExport);
  const sports = cols.filter(c => c.name === 'Sport');
  assert.equal(sports.length, 2);
  assert.notEqual(sports[0].key, sports[1].key);
  assert.equal(sports[0].updatedAt, 1780000000 * 1000);
});

test('ne plante pas sur un champ manquant ou un format inattendu', () => {
  const cols = IgExport.parseCollections([{ label_values: [{ label: 'Name', value: 'Vide' }] }, null, { label_values: [{ dict: [{ dict: [] }] }] }]);
  assert.equal(cols[0].name, 'Vide');
  assert.equal(cols[0].posts.length, 0);
  assert.equal(cols[1].posts[0].code, null);
  assert.throws(() => IgExport.parseCollections({}), /badFormat/);
});

test('prévoit l’import : nouvelles, déjà présentes, sans lien', () => {
  const repas = IgExport.parseCollections(fakeExport)[1];
  const plan = IgExport.plan(repas, new Set(['FakePost002']));
  assert.deepEqual([...plan.fresh.map(p => p.code)], ['FakeReel001', 'FakeReel003']);
  assert.equal(plan.already.length, 2); // FakePost002 déjà là + doublon interne
  assert.equal(plan.noLink.length, 1);
  assert.equal(plan.noLink[0].caption, 'Publication sans lien');
});

test('titre provisoire tiré de la légende', () => {
  assert.equal(IgExport.guessTitle('Crème brûlée 🍮 facile\n200 g de sucre'), 'Crème brûlée facile');
  assert.equal(IgExport.guessTitle('#apero @ami.test\nHoumous express aux pois chiches et au citron confit, prêt en cinq minutes chrono'),
    'Houmous express aux pois chiches et au citron confit, prêt en cinq…');
  assert.equal(IgExport.guessTitle(''), '');
  assert.equal(IgExport.guessTitle('🍝🍝 #pasta'), '');
});

// ===== zip =====
function crc32(buf) {
  let c, crc = 0xffffffff;
  for (const b of buf) { c = (crc ^ b) & 0xff; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crc = (crc >>> 8) ^ c; }
  return (crc ^ 0xffffffff) >>> 0;
}
function makeZip(files, method) {
  const locals = [], centrals = [];
  let offset = 0;
  for (const [name, text] of files) {
    const data = Buffer.from(text, 'utf8');
    const body = method === 8 ? deflateRawSync(data) : data;
    const n = Buffer.from(name);
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(method, 8);
    lh.writeUInt32LE(crc32(data), 14); lh.writeUInt32LE(body.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(n.length, 26);
    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(method, 10);
    ch.writeUInt32LE(crc32(data), 16); ch.writeUInt32LE(body.length, 20); ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(n.length, 28); ch.writeUInt32LE(offset, 42);
    locals.push(lh, n, body); centrals.push(ch, n);
    offset += 30 + n.length + body.length;
  }
  const cd = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, end]);
}
const asFile = (buf, name) => { const b = new Blob([buf]); b.name = name; return b; };
const exportFiles = [
  ['your_instagram_activity/saved/saved_music.json', '[]'],
  ['your_instagram_activity/saved/saved_collections.json', JSON.stringify(fakeExport)],
  ['your_instagram_activity/likes/liked_posts.json', '[]'],
];

for (const [method, label] of [[0, 'stocké'], [8, 'compressé']]) {
  test(`lit saved_collections.json dans un zip ${label}`, async () => {
    const cols = await IgExport.readFile(asFile(makeZip(exportFiles, method), 'export.zip'));
    assert.equal(cols.length, 3);
    assert.equal(cols[1].posts[0].caption, 'Crème brûlée 🍮 facile\n200 g de sucre');
  });
}

test('messages clairs quand le fichier ne convient pas', async () => {
  await assert.rejects(IgExport.readFile(asFile(makeZip([['autre/fichier.json', '[]']], 0), 'x.zip')), /noSaved/);
  await assert.rejects(IgExport.readFile(asFile(makeZip([['saved/saved_collections.html', '<html>']], 0), 'x.zip')), /htmlExport/);
  await assert.rejects(IgExport.readFile(asFile(Buffer.from('pas du json'), 'saved_collections.json')), /badJson/);
  await assert.rejects(IgExport.readFile(asFile(Buffer.from(JSON.stringify([{ label_values: [{ label: 'URL', value: 'x' }] }])), 'saved_posts.json')), /postsFile/);
  await assert.rejects(IgExport.readFile(asFile(Buffer.from('PK\u0003\u0004 abîmé'), 'x.zip')), /notZip/);
  const cols = await IgExport.readFile(asFile(Buffer.from(JSON.stringify(fakeExport)), 'saved_collections.json'));
  assert.equal(cols.length, 3);
});
