// Les vidéos YouTube sur le site (01/12/2026).
// Objectif (ACJ) : faire des vues sur la chaîne. Le site ne lit donc PAS les
// vidéos chez lui : chaque carte ouvre YouTube, et chaque vidéo renvoie déjà
// vers le site dans sa description.
//
// La liste vient de youtube.json (scripts/sync-youtube.mjs, à chaque build).
// Ici, seulement les choix : quelle vidéo sur quelle page, et le texte qui
// l'accompagne. Un id absent de youtube.json est ignoré sans casser la page.
import youtube from './youtube.json';

export interface Video {
  id: string;
  titre: string;
  publie: string;
  short: boolean;
  url: string;
  duree: number | null;
  miniature: string | null;
}

export const CHAINE = {
  nom: 'Manger libre',
  url: youtube.chaine,
  videos: `${youtube.chaine}/videos`,
  // Ouvre directement la fenêtre « S'abonner » de YouTube.
  abonner: `${youtube.chaine}?sub_confirmation=1`,
};

const toutes = (youtube.videos as Video[]).filter((v) => v.miniature);

export const videosLongues = toutes.filter((v) => !v.short);
export const shorts = toutes.filter((v) => v.short);
export const video = (id: string) => toutes.find((v) => v.id === id);

/** « 13 min » pour une vidéo longue, rien pour un short. */
export function dureeLisible(v: Video) {
  if (v.short || !v.duree) return '';
  return `${Math.round(v.duree / 60)} min`;
}

// Une vidéo par page thème, avec une phrase pour dire pourquoi la regarder.
// Les phrases reprennent ce qu'Anne-Charlotte dit dans la vidéo elle-même.
export const VIDEO_PAR_PAGE: Record<string, { id: string; intro: string }> = {
  '/mieux-manger/': {
    id: '-5pd6xxpw6o',
    intro:
      'Pourquoi un menu imposé marche si bien au début, pourquoi il devient si dur à tenir, et ce que je fais à la place en consultation.',
  },
  '/sante-feminine/': {
    id: 'C4m4bUMGwGE',
    intro:
      'Tes hormones bougent parfois dès la fin de la trentaine, et la graisse a tendance à venir se ranger au niveau du ventre. Mais ton métabolisme, lui, ne ralentit pas. Alors d’où viennent ces kilos ?',
  },
  '/troubles-digestifs/': {
    id: '9DaBy6eqc3g',
    intro:
      'Dans ton intestin, c’est un peu comme dans un zoo : tu ne donnes pas la même chose à manger à un lion et à un panda. Une minute pour comprendre pourquoi varier compte.',
  },
  '/parcours/': {
    id: '-5pd6xxpw6o',
    intro:
      'Ma façon de voir la diététique, en 13 minutes : pourquoi j’ai arrêté d’écrire des menus, et ce que je fais à la place.',
  },
  '/accompagnement/': {
    id: 'YlKfuXsgA3c',
    intro: 'En 30 secondes : par où on commence, si ce n’est pas par un menu.',
  },
};
