// La prochaine disponibilité, lue sur cal.com AU MOMENT DU BUILD (jamais
// depuis le navigateur des visiteurs : aucun appel tiers côté site).
// Le build de nuit (publier.yml, 4h30 UTC) la remet à jour chaque matin.
// Si cal.com ne répond pas, on renvoie null (ou une liste vide) et la ligne
// ne s'affiche pas.

const CAL_SLOTS = 'https://api.cal.com/v2/slots';
const UTILISATEUR = 'anne-charlotte-diet';
const FUSEAU = 'Europe/Brussels';

export type Creneau = { iso: string; libelle: string };

const cache = new Map<string, Promise<Date[]>>();
function creneaux(eventTypeSlug: string): Promise<Date[]> {
  if (!cache.has(eventTypeSlug)) cache.set(eventTypeSlug, lire(eventTypeSlug));
  return cache.get(eventTypeSlug)!;
}

export async function prochaineDispo(eventTypeSlug: string): Promise<string | null> {
  const [premier] = await creneaux(eventTypeSlug);
  return premier ? formater(premier) : null;
}

// 08/12/2026 : les prochaines dispos, une par jour (le premier créneau de
// chacun des `nombre` prochains jours ouverts), pour qu'on voie d'un coup
// d'œil un soir, un midi, une matinée… et pas trois heures du même soir.
// Liste vide = on n'affiche rien.
export async function prochainesDispos(eventTypeSlug: string, nombre = 3): Promise<Creneau[]> {
  const jours = new Set<string>();
  const choisis: Creneau[] = [];
  for (const d of await creneaux(eventTypeSlug)) {
    const jour = jourBruxelles(d);
    if (jours.has(jour)) continue;
    jours.add(jour);
    choisis.push({ iso: d.toISOString(), libelle: formater(d) });
    if (choisis.length === nombre) break;
  }
  return choisis;
}

async function lire(eventTypeSlug: string): Promise<Date[]> {
  const debut = new Date();
  const fin = new Date(debut.getTime() + 45 * 24 * 3600 * 1000);
  const params = new URLSearchParams({
    username: UTILISATEUR,
    eventTypeSlug,
    start: debut.toISOString(),
    end: fin.toISOString(),
    timeZone: FUSEAU,
  });
  try {
    const rep = await fetch(`${CAL_SLOTS}?${params}`, {
      headers: { 'cal-api-version': '2024-09-04' },
      signal: AbortSignal.timeout(8000),
    });
    if (!rep.ok) return [];
    const json = await rep.json();
    return Object.values(json?.data ?? {})
      .flat()
      .map((s: any) => new Date(s.start))
      .filter((d) => !isNaN(+d))
      .sort((a, b) => +a - +b);
  } catch {
    return [];
  }
}

// « 2027-01-05 » : le jour à Bruxelles (pas en UTC).
function jourBruxelles(d: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: FUSEAU, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

// « mar. 6 oct. à 21h30 » (court : tient sur une ligne sur mobile)
function formater(d: Date): string {
  const jour = new Intl.DateTimeFormat('fr-BE', {
    timeZone: FUSEAU, weekday: 'short', day: 'numeric', month: 'short',
  }).format(d);
  const [h, m] = new Intl.DateTimeFormat('fr-BE', {
    timeZone: FUSEAU, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(d).split(':');
  return `${jour} à ${Number(h)}h${m}`;
}
