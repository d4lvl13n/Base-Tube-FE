import { errors } from "../studio/copy/errors";
import { toast } from "../studio/ui/toast";
import { useCallback, useEffect, useRef, useState } from "react";
import { withStudioLanguage } from "../utils/studioLanguage";
import { useStudioAccount } from "./useStudioAccount";
import { QueryClient, useQuery, useQueryClient } from "@tanstack/react-query";
import { studioError, thumbnailStudioApi } from "../api/thumbnailStudio";
import type { StudioErrorInfo } from "../api/studioErrors";
import type {
  StudioBriefInputV1,
  StudioProject,
  StudioProjectPatch,
} from "../types/thumbnailStudio";
export const studioProjectKey = (id: string, account: string) =>
  ["thumbnail-studio", account, "project", id] as const;
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value));
/** The server's details, with what was typed here since `base` on top. */
function withTyped(server: StudioBriefInputV1, base: StudioBriefInputV1, typed: StudioBriefInputV1): StudioBriefInputV1 {
  const next = clone(server) as unknown as Record<string, unknown>;
  const [before, now] = [base, typed] as unknown as Record<string, unknown>[];
  Object.keys({ ...before, ...now }).forEach((key) => {
    if (JSON.stringify(now[key]) !== JSON.stringify(before[key])) next[key] = now[key];
  });
  return next as unknown as StudioBriefInputV1;
}
/** The names the server gives a project that has no title yet. */
const UNNAMED = ["", "Untitled video", "Nouvelle vidéo"];
/** Cut like the server does: 200 characters, never half an emoji. */
const titleName = (title: string) => title.trim().slice(0, 200).replace(/[\uD800-\uDBFF]$/, "");
/**
 * A project nobody named follows its title. The first save happens while the title is being typed,
 * and the server keeps that beginning ("How e") as the name for good.
 */
function followedName({ name, currentRevision }: StudioProject, next: StudioBriefInputV1): string | undefined {
  const title = titleName(next.videoTitle);
  const followed = UNNAMED.includes(name.trim()) || name === titleName(currentRevision.briefInput.videoTitle);
  return followed && title && title !== name ? title : undefined;
}
/** Project lists show name, archive state, update time and the chosen image. */
export function invalidateStudioProjectLists(client: QueryClient, account: string) {
  void client.invalidateQueries({ queryKey: ["thumbnail-studio", account, "projects"] });
  void client.invalidateQueries({ queryKey: ["thumbnail-studio", account, "batch-projects"] });
}
export function useStudioProject(id: string) {
  const client = useQueryClient();
  const account = useStudioAccount();
  const query = useQuery({
    queryKey: studioProjectKey(id, account),
    queryFn: async ({ signal }) => {
      const next = await thumbnailStudioApi.project(id);
      if (signal.aborted) throw new Error("Superseded project read");
      const latest = client.getQueryData<StudioProject>(
        studioProjectKey(id, account),
      );
      return latest && latest.lockVersion > next.lockVersion ? latest : next;
    },
    enabled: Boolean(id) && account !== "anonymous",
    retry: false,
  });
  const [draft, setDraftState] = useState<StudioBriefInputV1 | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<StudioErrorInfo | null>(null);
  const draftRef = useRef(draft);
  const persisted = useRef<StudioProject | null>(null);
  const pending = useRef<Promise<StudioProject> | null>(null);
  const loadedId = useRef("");
  useEffect(() => {
    if (
      !query.data ||
      (persisted.current &&
        query.data.lockVersion < persisted.current.lockVersion)
    )
      return;
    if (loadedId.current !== id) {
      loadedId.current = id;
      persisted.current = query.data;
      draftRef.current = clone(query.data.currentRevision.briefInput);
      setDraftState(draftRef.current);
      setError(null);
    } else if (
      !saving &&
      JSON.stringify(draftRef.current) ===
        JSON.stringify(persisted.current?.currentRevision.briefInput)
    ) {
      persisted.current = query.data;
      draftRef.current = clone(query.data.currentRevision.briefInput);
      setDraftState(draftRef.current);
    }
  }, [query.data, id, saving]);
  const setDraft = useCallback((next: StudioBriefInputV1) => {
    draftRef.current = next;
    setDraftState(next);
  }, []);
  const save = useCallback(
    async (extra: StudioProjectPatch = {}): Promise<StudioProject> => {
      if (pending.current) {
        await pending.current;
        return save(extra);
      }
      if (!persisted.current || !draftRef.current)
        throw new Error("Project not loaded");
      if (error?.code === "PROJECT_CHANGED")
        throw new Error(errors.projectConflict);
      const run = async () => {
        setSaving(true);
        setError(null);
        try {
          let remaining = extra;
          do {
            const current = persisted.current!;
            const sent = clone(draftRef.current!);
            const briefInput = withStudioLanguage(sent);
            // Older projects may have defaulted to English before language detection.
            if (
              (briefInput.profile || !briefInput.detectedLanguage || briefInput.detectedLanguage === current.currentRevision.brief.language) &&
              JSON.stringify(sent) ===
                JSON.stringify(current.currentRevision.briefInput) &&
              !Object.keys(remaining).length
            )
              return current;
            await client.cancelQueries({
              queryKey: studioProjectKey(id, account),
              exact: true,
            });
            const name = followedName(current, briefInput);
            const updated = await thumbnailStudioApi.patchProject(
              id,
              current.lockVersion,
              { ...(name && { name }), ...remaining, briefInput },
            );
            const merged: StudioProject = { ...current, ...updated };
            persisted.current = merged;
            client.setQueryData(studioProjectKey(id, account), merged);
            invalidateStudioProjectLists(client, account);
            // Profile/source application changes the canonical input on the server.
            if (JSON.stringify(draftRef.current) === JSON.stringify(sent)) {
              draftRef.current = clone(updated.currentRevision.briefInput);
              setDraftState(draftRef.current);
            }
            remaining = {};
          } while (
            JSON.stringify(draftRef.current) !==
            JSON.stringify(persisted.current!.currentRevision.briefInput)
          );
          return persisted.current!;
        } catch (failure) {
          setError(studioError(failure));
          throw failure;
        } finally {
          setSaving(false);
        }
      };
      pending.current = run().finally(() => {
        pending.current = null;
      });
      return pending.current;
    },
    [client, id, account, error?.code],
  );
  const dirty = Boolean(
    draft &&
      JSON.stringify(draft) !==
        JSON.stringify(persisted.current?.currentRevision.briefInput),
  );
  useEffect(() => {
    if (!dirty || saving || error) return;
    const timer = setTimeout(() => {
      void save().catch(() => undefined);
    }, 800);
    return () => clearTimeout(timer);
  }, [draft, dirty, saving, error, save]);
  // Leaving the page before that wait is over must not lose the last words: they are sent at once.
  const leave = useRef<() => void>(() => undefined);
  leave.current = () => {
    const kept = persisted.current;
    if (!kept || !draftRef.current || error || JSON.stringify(draftRef.current) === JSON.stringify(kept.currentRevision.briefInput)) return;
    void save().catch(() => toast.error(errors.leftUnsaved(kept.name)));
  };
  useEffect(() => () => leave.current(), []);
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (dirty || saving) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, saving]);
  /** Reads the project again. What was typed and not saved is dropped, unless `keepTyped`. */
  const reload = async ({ keepTyped = false }: { keepTyped?: boolean } = {}) => {
    await pending.current?.catch(() => undefined);
    const next = await thumbnailStudioApi.project(id);
    const base = persisted.current?.currentRevision.briefInput;
    const server = next.currentRevision.briefInput;
    persisted.current = next;
    setDraft(keepTyped && base && draftRef.current ? withTyped(server, base, draftRef.current) : clone(server));
    setError(null);
    client.setQueryData(studioProjectKey(id, account), next);
    invalidateStudioProjectLists(client, account);
  };
  const refresh = useCallback(async () => {
    invalidateStudioProjectLists(client, account);
    await client.invalidateQueries({ queryKey: studioProjectKey(id, account) });
  }, [client, id, account]);
  const copy = async () => {
    const current = persisted.current;
    if (!current || !draftRef.current) throw new Error("Project not loaded");
    const input = clone(draftRef.current);
    // A copy must not silently upgrade the profile snapshot while preserving this local draft.
    input.overrides = {
      ...current.currentRevision.brief,
      ...input.overrides,
    } as StudioBriefInputV1["overrides"];
    input.overrides = {
      language: input.overrides.language,
      text: input.overrides.text,
      rules: {
        ...current.currentRevision.brief.rules,
        ...input.overrides.rules,
      },
      faceAssetId: input.overrides.faceAssetId,
      logoAssetId: input.overrides.logoAssetId,
      styleAssetId: input.overrides.styleAssetId,
    };
    input.styleOverrides = {
      ...current.currentRevision.resolvedStyle,
      ...input.styleOverrides,
    };
    input.profile = null;
    const created = await thumbnailStudioApi.createProject({
      name: `${current.name.slice(0, 190)} (copy)`,
      briefInput: withStudioLanguage(input),
    });
    invalidateStudioProjectLists(client, account);
    return created;
  };
  return {
    ...query,
    draft,
    setDraft,
    save,
    saving,
    dirty,
    saveError: error,
    reload,
    refresh,
    copy,
  };
}
