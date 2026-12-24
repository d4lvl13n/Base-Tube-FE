/** What a search compares: "Matériel" and "materiel" are one word. */
export const plain = (written: string) => written.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Every word of the search is somewhere in the text. */
export const saysAll = (written: string, search: string) => {
  const text = plain(written);
  return plain(search).split(/\s+/).filter(Boolean).every((word) => text.includes(word));
};
