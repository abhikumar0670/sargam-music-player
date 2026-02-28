/**
 * Decode HTML entities in song names, artist names, etc.
 * The JioSaavn API returns strings with HTML entities like &amp; &quot; &#039; etc.
 */

const ENTITY_MAP: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#039;': "'",
  '&#39;': "'",
  '&apos;': "'",
  '&#x27;': "'",
  '&#x2F;': '/',
  '&nbsp;': ' ',
  '&mdash;': '—',
  '&ndash;': '–',
  '&hellip;': '…',
  '&laquo;': '«',
  '&raquo;': '»',
  '&copy;': '©',
  '&reg;': '®',
  '&trade;': '™',
};

export function decodeHtml(text: string): string {
  if (!text) return '';
  
  let decoded = text;
  
  // Replace named entities
  for (const [entity, char] of Object.entries(ENTITY_MAP)) {
    decoded = decoded.split(entity).join(char);
  }
  
  // Replace numeric entities like &#123;
  decoded = decoded.replace(/&#(\d+);/g, (_match, dec) => {
    return String.fromCharCode(parseInt(dec, 10));
  });
  
  // Replace hex entities like &#x1F;
  decoded = decoded.replace(/&#x([0-9a-fA-F]+);/g, (_match, hex) => {
    return String.fromCharCode(parseInt(hex, 16));
  });
  
  return decoded;
}
