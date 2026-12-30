/**
 * Maps ISO 3166-1 alpha-2 country codes (e.g. "US", "NG", "GB") to Nursing Exam Keys
 * pricing buckets.
 *
 * Bucket definitions:
 *   - nigeria       → only "NG"
 *   - other_africa  → all African countries EXCEPT Nigeria
 *   - europe        → all of geographic Europe (UK, EU, EEA, Eastern Europe,
 *                    microstates, plus Turkey which is transcontinental)
 *   - dollar        → everything else (default — includes US, CA, AU, Asia,
 *                    Middle East, South America, etc.)
 *
 * The user-selected "country" dropdown on the signup form is purely cosmetic
 * — it does NOT drive pricing. Only the IP-detected country (CF-IPCountry
 * header, fallback to ipinfo.io) determines the bucket and therefore the
 * price. This is the core anti-fraud mechanism: a user in the US cannot
 * pay the Nigerian price no matter what country they pick in the dropdown.
 *
 * Sources:
 *   - ISO 3166-1 alpha-2 official country codes
 *   - UN geoscheme for continent groupings
 */

// All African country ISO codes EXCEPT Nigeria (NG), which gets its own bucket.
const AFRICA_ISO = [
  'DZ', // Algeria
  'AO', // Angola
  'BJ', // Benin
  'BW', // Botswana
  'BF', // Burkina Faso
  'BI', // Burundi
  'CM', // Cameroon
  'CV', // Cape Verde
  'CF', // Central African Republic
  'TD', // Chad
  'KM', // Comoros
  'CG', // Congo (Republic)
  'CD', // Congo (DRC)
  'CI', // Côte d'Ivoire
  'DJ', // Djibouti
  'EG', // Egypt
  'GQ', // Equatorial Guinea
  'ER', // Eritrea
  'SZ', // Eswatini
  'ET', // Ethiopia
  'GA', // Gabon
  'GM', // Gambia
  'GH', // Ghana
  'GN', // Guinea
  'GW', // Guinea-Bissau
  'KE', // Kenya
  'LS', // Lesotho
  'LR', // Liberia
  'LY', // Libya
  'MG', // Madagascar
  'MW', // Malawi
  'ML', // Mali
  'MR', // Mauritania
  'MU', // Mauritius
  'MA', // Morocco
  'MZ', // Mozambique
  'NA', // Namibia
  'NE', // Niger
  'RW', // Rwanda
  'ST', // São Tomé and Príncipe
  'SN', // Senegal
  'SC', // Seychelles
  'SL', // Sierra Leone
  'SO', // Somalia
  'ZA', // South Africa
  'SS', // South Sudan
  'SD', // Sudan
  'TZ', // Tanzania
  'TG', // Togo
  'TN', // Tunisia
  'UG', // Uganda
  'EH', // Western Sahara
  'ZM', // Zambia
  'ZW'  // Zimbabwe
];

// All of geographic Europe: EU + EFTA + UK + Eastern Europe + Balkans + microstates + Turkey
const EUROPE_ISO = [
  // EU members (27)
  'AT', // Austria
  'BE', // Belgium
  'BG', // Bulgaria
  'HR', // Croatia
  'CY', // Cyprus
  'CZ', // Czechia
  'DK', // Denmark
  'EE', // Estonia
  'FI', // Finland
  'FR', // France
  'DE', // Germany
  'GR', // Greece
  'HU', // Hungary
  'IE', // Ireland
  'IT', // Italy
  'LV', // Latvia
  'LT', // Lithuania
  'LU', // Luxembourg
  'MT', // Malta
  'NL', // Netherlands
  'PL', // Poland
  'PT', // Portugal
  'RO', // Romania
  'SK', // Slovakia
  'SI', // Slovenia
  'ES', // Spain
  'SE', // Sweden
  // EFTA / non-EU Western Europe
  'IS', // Iceland
  'LI', // Liechtenstein
  'NO', // Norway
  'CH', // Switzerland
  // UK
  'GB', // United Kingdom
  // Eastern Europe + Balkans + transcontinental
  'AL', // Albania
  'BA', // Bosnia and Herzegovina
  'ME', // Montenegro
  'MK', // North Macedonia
  'MD', // Moldova
  'RS', // Serbia
  'UA', // Ukraine
  'BY', // Belarus
  'RU', // Russia
  'XK', // Kosovo
  'TR', // Turkey (transcontinental — assign to Europe bucket)
  // Microstates
  'VA', // Vatican City
  'SM', // San Marino
  'MC', // Monaco
  'AD'  // Andorra
];

/**
 * Map an ISO 3166-1 alpha-2 country code to a pricing bucket.
 *
 * @param {string|null|undefined} isoCode — e.g. "US", "NG", "GB" (case-insensitive)
 * @returns {string} — "nigeria" | "other_africa" | "europe" | "dollar"
 *                     (default = "dollar" for anything not recognized, including null/undefined)
 */
function mapCountryToBucket(isoCode) {
  if (!isoCode || typeof isoCode !== 'string') return 'dollar';
  const cc = isoCode.trim().toUpperCase();
  if (!cc) return 'dollar';
  if (cc === 'NG') return 'nigeria';
  if (AFRICA_ISO.includes(cc)) return 'other_africa';
  if (EUROPE_ISO.includes(cc)) return 'europe';
  return 'dollar';
}

module.exports = {
  AFRICA_ISO,
  EUROPE_ISO,
  mapCountryToBucket
};
