import React, { useId, useState } from 'react';
import { List } from 'lucide-react';
import { StudioPaidAction } from '../../components/pages/CTREngine/components/studio/StudioPaidAction';
import type { CTRUsageAccess } from '../../types/ctr';
import { audit } from '../copy/audit';
import { common } from '../copy/common';
import { Field, IconButton, InfoTip, Input, Select, Switch, Textarea } from '../ui';
import type { AuditForm } from './useAuditForm';

const OTHER = 'other';
const REFUSED = { problem: { kind: 'credits' as const, message: '' } };

/** What this audit costs: nothing while free audits are left today, null while the price is unknown. */
export function auditPrice(access: CTRUsageAccess | null | undefined, opinions: boolean): number | null {
  if (!access) return null;
  if (access.mode === 'quota' || (access.freeAudits?.remaining ?? 0) > 0) return 0;
  return (opinions ? access.pricing?.ctr.auditWithPersonas : access.pricing?.ctr.audit) ?? null;
}

export interface AuditFieldsProps {
  form: AuditForm;
  access?: CTRUsageAccess | null;
  /** The server refused: the credits do not cover it. */
  refused: boolean;
  /** Today's audits are used up. */
  blocked: boolean;
  /** What went wrong, under the button that asked. */
  children?: React.ReactNode;
}

/** The title, two options, and the button with its price. */
export function AuditFields({ form, access, refused, blocked, children }: AuditFieldsProps) {
  const price = auditPrice(access, form.opinions);
  const [plain, asked] = [auditPrice(access, false), auditPrice(access, true)];
  const added = plain && asked ? asked - plain : 0;
  const inProject = access?.mode === 'credits' ? access.pricing?.ctr.audit : undefined;
  const available = access?.mode === 'credits' ? access.creditInfo.available : undefined;
  const submit = (event: React.SyntheticEvent) => {
    event.preventDefault();
    // Enter must not get past a button that is off.
    if (!blocked && !(price && available !== undefined && available < price)) void form.run();
  };
  return (
    <form ref={form.fields} tabIndex={-1} aria-label={audit.form.label} className="flex flex-1 flex-col gap-6" onSubmit={submit}>
      {form.needsTitle && (
        <Field label={audit.form.title} error={form.titleError}>
          <Textarea
            ref={form.titleInput}
            rows={3}
            maxLength={500}
            maxHeight={160}
            value={form.title}
            onChange={(event) => form.setTitle(event.target.value.replace(/\n/g, ' '))}
            onKeyDown={(event) => { if (event.key === 'Enter' && !event.nativeEvent.isComposing) submit(event); }}
          />
        </Field>
      )}
      <div className="mt-auto space-y-4">
        {form.needsTitle && <CategoryField value={form.category} onChange={form.setCategory} />}
        <Switch label={audit.form.opinions} info={added > 0 ? `${audit.form.opinionsInfo} ${common.adds(added)}` : audit.form.opinionsInfo} checked={form.opinions} onChange={form.setOpinions} className="min-h-9" />
        <p className="flex items-center gap-1.5 text-ui-sm text-st-fg-2">{audit.form.scope}<InfoTip label={audit.form.scopeLabel}>{audit.form.scopeInfo}{inProject ? ` ${audit.form.projectPrice(common.credits(inProject))}` : ''}</InfoTip></p>
        <StudioPaidAction
          type="submit"
          label={audit.form.submit}
          actionKey="thumbnail-audit"
          credits={price}
          sayFree={!blocked}
          availableCredits={available}
          disabled={blocked || !form.source}
          state={refused ? REFUSED : undefined}
          onRun={() => undefined}
          className="space-y-3"
          buttonClassName="h-11 w-full rounded-xl"
        />
        {children}
      </div>
    </form>
  );
}

/** Automatic unless the creator says otherwise; "Other" turns the list into a field. */
function CategoryField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [own, setOwn] = useState(() => Boolean(value) && !(audit.categories as readonly string[]).includes(value));
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4">
      <label htmlFor={id} className="shrink-0 text-ui-sm font-medium text-st-fg">{audit.form.category}</label>
      {own ? (
        <div className="flex w-44 items-center gap-1">
          {/* eslint-disable-next-line jsx-a11y/no-autofocus -- it replaces the list the creator just used */}
          <Input id={id} autoFocus maxLength={100} value={value} placeholder={audit.form.ownCategory} onChange={(event) => onChange(event.target.value)} />
          <IconButton label={audit.form.backToList} size="sm" onClick={() => { setOwn(false); onChange(''); }}><List aria-hidden="true" /></IconButton>
        </div>
      ) : (
        <div className="w-44">
          <Select
            aria-label={audit.form.category}
            value={value}
            onChange={(event) => { if (event.target.value === OTHER) { setOwn(true); onChange(''); } else onChange(event.target.value); }}
          >
            <option value="">{audit.form.automatic}</option>
            {audit.categories.map((category) => <option key={category} value={category}>{category}</option>)}
            <option value={OTHER}>{audit.form.other}</option>
          </Select>
        </div>
      )}
    </div>
  );
}
