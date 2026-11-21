// ===== LECTURE DE L'EXPORT INSTAGRAM (dans le navigateur, rien n'est envoyé) =====
// Export « Télécharger vos informations », format JSON. Fichier utile :
//   your_instagram_activity/saved/saved_collections.json
// Racine : un tableau, un objet par collection { timestamp, label_values: [...] }.
// label_values : {label: 'Name', value}, Type, Privacy, {label: 'Update time', timestamp_value},
// puis un élément { dict: [...] } qui contient les publications.
// Publication : { title: '', dict: [URL, Caption, Title, {title: 'Hashtags'}, {title: 'Owner'}, {title: 'Brand partner'}] }.
// Les champs sont lus par leur label ou leur title, jamais par leur position.
// Fichier sans dépendance du reste de l'appli : testé dans Node par tests/igexport.test.mjs.

const IgExport = (() => {
  // Textes de l'export : de l'UTF-8 relu comme du Latin-1 (« Ã© » au lieu de « é »). On le répare
  // seulement si chaque caractère tient sur un octet, sinon le texte est déjà correct.
  function fixText(s) {
    if (typeof s !== 'string' || !s) return s || '';
    for (let i = 0; i < s.length; i++) if (s.charCodeAt(i) > 255) return s;
    try { return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(s, c => c.charCodeAt(0))); }
    catch (e) { return s; }
  }

  const byLabel = (list, label) => (list || []).find(x => x && x.label === label);
  const byTitle = (list, title) => (list || []).find(x => x && x.title === title && Array.isArray(x.dict));
  const val = (list, label) => fixText(byLabel(list, label)?.value || '');

  function igCodeOf(url) {
    const m = String(url || '').match(/instagram\.com\/(?:[A-Za-z0-9_.]+\/)?(reels?|p|tv)\/([A-Za-z0-9_-]{5,})/i);
    return m ? { kind: m[1].toLowerCase().startsWith('reel') ? 'reel' : 'post', code: m[2] } : null;
  }

  function parsePost(p) {
    const f = p.dict || [];
    const url = byLabel(f, 'URL')?.href || byLabel(f, 'URL')?.value || '';
    const hashtags = (byTitle(f, 'Hashtags')?.dict || []).map(h => val(h.dict, 'Name').replace(/^#/, '')).filter(Boolean);
    const owner = (byTitle(f, 'Owner')?.dict || [])[0]?.dict || [];
    const code = igCodeOf(url);
    return {
      url: code ? `https://www.instagram.com/${code.kind === 'reel' ? 'reel' : 'p'}/${code.code}/` : '',
      code: code?.code || null, kind: code?.kind || null,
      caption: val(f, 'Caption'), title: val(f, 'Title'), hashtags,
      owner: { username: val(owner, 'Username'), name: val(owner, 'Name'), url: val(owner, 'URL') },
    };
  }

  // Toutes les collections ; deux collections peuvent porter le même nom : on les distingue
  // par leur position dans le fichier (key) et leur date de mise à jour
  function parseCollections(json) {
    if (!Array.isArray(json)) throw new Error('badFormat');
    return json.map((c, index) => {
      const lv = c && Array.isArray(c.label_values) ? c.label_values : [];
      const block = lv.find(x => x && Array.isArray(x.dict) && !('label' in x));
      const posts = (block?.dict || []).map(parsePost);
      const updated = byLabel(lv, 'Update time')?.timestamp_value || c?.timestamp || null;
      return {
        key: `${index}-${updated || 0}`, index,
        name: val(lv, 'Name').trim() || '—',
        updatedAt: updated ? updated * 1000 : null,
        posts,
        withLink: posts.filter(p => p.code).length,
        reels: posts.filter(p => p.kind === 'reel').length,
      };
    }).filter(c => c.posts.length || c.name !== '—');
  }

  // Ce que l'import va faire : nouvelles publications, déjà présentes (même code), sans lien
  function plan(collection, existingIds) {
    const seen = new Set();
    const fresh = [], already = [], noLink = [];
    for (const p of collection.posts) {
      if (!p.code) { noLink.push(p); continue; }
      if (existingIds.has(p.code) || seen.has(p.code)) { already.push(p); continue; }
      seen.add(p.code); fresh.push(p);
    }
    return { fresh, already, noLink };
  }

  // Titre provisoire tiré de la première ligne de la légende (Claude le remplacera)
  function guessTitle(caption) {
    let line = String(caption || '').split(/\n/).map(l => l.trim()).find(l => l.replace(/[#@][\p{L}\p{N}_.]+/gu, '').replace(/[\p{Extended_Pictographic}️‍]/gu, '').trim().length > 3) || '';
    line = line.replace(/[#@][\p{L}\p{N}_.]+/gu, '').replace(/[\p{Extended_Pictographic}️‍]/gu, '').replace(/\s+/g, ' ').trim();
    line = line.replace(/^[\s\-–—•:|!.,]+|[\s\-–—•:|,]+$/g, '');
    if (line.length > 70) line = line.slice(0, 70).replace(/\s+\S*$/, '') + '…';
    return line;
  }

  // ===== Lecture d'un .zip (sans bibliothèque) =====
  // Ne lit que le répertoire du zip puis le fichier voulu : un export avec photos et vidéos
  // peut peser plusieurs Go. Gère les fichiers stockés et compressés (deflate) et le format zip64.
  async function bytes(blob, start, end) { return new DataView(await blob.slice(start, end).arrayBuffer()); }
  const u64 = (dv, o) => dv.getUint32(o, true) + dv.getUint32(o + 4, true) * 2 ** 32;

  async function zipEntries(blob) {
    const tailLen = Math.min(blob.size, 65557 + 20);
    const tail = await bytes(blob, blob.size - tailLen, blob.size);
    let eocd = -1;
    for (let i = tail.byteLength - 22; i >= 0; i--) if (tail.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw new Error('notZip');
    let count = tail.getUint16(eocd + 10, true), cdSize = tail.getUint32(eocd + 12, true), cdOffset = tail.getUint32(eocd + 16, true);
    if (count === 0xffff || cdSize === 0xffffffff || cdOffset === 0xffffffff) {
      const loc = eocd - 20;
      if (loc < 0 || tail.getUint32(loc, true) !== 0x07064b50) throw new Error('notZip');
      const z64 = u64(tail, loc + 8);
      const rec = await bytes(blob, z64, z64 + 56);
      if (rec.getUint32(0, true) !== 0x06064b50) throw new Error('notZip');
      count = u64(rec, 32); cdSize = u64(rec, 40); cdOffset = u64(rec, 48);
    }
    const cd = await bytes(blob, cdOffset, cdOffset + cdSize);
    const dec = new TextDecoder();
    const entries = [];
    let o = 0;
    for (let n = 0; n < count && o + 46 <= cd.byteLength; n++) {
      if (cd.getUint32(o, true) !== 0x02014b50) throw new Error('notZip');
      const method = cd.getUint16(o + 10, true);
      let comp = cd.getUint32(o + 20, true), size = cd.getUint32(o + 24, true), local = cd.getUint32(o + 42, true);
      const nameLen = cd.getUint16(o + 28, true), extraLen = cd.getUint16(o + 30, true), commentLen = cd.getUint16(o + 32, true);
      const name = dec.decode(new Uint8Array(cd.buffer, cd.byteOffset + o + 46, nameLen));
      // Champ zip64 (0x0001) : tailles et position quand elles dépassent 4 Go
      let e = o + 46 + nameLen;
      const eEnd = e + extraLen;
      while (e + 4 <= eEnd) {
        const id = cd.getUint16(e, true), len = cd.getUint16(e + 2, true);
        if (id === 1) {
          let p = e + 4;
          if (size === 0xffffffff) { size = u64(cd, p); p += 8; }
          if (comp === 0xffffffff) { comp = u64(cd, p); p += 8; }
          if (local === 0xffffffff) { local = u64(cd, p); }
        }
        e += 4 + len;
      }
      entries.push({ name, method, comp, size, local });
      o = eEnd + commentLen;
    }
    return entries;
  }

  async function zipText(blob, entry) {
    const h = await bytes(blob, entry.local, entry.local + 30);
    if (h.getUint32(0, true) !== 0x04034b50) throw new Error('notZip');
    const start = entry.local + 30 + h.getUint16(26, true) + h.getUint16(28, true);
    const data = blob.slice(start, start + entry.comp);
    if (entry.method === 0) return data.text();
    if (entry.method === 8) {
      if (typeof DecompressionStream === 'undefined') throw new Error('unsupported');
      return new Response(data.stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    }
    throw new Error('unsupported');
  }

  const COLLECTIONS_RE = /(^|\/)saved\/saved_collections\.json$/i;

  // Fichier choisi par l'utilisateur (.zip de l'export ou saved_collections.json) → collections
  async function readFile(file) {
    const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
    const isZip = head[0] === 0x50 && head[1] === 0x4b;
    let text;
    if (isZip) {
      const entries = await zipEntries(file);
      const entry = entries.find(e => COLLECTIONS_RE.test(e.name));
      if (!entry) {
        if (entries.some(e => /saved_collections\.html$/i.test(e.name))) throw new Error('htmlExport');
        throw new Error('noSaved');
      }
      text = await zipText(file, entry);
    } else {
      if (/\.html?$/i.test(file.name || '')) throw new Error('htmlExport');
      text = await file.text();
    }
    let json;
    try { json = JSON.parse(text); } catch (e) { throw new Error('badJson'); }
    // saved_posts.json (liste à plat, sans collections) : pas le bon fichier
    // (même forme de racine, mais chaque élément est une publication : un URL et pas de Name)
    const first = Array.isArray(json) ? json[0]?.label_values : null;
    if (first && byLabel(first, 'URL') && !byLabel(first, 'Name')) throw new Error('postsFile');
    const collections = parseCollections(json);
    if (!collections.length) throw new Error('noCollections');
    return collections;
  }

  return { fixText, parsePost, parseCollections, plan, guessTitle, zipEntries, zipText, readFile };
})();
