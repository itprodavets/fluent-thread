export const bookShelfHref = '#resources/books';
export const gatsbyBookHref = bookShelfHref + '/the-great-gatsby';
export const gatsbyFilmId = 'the-great-gatsby-2013';
export const gatsbyFilmHref = '#screen/' + gatsbyFilmId;
export const chapterNumerals = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'] as const;

export function gatsbyChapterHref(chapter: number) {
  return gatsbyBookHref + '/chapter-' + chapter;
}

export function gatsbyChapterNumber(hash: string) {
  const prefix = gatsbyBookHref + '/chapter-';
  if (!hash.startsWith(prefix)) return undefined;
  const number = Number(hash.slice(prefix.length));
  return Number.isInteger(number) && number >= 1 && number <= chapterNumerals.length && hash === gatsbyChapterHref(number) ? number : undefined;
}
