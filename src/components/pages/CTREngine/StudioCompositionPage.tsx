import React, { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronLeft, ImagePlus, Layers, Smartphone, Video } from "lucide-react";
import { downloadStudioBlob, studioError, thumbnailStudioApi as api } from "../../../api/thumbnailStudio";
import { invalidateStudioProjectLists, studioProjectKey } from "../../../hooks/useStudioProject";
import { useStudioAccount } from "../../../hooks/useStudioAccount";
import useCTREngine from "../../../hooks/useCTREngine";
import {
  activeDesign,
  counts,
  Design,
  emptyDesign,
  Gallery,
  Layout,
  Library,
  photo,
  RenderRequest,
  Slot,
  slots,
  Template,
  variantsFor,
} from "../../../types/studioComposition";
import AIThumbnailsLayout from "./AIThumbnailsLayout";
import AIThumbnailsSignInOptions from "./components/AIThumbnailsSignInOptions";
import { StudioAuthGate } from "./components/studio/StudioAuthGate";
import { studioButton, studioSecondary } from "./components/studio/StudioControls";
import "./styles/composition.css";

const layouts: Record<Layout, string> = {
  single: "Single",
  diagonal: "Diagonal",
  split: "Split",
  inset: "Inset",
  triptych: "Three",
  grid: "Grid",
};
const fontNames: Record<string, string> = {
  condensed: "Condensed",
  sans: "Sans",
  serif: "Serif",
  mono: "Mono",
  impact: "Impact",
};
const imageTypes = "image/jpeg,image/png,image/webp";

export default function StudioCompositionPage() {
  const account = useStudioAccount();
  const access = useCTREngine();
  const [params] = useSearchParams();
  const version = params.get("version") || undefined;
  return (
    <AIThumbnailsLayout usageAccess={access.usageAccess} isLoadingQuota={access.isLoadingQuota}>
      <StudioAuthGate
        access={access}
        signedOut={
          <section className="space-y-4 text-white">
            <h1 className="text-3xl font-semibold">Compose with your images</h1>
            <p>Sign in to use private images, video frames and layouts.</p>
            <AIThumbnailsSignInOptions />
          </section>
        }
      >
        <CompositionEditor key={account + "-" + version} account={account} initialVersion={version} />
      </StudioAuthGate>
    </AIThumbnailsLayout>
  );
}
function Slider({
  name,
  value,
  min,
  max,
  step = 1,
  change,
}: {
  name: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  change: (n: number) => void;
}) {
  return (
    <label className="bt-slide">
      {name}
      <input
        aria-label={name}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => change(Number(event.target.value))}
      />
      <output>{value}</output>
    </label>
  );
}
function errorText(error: unknown) {
  const { code, message } = studioError(error);
  if (code === "FONT_UNAVAILABLE") return "This font is not available here. Choose another typeface to continue.";
  if (code === "FRAME_UNAVAILABLE") return "Check the timestamp or upload a still from the video.";
  if (code === "TEMPLATE_EXISTS") return "This version already has a saved template.";
  return message || "Could not complete this action. Try again.";
}

export function CompositionEditor({ account, initialVersion }: { account: string; initialVersion?: string }) {
  const client = useQueryClient();
  const [draft, setDraft] = useState<Design>(emptyDesign);
  const [version, setVersion] = useState(initialVersion);
  const [template, setTemplate] = useState("");
  const [templates, setTemplates] = useState<Template[]>([]);
  const [fonts, setFonts] = useState<string[]>(["condensed", "sans", "serif", "mono"]);
  const [images, setImages] = useState<Library["assets"]>([]);
  const [videos, setVideos] = useState<Library["videos"]>([]);
  const [more, setMore] = useState<Record<string, number | null>>({});
  const [source, setSource] = useState<"uploads" | "assets" | "videos">("uploads");
  const [videoId, setVideoId] = useState("");
  const [times, setTimes] = useState("");
  const [slot, pick] = useState<Slot | "logo">("a");
  const [projectName, nameProject] = useState("");
  const [templateName, nameTemplate] = useState("");
  const [gallery, setGallery] = useState<Gallery>();
  const [thumbs, setThumbs] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState("");
  const [busy, setBusy] = useState("Loading Studio…");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [preview, setPreview] = useState<{ key: string; url: string }>();
  const [previewError, failPreview] = useState("");
  const [phone, setPhone] = useState(false);
  const inFlight = useRef(false);
  const pending = useRef({ data: "", key: "" });
  const mounted = useRef(false);
  const design = activeDesign(draft);
  const visible = slots.slice(0, counts[design.layout]);
  const complete = visible.every((k) => !!design[k]?.assetId);
  const signature = JSON.stringify(design);
  const variants = variantsFor(design);
  const dirty = signature !== saved;
  const layer = slot === "logo" ? undefined : design[slot];
  const base = version && !dirty;
  const currentTemplate = templates.find((t) => t.templateId === version);
  const sourceKey = slot === "logo" ? draft.logo?.assetId : layer?.assetId;
  const keyFor = (body: unknown) => {
    const data = JSON.stringify(body);
    if (pending.current.data !== data) pending.current = { data, key: crypto.randomUUID() };
    return pending.current.key;
  };

  useEffect(() => {
    let current = true;
    mounted.current = true;
    api
      .designLibrary({ include: "templates", versionId: initialVersion })
      .then((value) => {
        if (!current) return;
        setFonts(value.fonts);
        setTemplates(value.templates);
        setMore({ templates: value.nextPage });
        if (value.design) {
          setDraft(value.design);
          setSaved(JSON.stringify(value.design));
        }
      })
      .catch((err) => {
        if (current) {
          setError(errorText(err));
          setVersion(undefined);
        }
      })
      .finally(() => {
        if (current) setBusy("");
      });
    return () => {
      current = false;
      mounted.current = false;
    };
  }, [initialVersion]);

  useEffect(() => {
    failPreview("");
    setPreview(undefined);
    if (!complete) return;
    const controller = new AbortController();
    let url: string | undefined;
    const timer = setTimeout(() => {
      api
        .previewDesign(JSON.parse(signature), controller.signal)
        .then((blob) => {
          if (controller.signal.aborted) return;
          url = URL.createObjectURL(blob);
          setPreview({ url, key: signature });
        })
        .catch((failure) => {
          if (!controller.signal.aborted) failPreview(errorText(failure));
        });
    }, 650);
    return () => {
      clearTimeout(timer);
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [complete, signature, revision]);

  async function run(label: string, action: () => Promise<void>) {
    if (inFlight.current || busy) return;
    inFlight.current = true;
    setBusy(label);
    setError("");
    setNotice("");
    try {
      await action();
    } catch (failure) {
      if (mounted.current) setError(errorText(failure));
    } finally {
      inFlight.current = false;
      if (mounted.current) setBusy("");
    }
  }
  const load = (include: "assets" | "videos" | "templates", page = 1) =>
    run("Loading library…", async () => {
      const result = await api.designLibrary({ include, page });
      if (include === "templates") setTemplates((list) => [...list, ...result.templates]);
      if (include === "assets") {
        setImages((list) => [...(page === 1 ? [] : list), ...result.assets]);
        setThumbs((prev) => ({
          ...prev,
          ...Object.fromEntries(result.assets.map((item) => [item.assetId, item.url])),
        }));
      }
      if (include === "videos") setVideos((list) => [...(page === 1 ? [] : list), ...result.videos]);
      setMore((state) => ({ ...state, [include]: result.nextPage }));
    });
  function change(patch: Partial<Design>) {
    setDraft((old) => ({ ...old, ...patch }));
    setNotice("");
  }
  const text = (patch: Partial<Design["title"]>) => change({ title: { ...draft.title, ...patch } });
  function place(ids: string[]) {
    if (slot === "logo") {
      change({ logo: { width: 145, position: "top-left", ...draft.logo, assetId: ids[0] } });
      return;
    }
    const start = slots.indexOf(slot);
    const updates: Partial<Design> = {};
    ids.forEach((assetId, i) => {
      const key = slots[start + i];
      updates[key] = { ...photo(assetId), ...draft[key], assetId };
    });
    change(updates);
    if (visible[start + ids.length]) pick(visible[start + ids.length]);
  }
  const room = slot === "logo" ? 1 : visible.length - slots.indexOf(slot);
  function upload(files: File[]) {
    if (!files.length) return;
    if (files.length > room) {
      setError("Choose up to " + room + " images for the remaining slots.");
      return;
    }
    void run("Uploading private images…", async () => {
      const ids: string[] = [];
      for (const file of files) {
        const item = await api.upload(file, slot === "logo" ? "logo" : "source_image");
        ids.push(item.id);
        setThumbs((prev) => ({ ...prev, [item.id]: item.url }));
      }
      place(ids);
    });
  }
  function extract() {
    const seconds = times.split(",").map((s) => s.trim());
    if (!videoId || seconds.length > room || seconds.some((s) => !/^\d+(\.\d{1,3})?$/.test(s))) {
      setError("Choose a video and enter up to " + room + " timestamps in seconds, separated by commas.");
      return;
    }
    void run("Extracting frames…", async () => {
      const body = { videoId: Number(videoId), seconds: seconds.map(Number) };
      const value = await api.frames({ ...body, requestKey: keyFor(body) });
      place(value.assetIds);
      pending.current.data = "";
      setTimes("");
    });
  }
  function open(design: Design, versionId?: string) {
    setDraft(design);
    pick("a");
    setVersion(versionId);
    setSaved(versionId ? JSON.stringify(design) : "");
    nameTemplate("");
    setError("");
    setNotice("");
  }
  function render(multiple: boolean) {
    if (!complete) return;
    const payload = {
      changes: design,
      ...(version
        ? { versionId: version }
        : { title: projectName.trim(), ...(template ? { templateId: template } : {}) }),
      ...(multiple ? { variants } : {}),
    };
    const request: RenderRequest = { ...payload, requestKey: keyFor(payload) };
    void run("Saving to Studio…", async () => {
      const result = await api.compose(request);
      pending.current.data = "";
      if (!mounted.current) return;
      invalidateStudioProjectLists(client, account);
      void client.invalidateQueries({ queryKey: studioProjectKey(result.projectId, account) });
      setGallery(result);
      open(result.outputs[0].design, result.outputs[0].versionId);
      setNotice("Saved to your project. Choose a version to keep or refine.");
      await Promise.all(
        result.outputs.map(async (output) => {
          try {
            const image = await api.asset(output.assetId);
            setThumbs((prev) => ({ ...prev, [output.assetId]: image.url }));
          } catch {
            /* The full project is still available if a signed preview expires. */
          }
        }),
      );
    });
  }
  function store() {
    if (!version || !templateName.trim() || dirty) return;
    void run("Saving layout…", async () => {
      const savedTemplate = await api.saveTemplate(version, templateName.trim());
      setTemplates((list) => [savedTemplate, ...list.filter((t) => t.templateId !== version)]);
      nameTemplate("");
      setNotice("Template saved. Select it to start a new project.");
    });
  }

  return (
    <section className="bt-composer">
      <header>
        <Link to="/ai-thumbnails/projects" className="bt-back">
          <ChevronLeft size={15} /> Projects
        </Link>
        <div className="bt-row">
          <h1>Compose with images</h1>
          <span className="bt-tag">0 credits</span>
        </div>
        <p>Use your screenshots, video frames and logo. The original files stay intact.</p>
      </header>
      <div className="bt-desk">
        <div className="bt-output" id="composition-preview">
          <div className="bt-row">
            <h2>
              Preview <small>1280 × 720</small>
            </h2>
            <button type="button" aria-pressed={phone} className={studioSecondary} onClick={() => setPhone(!phone)}>
              <Smartphone size={15} /> Mobile
            </button>
          </div>
          <div className="bt-stage">
            {complete && preview?.key === signature && !previewError ? (
              <div className={phone ? "bt-mobile" : "bt-full"}>
                <img src={preview.url} alt="Current composition" />
                {phone && <span aria-label="Example duration">12:34</span>}
              </div>
            ) : complete ? (
              <div role="status">
                {previewError ? (
                  <>
                    <p>{previewError}</p>
                    <button className={studioSecondary} onClick={() => setRevision((n) => n + 1)}>
                      Retry preview
                    </button>
                  </>
                ) : (
                  "Rendering preview…"
                )}
              </div>
            ) : (
              <div className="bt-placeholder">
                <Layers size={30} />
                <strong>
                  {visible.filter((k) => design[k]?.assetId).length} of {visible.length} images
                </strong>
                <span>Add an image to each slot to preview.</span>
              </div>
            )}
          </div>
          {gallery && (
            <div className="bt-results">
              {gallery.outputs.map((item, i) => (
                <button
                  key={item.versionId}
                  disabled={!!busy}
                  aria-pressed={version === item.versionId}
                  onClick={() => open(item.design, item.versionId)}
                >
                  {thumbs[item.assetId] && <img src={thumbs[item.assetId]} alt="" />}Version {"ABC"[i]}
                </button>
              ))}
            </div>
          )}
          <div className="bt-actions">
            <button
              className={studioButton}
              disabled={!!busy || !complete || !dirty || !!previewError}
              onClick={() => render(false)}
            >
              {version ? "Save new version" : "Save composition"}
            </button>
            {variants && (
              <button
                className={studioSecondary}
                disabled={!!busy || !complete || !!previewError}
                onClick={() => render(true)}
              >
                Compare 3 variants
              </button>
            )}
            {gallery && (
              <Link className={studioSecondary} to={"/ai-thumbnails/projects/" + gallery.projectId}>
                Open project
              </Link>
            )}
          </div>
          {base && version && (
            <div className="bt-saved">
              <button
                className={studioSecondary}
                disabled={!!busy}
                onClick={() =>
                  void run("Exporting…", async () => {
                    await downloadStudioBlob(
                      await api.exportVersion(version, "jpeg", "youtube"),
                      "studio-" + version.slice(0, 8) + ".jpg",
                    );
                  })
                }
              >
                Export JPEG
              </button>
              {currentTemplate ? (
                <span>Saved as {currentTemplate.name}</span>
              ) : (
                <div className="bt-row">
                  <input
                    maxLength={80}
                    aria-label="Template name"
                    value={templateName}
                    onChange={(e) => nameTemplate(e.target.value)}
                    placeholder="Template name"
                  />
                  <button disabled={!!busy || !templateName.trim()} className={studioSecondary} onClick={store}>
                    Save template
                  </button>
                </div>
              )}
            </div>
          )}
          <div role="status" className="bt-status">
            {busy || notice}
          </div>
          {error && <p role="alert">{error}</p>}
        </div>
        <fieldset disabled={!!busy} className="bt-inspector">
          <a className="bt-jump" href="#composition-preview">
            Back to preview ↑
          </a>
          {!version && (
            <label>
              Project name
              <input
                value={projectName}
                maxLength={200}
                onChange={(e) => nameProject(e.target.value)}
                placeholder="Optional"
              />
            </label>
          )}
          <label>
            Start with a template
            <select
              value={version ? "editing" : template}
              onChange={(e) => {
                const value = templates.find((t) => t.templateId === e.target.value);
                setTemplate(value?.templateId || "");
                setGallery(undefined);
                nameProject("");
                open(value?.design || emptyDesign());
              }}
            >
              {version && (
                <option disabled value="editing">
                  Editing saved version
                </option>
              )}
              <option value="">New layout</option>
              {templates.map((t) => (
                <option key={t.templateId} value={t.templateId}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          {more.templates && (
            <button className={studioSecondary} onClick={() => void load("templates", more.templates!)}>
              More templates
            </button>
          )}
          <h2>Layout</h2>
          <div className="bt-layouts">
            {(Object.keys(layouts) as Layout[]).map((layout) => (
              <button
                key={layout}
                aria-pressed={draft.layout === layout}
                onClick={() => {
                  change({ layout });
                  pick("a");
                }}
              >
                <i className={"bt-shape bt-" + layout} aria-hidden="true" />
                {layouts[layout]}
              </button>
            ))}
          </div>
          <h2>Layers</h2>
          <div className="bt-slots">
            {[...visible, "logo" as const].map((key) => (
              <button
                key={key}
                aria-pressed={slot === key}
                onClick={() => {
                  pick(key);
                  if (key === "logo") setSource("uploads");
                }}
              >
                {key === "logo" ? "Logo" : key.toUpperCase()}
                {draft[key]?.assetId ? " ✓" : ""}
              </button>
            ))}
          </div>
          {visible.length === 2 && complete && (
            <button type="button" className={studioSecondary} onClick={() => change({ a: design.b!, b: design.a })}>
              Swap images
            </button>
          )}
          <div className="bt-sources">
            <button aria-pressed={source === "uploads"} onClick={() => setSource("uploads")}>
              Upload
            </button>
            <button
              aria-pressed={source === "assets"}
              onClick={() => {
                setSource("assets");
                void load("assets");
              }}
            >
              Studio
            </button>
            {slot !== "logo" && (
              <button
                aria-pressed={source === "videos"}
                onClick={() => {
                  setSource("videos");
                  void load("videos");
                }}
              >
                <Video size={15} /> Video
              </button>
            )}
          </div>
          {source === "uploads" && (
            <label className="bt-drop">
              <ImagePlus size={20} />
              {sourceKey ? "Replace" : "Add"}{" "}
              {slot === "logo" ? "logo" : room > 1 ? "up to " + room + " images" : "image"}
              <input
                type="file"
                aria-label="Upload images"
                accept={imageTypes}
                multiple={room > 1}
                onChange={(e) => {
                  upload(Array.from(e.target.files || []));
                  e.target.value = "";
                }}
              />
            </label>
          )}
          {source === "assets" && images.length > 0 && (
            <div className="bt-contact" aria-label="Studio images">
              {images.map((item) => (
                <button
                  type="button"
                  key={item.assetId}
                  aria-pressed={item.assetId === sourceKey}
                  title={item.name}
                  onClick={() => place([item.assetId])}
                >
                  <img loading="lazy" src={item.url} alt={item.name + " · " + item.assetId.slice(0, 5)} />
                </button>
              ))}
            </div>
          )}
          {source === "assets" && (
            <label>
              Private image
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value) place([e.target.value]);
                }}
              >
                <option value="">{images.length ? "Choose an image" : "No images yet"}</option>
                {images.map((item) => (
                  <option value={item.assetId} key={item.assetId}>
                    {item.name} · {item.width} × {item.height} · {item.assetId.slice(0, 5)}
                  </option>
                ))}
              </select>
            </label>
          )}
          {source === "videos" && (
            <>
              <label>
                Base.Tube video
                <select value={videoId} onChange={(e) => setVideoId(e.target.value)}>
                  <option value="">{videos.length ? "Choose a video" : "No processed videos"}</option>
                  {videos.map((v) => (
                    <option key={v.videoId} value={v.videoId}>
                      {v.title}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Seconds in the video
                <input
                  value={times}
                  onChange={(e) => setTimes(e.target.value)}
                  placeholder={room > 1 ? "12.5, 28" : "12.5"}
                />
              </label>
              <button className={studioSecondary} disabled={!times || !videoId} onClick={extract}>
                Extract frames
              </button>
            </>
          )}
          {more[source] && source !== "uploads" && (
            <button className={studioSecondary} onClick={() => void load(source, more[source]!)}>
              Load more
            </button>
          )}
          {source !== "assets" && sourceKey && thumbs[sourceKey] && (
            <img className="bt-source-thumb" alt="Selected layer" src={thumbs[sourceKey]} />
          )}
          {slot === "logo" && draft.logo && (
            <>
              <label>
                Logo position
                <select
                  value={draft.logo.position}
                  onChange={(e) => change({ logo: { ...draft.logo!, position: e.target.value } })}
                >
                  {["top-left", "top-right", "bottom-left", "bottom-right"].map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              </label>
              <Slider
                name="Logo width"
                value={draft.logo.width}
                min={50}
                max={350}
                change={(width) => change({ logo: { ...draft.logo!, width } })}
              />
              <button className={studioSecondary} onClick={() => change({ logo: null })}>
                Remove logo
              </button>
            </>
          )}
          {layer?.assetId && slot !== "logo" && (
            <>
              {(
                [
                  ["zoom", "Zoom", 1, 4, 0.05],
                  ["x", "Horizontal", 0, 100, 1],
                  ["y", "Vertical", 0, 100, 1],
                  ["brightness", "Light", 0.5, 1.5, 0.05],
                  ["saturation", "Colour", 0, 2, 0.05],
                ] as const
              ).map(([field, label, min, max, step]) => (
                <Slider
                  key={field}
                  name={label}
                  value={layer[field]}
                  min={min}
                  max={max}
                  step={step}
                  change={(n) => change({ [slot]: { ...layer, [field]: n } })}
                />
              ))}
            </>
          )}
          <h2>Headline & badge</h2>
          <label>
            Headline
            <input
              maxLength={70}
              value={draft.title.text}
              onChange={(e) => text({ text: e.target.value })}
              placeholder="Optional headline"
            />
          </label>
          <label>
            Badge
            <input
              maxLength={18}
              value={draft.title.badge}
              onChange={(e) => text({ badge: e.target.value })}
              placeholder="Optional badge"
            />
          </label>
          <div className="bt-row">
            <label>
              Typeface
              <select value={draft.title.font} onChange={(e) => text({ font: e.target.value })}>
                {!fonts.includes(draft.title.font) && (
                  <option disabled value={draft.title.font}>
                    {draft.title.font} unavailable
                  </option>
                )}
                {fonts.map((f) => (
                  <option value={f} key={f}>
                    {fontNames[f] || f}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Position
              <select value={draft.title.position} onChange={(e) => text({ position: e.target.value })}>
                {["top", "middle", "bottom"].map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
          </div>
          <Slider name="Text size" min={40} max={210} value={draft.title.size} change={(size) => text({ size })} />
          <div className="bt-row">
            <label>
              Fill
              <input type="color" value={draft.title.color} onChange={(e) => text({ color: e.target.value })} />
            </label>
            <label>
              Outline
              <input type="color" value={draft.title.outline} onChange={(e) => text({ outline: e.target.value })} />
            </label>
            <label>
              Accent
              <input type="color" value={draft.accent} onChange={(e) => change({ accent: e.target.value })} />
            </label>
          </div>
          <label>
            <input type="checkbox" checked={draft.title.depth} onChange={(e) => text({ depth: e.target.checked })} />{" "}
            Raised lettering
          </label>
          {visible.length > 1 && (
            <Slider
              name="Divider"
              min={0}
              max={28}
              value={draft.divider}
              change={(divider) => change({ divider })}
            />
          )}
          {visible.length > 1 && draft.layout !== "triptych" && (
            <Slider
              name="Split"
              min={30}
              max={70}
              value={draft.division}
              change={(division) => change({ division })}
            />
          )}
        </fieldset>
      </div>
    </section>
  );
}
