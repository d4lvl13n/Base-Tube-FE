import React from 'react';
import { Navigate, useLocation, useParams } from 'react-router-dom';
import useCTREngine from '../../../hooks/useCTREngine';
import { useStudioAccount } from '../../../hooks/useStudioAccount';
import { SignInGate } from '../../../studio/SignInGate';
import { settings as text } from '../../../studio/copy/settings';
import { AccountSection } from '../../../studio/settings/AccountSection';
import { CreditsSection } from '../../../studio/settings/CreditsSection';
import { FaceSection } from '../../../studio/settings/FaceSection';
import { SettingsList, SettingsTabs } from '../../../studio/settings/SettingsNav';
import { StylesSection } from '../../../studio/settings/StylesSection';
import { resolveSection, SETTINGS_PATH, settingsPath } from '../../../studio/settings/sections';
import { Page, PageHeader } from '../../../studio/ui';
import { useViewport } from '../../../studio/useViewport';

/** /ai-thumbnails/settings/:section: the sections beside the page, one at a time. */
const SettingsPage: React.FC = () => {
  const { section: param } = useParams<{ section?: string }>();
  const { search } = useLocation();
  const engine = useCTREngine();
  const account = useStudioAccount();
  const wide = useViewport() === 'wide';

  const resolved = resolveSection(param);
  if (!resolved) return <Navigate to={SETTINGS_PATH} replace />;
  if (resolved.moved) return <Navigate to={settingsPath(resolved.section, search)} replace />;
  const { section } = resolved;
  const nav = { current: section, bare: param === undefined };

  return (
    <SignInGate access={engine} title={text.signIn}>
      <Page width="medium">
        <PageHeader title={text.title} tabs={!wide && <SettingsTabs {...nav} />} />
        <div className={wide ? 'grid grid-cols-[10rem_minmax(0,1fr)] gap-10' : undefined}>
          {wide && <SettingsList {...nav} />}
          <section aria-labelledby="settings-section" className="min-w-0">
            <h2 id="settings-section" className="sr-only">{text.sections[section]}</h2>
            {section === 'style' && <StylesSection key={account} />}
            {section === 'face' && (
              <FaceSection
                photo={engine.faceReference}
                loading={engine.isLoadingFaceReference}
                uploading={engine.isUploadingFaceReference}
                error={engine.error}
                onUpload={engine.uploadFaceReference}
                onRemove={engine.deleteFaceReference}
                onClearError={engine.clearError}
              />
            )}
            {section === 'credits' && <CreditsSection usageAccess={engine.usageAccess} />}
            {section === 'account' && <AccountSection />}
          </section>
        </div>
      </Page>
    </SignInGate>
  );
};

export default SettingsPage;
