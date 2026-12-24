import { useQuery } from '@tanstack/react-query';
import { brief as text } from '../copy/brief';
import { plain } from '../search';

/**
 * Two libraries in one. Ours (public/studio-templates) covers the everyday subjects. The one of
 * the base.tube thumbnail pages (https://base.tube/thumbnail-templates.json) covers games and memes.
 */
export const STUDIO_TEMPLATES_ORIGIN = (process.env.REACT_APP_TEMPLATES_ORIGIN || 'https://base.tube').replace(/\/$/, '');
const OWN = '/studio-templates/';
export const OWN_LIBRARY = `${process.env.PUBLIC_URL || ''}${OWN}library.json`;

/** What the video of an example does. */
export type TemplateIntent = keyof typeof text.intents;
export const INTENTS = Object.keys(text.intents) as TemplateIntent[];

export interface StudioTemplate {
  id: string;
  page: string;
  /** Path on base.tube, e.g. /thumbnails/chess/01-brilliant-move.webp, or in this app for our own. */
  image: string;
  alt: string;
  caption: string;
  layout: string;
  /** The visual direction: what the image shows, in plain words. */
  direction: string;
  /** The words written on the image, or '' when there are none. */
  headline: string;
  /** The title of the example's video. */
  title?: string;
  intent?: TemplateIntent;
  /** How the picture is built, for any video: "my subject" stands where the example shows its own. */
  look?: string;
  /** Other words this template is looked for with. */
  search?: string[];
}
type Note = Pick<StudioTemplate, 'intent' | 'look' | 'search'>;

export interface TemplateLibrary {
  pages: { slug: string; name: string }[];
  templates: StudioTemplate[];
}

async function read(address: string): Promise<TemplateLibrary & { notes?: Record<string, Note> }> {
  const response = await fetch(address);
  if (!response.ok) throw new Error(`Templates ${response.status}`);
  const body = await response.json();
  if (!body || !Array.isArray(body.templates) || !Array.isArray(body.pages)) throw new Error('Templates unreadable');
  return body;
}

/** Either library is enough on its own. */
async function fetchLibrary(): Promise<TemplateLibrary> {
  const [own, site] = await Promise.allSettled([read(OWN_LIBRARY), read(`${STUDIO_TEMPLATES_ORIGIN}/thumbnail-templates.json`)]);
  if (own.status === 'rejected' && site.status === 'rejected') throw site.reason;
  const ours = own.status === 'fulfilled' ? own.value : { pages: [], templates: [], notes: undefined };
  const theirs = site.status === 'fulfilled' ? site.value : { pages: [], templates: [] };
  return {
    pages: [...ours.pages, ...theirs.pages],
    templates: [...ours.templates, ...theirs.templates.map((template) => ({ ...template, ...ours.notes?.[template.id] }))],
  };
}

export function useStudioTemplates(enabled = true) {
  return useQuery({ queryKey: ['studio-templates'], queryFn: fetchLibrary, enabled, staleTime: 60 * 60 * 1000, retry: 1 });
}

/** Our own images are already small. Those of base.tube are resized there. */
export const templateImageUrl = ({ image }: Pick<StudioTemplate, 'image'>, width: 384 | 640 | 1080 = 384) =>
  image.startsWith(OWN) ? `${process.env.PUBLIC_URL || ''}${image}` : `${STUDIO_TEMPLATES_ORIGIN}/_next/image?url=${encodeURIComponent(image)}&w=${width}&q=75`;

/** Words written on the example image: "3:00 AM", Text "why", or none at all. */
const ON_IMAGE = /"[^"a-z]{0,60}"|\b[Tt]ext\b[^"]*"|^No text\b/;

/**
 * The template's look, for another video. Where it was written for any video, it is taken as it
 * is. Else the example's own story ("My best brainrot got stolen.") and the words on its image
 * are left out, and the rest is said to be an example.
 */
export function templateDirection({ layout, direction, look }: Pick<StudioTemplate, 'layout' | 'direction' | 'look'>): string {
  if (look) return look;
  const sentences = (direction.match(/(?:"[^"]*"|[^.?!"]|[.?!](?!\s|$))+(?:[.?!]|$)/g) ?? [direction]).map((sentence) => sentence.trim()).filter(Boolean);
  const drawn = sentences.filter((sentence) => !ON_IMAGE.test(sentence));
  const [first, ...rest] = drawn;
  const isStory = rest.length > 0 && first.length < 70 && !/\b(style|look|light|format|view|shot|frame|close-up)\b/i.test(first);
  const scene = (isStory ? rest : drawn).join(' ');
  return text.fromTemplate(layout, scene);
}

const SMALL_WORDS = new Set(['a', 'an', 'the', 'my', 'your', 'i', 'of', 'for', 'to', 'in', 'on', 'with', 'and', 'or', 'vs', 'about', 'video', 'videos', 'thumbnail', 'thumbnails', 'template', 'templates']);
/** "Laptops" and "laptop" are one word, and so are "café" and "cafe". */
const wordsOf = (written: string) => (plain(written).match(/[a-z0-9]+/g) ?? []).map((word) => (word.length > 3 ? word.replace(/s$/, '') : word));

/** How many words of the search a template answers. A word still being typed counts, a short one for less: "car" is a car before it is a card. */
export function searchScore(template: StudioTemplate, pageName: string, wanted: string[]): number {
  const words = wordsOf([template.caption, template.title, template.alt, template.headline, template.layout, pageName, template.intent && text.intents[template.intent], template.direction, ...(template.search ?? [])].join(' '));
  return wanted.reduce((score, word) => {
    if (words.includes(word)) return score + 1;
    return words.some((own) => own.startsWith(word)) ? score + (word.length > 3 ? 1 : 0.5) : score;
  }, 0);
}

/** How many words of the search are in the picture or its title, not only among its other words: a search for "SSD" starts with the SSD. */
function shownScore({ title, alt, caption }: StudioTemplate, wanted: string[]): number {
  const words = wordsOf([title, alt, caption].join(' '));
  return wanted.filter((word) => words.some((own) => own.startsWith(word))).length;
}

/** The templates that answer every word of the search, those that show it first. When none does, those that answer the most. */
export function searchTemplates(templates: StudioTemplate[], pages: TemplateLibrary['pages'], search: string): StudioTemplate[] {
  const typed = wordsOf(search);
  const telling = typed.filter((word) => !SMALL_WORDS.has(word));
  const wanted = telling.length ? telling : typed;
  if (!wanted.length) return templates;
  const names = new Map(pages.map(({ slug, name }) => [slug, name] as const));
  const scored = templates.map((template) => ({ template, score: searchScore(template, names.get(template.page) ?? '', wanted) }));
  const best = Math.max(0, ...scored.map(({ score }) => score));
  if (!best) return [];
  return scored.filter(({ score }) => score === best)
    .map(({ template }) => ({ template, shown: shownScore(template, wanted) }))
    .sort((a, b) => b.shown - a.shown)
    .map(({ template }) => template);
}

/** Looks to add under a short list of results: the same topic first, then the same type of video, then the rest. */
export function closeTemplates(results: StudioTemplate[], all: StudioTemplate[], count: number): StudioTemplate[] {
  const pages = new Set(results.map(({ page }) => page));
  const intents = new Set(results.flatMap(({ intent }) => intent ?? []));
  const rest = all.filter((template) => !results.includes(template));
  const near = (template: StudioTemplate) => (pages.has(template.page) ? 0 : template.intent && intents.has(template.intent) ? 1 : 2);
  return [0, 1, 2].flatMap((rank) => rest.filter((template) => near(template) === rank)).slice(0, count);
}

/** A first look at the library: one template of each page in turn, so neighbors differ. */
export function variedTemplates(templates: StudioTemplate[], count: number): StudioTemplate[] {
  const pages = new Map<string, StudioTemplate[]>();
  for (const template of templates) pages.set(template.page, [...(pages.get(template.page) || []), template]);
  const chosen: StudioTemplate[] = [];
  for (let turn = 0; chosen.length < Math.min(count, templates.length); turn += 1) {
    for (const list of Array.from(pages.values())) if (list[turn] && chosen.length < count) chosen.push(list[turn]);
  }
  return chosen;
}
