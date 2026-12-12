import { emptyStudioBrief } from "../../types/thumbnailStudio";
import { studioAutoLanguage, withStudioLanguage } from "../studioLanguage";
import { loadStudioDraft, saveStudioDraft } from "../studioDraft";
import { studioBriefFromDraft } from "../studioEntry";

it.each([
  ["Comment réussir son pain au levain ?", "fr"],
  ["LE PAIN AU LEVAIN", "fr"],
  ["J’ai testé la voiture du futur", "fr"],
  ["How to make a levain starter", "en"],
  ["Come with me to Paris", "en"],
  ["I do this every day", "en"],
  ["Cómo hacer pan en casa", "es"],
  ["Wie ich mein erstes Brot backe", "de"],
  ["Come fare il pane", "it"],
  ["Como fazer pão em casa", "pt"],
  ["Hoe maak je een brood?", "nl"],
  ["Jak zrobić chleb?", "pl"],
  ["世界のパン", "ja"],
  ["맛있는 빵", "ko"],
  ["如何制作面包", "zh"],
  ["طريقة عمل الخبز", "ar"],
  ["रोटी कैसे बनाएं", "hi"],
])("detects %s", (videoTitle, language) => {
  expect(studioAutoLanguage({ ...emptyStudioBrief(), videoTitle })).toBe(language);
});

it("uses the brief for ambiguous titles and the UI for uncertain content", () => {
  const brief = { ...emptyStudioBrief(), videoTitle: "PS5 Pro", creatorHook: "Pourquoi cette console est trop chère" };
  expect(studioAutoLanguage(brief)).toBe("fr");
  expect(studioAutoLanguage({ ...brief, videoTitle: "Why I tried this console" })).toBe("en");
  const lang = document.documentElement.lang;
  try {
    document.documentElement.lang = "es-MX";
    expect(studioAutoLanguage({ ...brief, creatorHook: "Paris 2027" })).toBe("es");
  } finally { document.documentElement.lang = lang; }
});

it("updates the automatic choice after edits while leaving selected profiles and manual choices intact", () => {
  const brief = { ...emptyStudioBrief(), videoTitle: "Pain au levain", detectedLanguage: "en" };
  expect(withStudioLanguage(brief).detectedLanguage).toBe("fr");
  const profiled = { ...brief, profile: { id: "channel", version: 3 } };
  expect(withStudioLanguage(profiled)).toMatchObject({ detectedLanguage: "fr", profile: profiled.profile, overrides: {} });
  expect(withStudioLanguage({ ...profiled, overrides: { language: "de" } }).overrides.language).toBe("de");
  expect(brief.detectedLanguage).toBe("en");
});

it("keeps an explicit visitor choice after reload and sign-in", () => {
  const id = "visitor-language-test";
  saveStudioDraft(id, { videoTitle: "Pain au levain", language: "it", description: "", direction: "", creatorHook: "", headline: "",
    count: 2, layout: "auto", quality: "high", format: "landscape", niche: null, localFiles: [], includeFace: false, savedStyleHasLogo: false });
  expect(withStudioLanguage(studioBriefFromDraft(loadStudioDraft(id)!.draft)).overrides.language).toBe("it");
});
