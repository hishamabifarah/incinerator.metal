import { getSiteUrl } from "../lib/site-url";

export function JsonLd() {
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Incinerator Metal Archive',
    url: getSiteUrl(),
    description:
      'Personal heavy metal archive documenting concerts, festivals, vinyl records, and memorabilia from a Lebanese metalhead.',
    inLanguage: 'en',
    spatialCoverage: {
      '@type': 'Place',
      name: 'Lebanon',
      geo: {
        '@type': 'GeoCoordinates',
        latitude: 33.8938,
        longitude: 35.5018,
      },
    },
    about: [
      { '@type': 'Thing', name: 'Heavy Metal Music' },
      { '@type': 'Thing', name: 'Lebanese Metal Scene' },
      { '@type': 'Thing', name: 'Vinyl Records' },
      { '@type': 'Thing', name: 'Music Festivals' },
    ],
    sameAs: [
      'https://www.instagram.com/incinerator.metal/',
      'https://www.last.fm/user/incinerator',
      'https://www.discogs.com/user/incinerator.metal/collection',
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
    />
  );
}