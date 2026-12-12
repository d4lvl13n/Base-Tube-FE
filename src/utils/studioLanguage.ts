import type { StudioBriefInputV1 } from "../types/thumbnailStudio";
import { studioLanguages } from "./studioLabels";

type Language = (typeof studioLanguages)[number][0];
type Narrative = Pick<StudioBriefInputV1, "videoTitle" | "creatorHook" | "summary">;

// Short titles often contain borrowed words and names. Count distinct clues,
// requiring multiple weak words or one distinctive word, and abstain on ties.
const words = [
  ["en", "i a an do me can the and for too with this that you your from what when where which my in on to is of it was are we", "how why without before after make making mistakes tried best easy never explained recipe bread beginners"],
  ["fr", "le la les un une des du de au aux en mon ma mes je il est et dans ce cette ses sur son sa tous ne pas", "comment pourquoi faire avec sans pour chez vous votre avant après quand erreurs débutant réussir maison recette astuces conseils vraiment meilleur levain"],
  ["es", "el la los las un una de del en como mi mis su es y por para con sin que se lo más", "cómo qué hacer porque español desde errores mejor fácil después antes principiantes"],
  ["de", "der die das ein eine mit in zu im und von für ich mein meine ist nicht", "wie warum ohne machen fehler besten einfach nach wirklich"],
  ["it", "il la gli lo le una un per di del e che con da nel mio mia non come", "fare perché senza degli della errori prima dopo migliore"],
  ["pt", "o os as um uma de do da dos das no na em e que com por para meu minha como mais", "fazer você não erros melhor fácil depois dicas português"],
  ["nl", "de het een mijn van en met in op voor ik je dat niet", "hoe waarom maken zonder fouten beste deze dit"],
  ["pl", "w z na do i o co dla od nie to jest jak", "zrobić dlaczego bez błędy przez najlepsze poradnik się"],
] as const;
const clues = words.map(([language, weak, strong]) => ({
  language, weak: weak.split(" "), strong: strong.split(" "),
}));
const scripts: [Language, RegExp][] = [
  ["ja", /[ぁ-ヿ]/], ["ko", /[가-힣]/], ["zh", /[一-鿿]/], ["ar", /[ء-ي]/], ["hi", /[ऄ-ह]/],
];

function detect(text: string): Language | undefined {
  const clean = text.normalize("NFC").toLowerCase().replace(/https?:\/\/\S+/g, " ");
  const script = scripts.find(([, pattern]) => pattern.test(clean));
  if (script) return script[0];
  const tokens = new Set(clean.match(/[a-zà-öø-ÿā-ž]+/g));
  const score = (list: string[]) => list.filter(word => tokens.has(word)).length;
  const ranked = clues.map(({ language, weak, strong }) => ({
    language, points: score(weak) + 2 * score(strong),
  })).sort((a, b) => b.points - a.points);
  return ranked[0].points >= 2 && ranked[0].points > ranked[1].points ? ranked[0].language : undefined;
}

// A clear title wins over a description in another language. Template directions
// are written in English and must never influence the language of the video.
export function studioAutoLanguage({ videoTitle, creatorHook, summary }: Narrative): Language {
  const ui = typeof document === "undefined" ? "" : document.documentElement.lang.split("-")[0].toLowerCase();
  return detect(videoTitle) ?? detect([videoTitle, creatorHook, summary].join(" "))
    ?? studioLanguages.find(([code]) => code === ui)?.[0] ?? "en";
}

/** Materialize only at the API boundary. While typing, blank means follow the profile or title. */
export function withStudioLanguage(brief: StudioBriefInputV1): StudioBriefInputV1 {
  const next = { ...brief };
  if (brief.overrides.language) delete next.detectedLanguage;
  else next.detectedLanguage = studioAutoLanguage(brief);
  return next;
}
