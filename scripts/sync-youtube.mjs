// Synchronise la chaîne YouTube « Anne-Charlotte - Manger libre » vers
// src/data/youtube.json et public/img/youtube/<id>.jpg (miniatures).
//
// 01/12/2026 : le site ne lit pas les vidéos chez lui. Chaque carte renvoie
// vers YouTube (objectif : des vues et des abonnés sur la chaîne). Ce script
// tourne avant chaque build (CI : push sur main + build de nuit à 4 h 30) :
// une vidéo publiée sur YouTube apparaît sur le site le lendemain matin.
//
// Aucun secret : le flux RSS public de la chaîne suffit. Il ne donne que les
// 15 dernières vidéos, donc on GARDE celles déjà connues dans youtube.json.
// En cas d'échec réseau, le fichier existant reste tel quel et le build
// continue (le step CI est en continue-on-error).
//
// Usage : node scripts/sync-youtube.mjs

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';

const CHAINE_ID = 'UCBWNtyvaMqlgB2AHN5ywtQQ';
const FLUX = `https://www.youtube.com/feeds/videos.xml?channel_id=${CHAINE_ID}`;
const FICHIER = 'src/data/youtube.json';
const DOSSIER_IMG = 'public/img/youtube';
const NAVIGATEUR = 'Mozilla/5.0 (compatible; annecharlotte-site/1.0)';

const decoder = (s) =>
  s
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', '’')
    .replaceAll("'", '’');

function lireExistant() {
  try {
    return JSON.parse(readFileSync(FICHIER, 'utf8')).videos ?? [];
  } catch {
    return [];
  }
}

async function texte(url) {
  const r = await fetch(url, { headers: { 'User-Agent': NAVIGATEUR, 'Accept-Language': 'fr-BE,fr' } });
  if (!r.ok) throw new Error(`${url} : ${r.status}`);
  return r.text();
}

// Durée en secondes, lue sur la page de la vidéo (le flux RSS ne la donne pas).
async function duree(id) {
  try {
    const html = await texte(`https://www.youtube.com/watch?v=${id}`);
    const m = html.match(/"lengthSeconds":"(\d+)"/);
    return m ? Number(m[1]) : null;
  } catch {
    return null;
  }
}

// Miniature : la verticale d'origine pour un short (oardefault), la grande
// pour une vidéo longue (maxresdefault). Réduite avec sharp si présent.
async function miniature(video) {
  const essais = video.short ? ['oardefault', 'hqdefault'] : ['maxresdefault', 'hqdefault'];
  for (const taille of essais) {
    try {
      const r = await fetch(`https://i.ytimg.com/vi/${video.id}/${taille}.jpg`);
      if (!r.ok) continue;
      let image = Buffer.from(await r.arrayBuffer());
      try {
        const sharp = (await import('sharp')).default;
        image = video.short
          ? await sharp(image).resize(360, 640, { fit: 'cover' }).jpeg({ quality: 74, mozjpeg: true }).toBuffer()
          : await sharp(image).resize(720, 405, { fit: 'cover' }).jpeg({ quality: 74, mozjpeg: true }).toBuffer();
      } catch {
        // sharp absent : on garde l'image telle quelle.
      }
      writeFileSync(`${DOSSIER_IMG}/${video.id}.jpg`, image);
      return true;
    } catch {
      // essai suivant
    }
  }
  return existsSync(`${DOSSIER_IMG}/${video.id}.jpg`);
}

async function principal() {
  const existant = lireExistant();
  const parId = new Map(existant.map((v) => [v.id, v]));

  let xml;
  try {
    xml = await texte(FLUX);
  } catch (e) {
    console.warn(`YouTube injoignable, youtube.json reste tel quel (${e.message}).`);
    return;
  }

  const entrees = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map((m) => m[1]);
  for (const e of entrees) {
    const id = e.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1];
    if (!id) continue;
    const titre = decoder(e.match(/<title>([^<]*)<\/title>/)?.[1] ?? '').trim();
    const publie = (e.match(/<published>([^<]+)<\/published>/)?.[1] ?? '').slice(0, 10);
    const lien = e.match(/<link rel="alternate" href="([^"]+)"/)?.[1] ?? '';
    const short = lien.includes('/shorts/');
    const avant = parId.get(id) ?? {};
    parId.set(id, {
      id,
      titre,
      publie,
      short,
      url: short ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`,
      duree: avant.duree ?? null,
    });
  }

  mkdirSync(DOSSIER_IMG, { recursive: true });
  const videos = [...parId.values()].sort((a, b) => b.publie.localeCompare(a.publie));
  for (const v of videos) {
    if (v.duree == null) v.duree = await duree(v.id);
    v.miniature = (await miniature(v)) ? `/img/youtube/${v.id}.jpg` : null;
  }

  writeFileSync(
    FICHIER,
    JSON.stringify(
      {
        _commentaire:
          'Généré par scripts/sync-youtube.mjs depuis le flux de la chaîne Manger libre. Ne pas éditer à la main : les choix de vidéos par page sont dans src/data/videos.ts.',
        chaine: 'https://www.youtube.com/@annecha-mangerlibre',
        majLe: new Date().toISOString().slice(0, 10),
        videos,
      },
      null,
      2,
    ) + '\n',
  );
  console.log(`YouTube : ${videos.length} vidéos (${videos.filter((v) => !v.short).length} longues).`);
}

await principal();
