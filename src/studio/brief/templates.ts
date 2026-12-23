import { useQuery } from '@tanstack/react-query';
import { brief as text } from '../copy/brief';

/**
 * The template library: every thumbnail made for the base.tube thumbnail pages, with the idea
 * behind it (https://base.tube/thumbnail-templates.json, built with the site).
 */
export const STUDIO_TEMPLATES_ORIGIN = (process.env.REACT_APP_TEMPLATES_ORIGIN || 'https://base.tube').replace(/\/$/, '');

export interface StudioTemplate {
  id: string;
  page: string;
  /** Path on base.tube, e.g. /thumbnails/chess/01-brilliant-move.webp */
  image: string;
  alt: string;
  caption: string;
  layout: string;
  /** The visual direction: what the image shows, in plain words. */
  direction: string;
  /** The words written on the image, or '' when there are none. */
  headline: string;
}

export interface TemplateLibrary {
  categories: { id: string; label: string }[];
  pages: { slug: string; name: string; category: string }[];
  templates: StudioTemplate[];
}

async function fetchLibrary(): Promise<TemplateLibrary> {
  const response = await fetch(`${STUDIO_TEMPLATES_ORIGIN}/thumbnail-templates.json`);
  if (!response.ok) throw new Error(`Templates ${response.status}`);
  const body = await response.json();
  if (!body || !Array.isArray(body.templates) || !Array.isArray(body.pages)) throw new Error('Templates unreadable');
  return { categories: Array.isArray(body.categories) ? body.categories : [], pages: body.pages, templates: body.templates };
}

export function useStudioTemplates(enabled = true) {
  return useQuery({ queryKey: ['studio-templates'], queryFn: fetchLibrary, enabled, staleTime: 60 * 60 * 1000, retry: 1 });
}

/** The image resized by base.tube: a small copy for a grid, a large one for a preview. */
export const templateImageUrl = (template: Pick<StudioTemplate, 'image'>, width: 384 | 640 | 1080 = 384) =>
  `${STUDIO_TEMPLATES_ORIGIN}/_next/image?url=${encodeURIComponent(template.image)}&w=${width}&q=75`;

/** Words written on the example image: "3:00 AM", Text "why", or none at all. */
const ON_IMAGE = /"[^"a-z]{0,60}"|\b[Tt]ext\b[^"]*"|^No text\b/;

/**
 * The template's look, for another video. The example's own story ("My best brainrot got
 * stolen.") and the words on its image are left out, and the rest is said to be an example:
 * what the thumbnail shows comes from the creator's title.
 */
export function templateDirection({ layout, direction }: Pick<StudioTemplate, 'layout' | 'direction'>): string {
  const sentences = (direction.match(/(?:"[^"]*"|[^.?!"]|[.?!](?!\s|$))+(?:[.?!]|$)/g) ?? [direction]).map((sentence) => sentence.trim()).filter(Boolean);
  const drawn = sentences.filter((sentence) => !ON_IMAGE.test(sentence));
  const [first, ...rest] = drawn;
  const isStory = rest.length > 0 && first.length < 70 && !/\b(style|look|light|format|view|shot|frame|close-up)\b/i.test(first);
  const scene = (isStory ? rest : drawn).join(' ');
  return text.fromTemplate(layout, scene);
}

/** Every word of the search is found in the template's caption, image text, page or direction. */
export function matchesSearch(template: StudioTemplate, pageName: string, search: string): boolean {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const haystack = [template.caption, template.alt, template.headline, template.layout, pageName, template.direction].join(' ').toLowerCase();
  return words.every((word) => haystack.includes(word));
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
