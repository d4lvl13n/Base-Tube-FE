import React, { useEffect, useRef, useState } from 'react';
import { hasEditorContent } from '../../../../utils/descriptionText';
import { hubAssist } from '../../../copy/hubAssist';
import { hubCreatePass } from '../../../copy/hubCreatePass';
import { Button, Field, Input, RichTextField } from '../../../ui';
import { Step } from '../../assist/Step';
import { WriteDescription } from '../../assist/WriteDescription';
import { TITLE_MAX, detailProblems } from './passForm';
import { ProblemNotice } from './ProblemNotice';
import { StepFooter } from './StepFooter';
import { TermsFields } from './TermsFields';
import type { NewPass } from './useNewPass';
import { useFirstProblem } from './useFirstProblem';

const words = hubCreatePass.details;

export interface DetailsStepProps {
  maker: NewPass;
  onBack: () => void;
  /** Everything is saved: the pass can be looked over and published. */
  onSaved: (draftId: string) => void;
  onVideos: () => void;
  onEstimate: () => void;
}

/** What the pass is called, says, costs, and how many exist. Its button saves the draft. */
export function DetailsStep({ maker, onBack, onSaved, onVideos, onEstimate }: DetailsStepProps) {
  const { form, change, pass, save, saving, saveProblem, unsaved } = maker;
  // Nothing is called wrong before the first try to save, but a grid that can't be made says why at once.
  const [tried, setTried] = useState(false);
  const problems = detailProblems(form);
  const shown = tried ? problems : { price_tiers: problems.price_tiers };
  const { root, showFirst } = useFirstProblem<HTMLDivElement>();

  const [writing, setWriting] = useState(false);
  const writeButton = useRef<HTMLButtonElement>(null);
  const wrote = useRef(false);
  useEffect(() => {
    if (writing) wrote.current = true;
    else if (wrote.current) writeButton.current?.focus();
  }, [writing]);

  const submit = async () => {
    setTried(true);
    if (Object.keys(problems).length > 0) { showFirst(); return; }
    const draftId = await save();
    if (draftId) onSaved(draftId);
  };

  return (
    <>
      <div ref={root} hidden={writing}>
        <div className="space-y-10">
          <div className="space-y-5">
            <Field label={words.title} error={shown.title} aside={form.title.length > TITLE_MAX - 20 && `${form.title.length}/${TITLE_MAX}`}>
              <Input value={form.title} maxLength={TITLE_MAX} placeholder={words.titleExample} onChange={({ target }) => change((now) => ({ ...now, title: target.value }))} />
            </Field>
            <div data-invalid={Boolean(shown.description)}>
              <RichTextField
                label={words.description}
                value={form.description ?? ''}
                placeholder={words.descriptionExample}
                error={shown.description}
                action={<Button ref={writeButton} size="sm" variant="ghost" onClick={() => setWriting(true)}>{hubAssist.write.open}</Button>}
                onChange={(description) => change((now) => (sameText(now.description, description) ? now : { ...now, description }))}
              />
            </div>
          </div>
          <TermsFields form={form} problems={shown} currencyFixed={Boolean(pass)} onChange={change} onEstimate={onEstimate} />
        </div>
        <StepFooter
          onBack={onBack}
          notice={saveProblem && (
            <ProblemNotice title={hubCreatePass.saveFailed} problem={saveProblem}>
              {saveProblem.videos ? <Button size="sm" onClick={onVideos}>{words.toVideos}</Button> : saveProblem.frozen && <Button size="sm" onClick={maker.undoChanges}>{words.discard}</Button>}
            </ProblemNotice>
          )}
        >
          <Button variant="solid" loading={saving} onClick={() => void submit()}>{!pass ? words.save : unsaved ? words.saveChanges : words.review}</Button>
        </StepFooter>
      </div>
      <Step open={writing}>
        <WriteDescription
          about="pass"
          title={form.title}
          description={form.description ?? ''}
          onBack={() => setWriting(false)}
          onUse={({ description, title }) => change((now) => ({ ...now, ...(description !== undefined && { description }), ...(title !== undefined && { title }) }))}
        />
      </Step>
    </>
  );
}

/** An empty editor gives an empty paragraph: that is not a change to a text that was never written. */
const sameText = (before: string | undefined, after: string) => before === after || (!hasEditorContent(before) && !hasEditorContent(after));
