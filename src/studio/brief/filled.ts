import { brief as text } from '../copy/brief';
import type { Brief, RuleKey } from './useBrief';
import type { References } from './useReferences';

/** What is filled in behind each group of settings, by name. An empty list: nothing of it is asked of the image. */
export function filledIn(brief: Brief, references?: References) {
  const { value } = brief;
  const rules = value.overrides.rules || {};
  const list = (...items: Array<string | false | null | undefined>) => items.filter(Boolean).join(', ');
  return {
    image: list(
      value.visualDirection.trim() && text.scene,
      brief.text.mode === 'exact' && brief.text.value.trim(),
      brief.text.mode === 'none' && text.textModes.none,
      value.layout !== 'auto' && text.compositions[value.layout],
    ),
    story: list(value.creatorHook.trim() && text.hook, value.summary.trim() && text.description, brief.language.value && brief.language.name),
    style: list(
      brief.styleName,
      references?.references.some((item) => item.kind === 'style') && text.styleImage,
      brief.ownStyle && text.ownStyle,
      ...(['faces', 'logos', 'prices'] as RuleKey[]).map((key) => rules[key] === 'forbid' && text.avoided(text.rules[key])),
      Boolean(rules.additional?.length) && text.otherRules,
    ),
  };
}
