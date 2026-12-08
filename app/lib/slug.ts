// Readable plant URLs: "Ithuriel’s spear “Rudy“" -> "ithuriels-spear-rudy".
// Shared by the seed generator and the admin plant editor so slugs always match.
export function slugify(name: string): string {
  return name
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/['’‘"“”]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
