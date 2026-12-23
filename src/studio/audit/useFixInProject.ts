import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { thumbnailStudioApi } from '../../api/thumbnailStudio';
import { useStudioAccount } from '../../hooks/useStudioAccount';
import { invalidateStudioProjectLists } from '../../hooks/useStudioProject';
import { emptyStudioBrief } from '../../types/thumbnailStudio';
import { auditImage, auditPreview } from '../../utils/studioAudit';
import { studioCreateUrlForAudit } from '../../utils/studioDraft';
import { withStudioLanguage } from '../../utils/studioLanguage';
import { LONGEST_CHANGE } from '../compose/editInstructions';
import { brief as briefText } from '../copy/brief';

/** What the audit was about, carried into the project with the chosen fixes. */
export interface AuditSubject {
  title?: string;
  category?: string;
  image?: string | null;
  videoId?: string;
}

/** Longest list of fixes one change takes. */
export const DIRECTION_LIMIT = LONGEST_CHANGE;

/**
 * Opens the audited image in a new project, with the chosen fixes ready to apply. Without an
 * account, a readable image or a fix, opens the create screen with what is known instead.
 * Nothing is made or charged here.
 */
export function useFixInProject({ title = '', category = '', image, videoId }: AuditSubject) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const account = useStudioAccount();
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const name = title.trim().slice(0, 500);
  const niche = category.trim().slice(0, 100);

  const projectFrom = async (source: string) => {
    const { file, portrait } = await auditImage(source);
    const [asset, styles] = await Promise.all([
      thumbnailStudioApi.upload(file, 'source_image'),
      thumbnailStudioApi.profiles().then(({ items }) => items, () => []),
    ]);
    const style = styles.find((profile) => profile.isDefault && !profile.readOnly);
    const brief = emptyStudioBrief();
    // An edit needs a title, and a past audit does not always know it.
    brief.videoTitle = name || briefText.untitled;
    brief.outputFormat = portrait ? 'portrait' : 'landscape';
    if (style) brief.profile = { id: style.id, version: style.version };
    if (niche) brief.overrides.rules = { additional: [`Channel topic: ${niche}`] };
    const project = await thumbnailStudioApi.createProject({ name: brief.videoTitle.slice(0, 200), briefInput: withStudioLanguage(brief), importedAssetId: asset.id, sourceContext: { imageAssetId: asset.id } });
    invalidateStudioProjectLists(client, account);
    return project;
  };

  const open = async (fixes: string, { withoutImage = false } = {}) => {
    setSaving(true);
    setFailed(false);
    if (account !== 'anonymous' && image && fixes && !withoutImage) {
      const project = await projectFrom(image).catch(() => null);
      if (!mounted.current) return;
      if (project) { navigate(`/ai-thumbnails/projects/${project.id}?tab=edit`, { state: { studioFixes: fixes } }); return; }
    }
    const kept = !withoutImage && image ? await auditPreview(image) : undefined;
    if (!mounted.current) return;
    const url = studioCreateUrlForAudit(account, name, fixes, { niche, image: kept, videoId, missingImage: Boolean(image && !kept) });
    setSaving(false);
    if (url) navigate(url);
    else setFailed(true);
  };
  return { open, saving, failed };
}
