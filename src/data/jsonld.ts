// Générateurs JSON-LD. Le socle du SEO local et du GEO : chaque page émet
// les schémas qui la décrivent, générés depuis les mêmes données que le HTML.
import { SITE } from './site';

export function faqJsonLd(items: ReadonlyArray<{ q: string; r: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.r },
    })),
  };
}

// Le cabinet comme entreprise locale de santé, spécialité diététique.
export function cabinetJsonLd(cabinet: (typeof SITE.cabinets)[number], site: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'MedicalBusiness',
    name: `${SITE.nom} — ${cabinet.nom}`,
    medicalSpecialty: 'https://schema.org/DietNutrition',
    url: site,
    telephone: SITE.telephone,
    email: SITE.email,
    priceRange: '80€-390€',
    address: {
      '@type': 'PostalAddress',
      streetAddress: cabinet.rue,
      postalCode: cabinet.codePostal,
      addressLocality: cabinet.ville,
      addressRegion: 'Namur',
      addressCountry: 'BE',
    },
    openingHours: 'Mo-Fr 08:30-17:00',
    founder: { '@id': site + '#anne-charlotte' },
  };
}

// Le cabinet qu'une page ville annonce à Google : celui que ses textes (CMS
// Notion) citent en premier. Aucun cité = Malonne, le cabinet principal.
// 01/12/2026 : la page Namur et les quartiers de Namur annonçaient Malonne alors
// que leurs textes et la fiche Google principale disent rue Martine Bourtonbourt.
export function cabinetPourVille(textes: string) {
  const malonne = SITE.cabinets[0];
  const namur = SITE.cabinets.find((c) => c.ville === 'Namur') ?? malonne;
  const iNamur = textes.indexOf('Bourtonbourt');
  const iMalonne = textes.indexOf('Lessire');
  if (iNamur === -1) return malonne;
  return iMalonne === -1 || iNamur < iMalonne ? namur : malonne;
}

// Une page ville : le cabinet + la zone desservie.
export function villeJsonLd(
  ville: string,
  site: string,
  cabinet: (typeof SITE.cabinets)[number] = SITE.cabinets[0],
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'MedicalBusiness',
    name: `${SITE.nom} — consultations pour ${ville}`,
    medicalSpecialty: 'https://schema.org/DietNutrition',
    url: site,
    telephone: SITE.telephone,
    priceRange: '80€-390€',
    areaServed: { '@type': 'City', name: ville },
    address: {
      '@type': 'PostalAddress',
      streetAddress: cabinet.rue,
      postalCode: cabinet.codePostal,
      addressLocality: cabinet.ville,
      addressCountry: 'BE',
    },
    founder: { '@id': site + '#anne-charlotte' },
  };
}
