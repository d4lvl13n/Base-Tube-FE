import React, { useId } from 'react';
import { STUDIO_VALIDATION_CHECK_CODES, type StudioValidationCheckCode } from '@basetube/api';
import type { StudioOutputValidation, StudioVersion } from '../../types/thumbnailStudio';
import { common } from '../copy/common';
import { project as text } from '../copy/project';
import { Button, Notice } from '../ui';
import { useCheckAnswers } from './useCheckAnswers';

type Check = StudioOutputValidation['checks'][number];
const canAnswer = (check: Check) => check.status === 'warning' && (STUDIO_VALIDATION_CHECK_CODES as readonly string[]).includes(check.code);

/**
 * What a machine noticed in the image and a person should look at. What an edit was asked to
 * keep is always shown; the automatic checks only when `checking` says they are on, and they could run.
 */
export function ImageChecks({ version, checking }: { version: StudioVersion; checking: boolean }) {
  const { validation } = version;
  if (!validation) return null;
  const automatic = checking && validation.status === 'checked';
  const checks = validation.checks.filter((check) => check.status !== 'pass' && (automatic || check.code.startsWith('preserve_')));
  if (!checks.length) return checking && !automatic ? <p className="text-ui-sm text-st-fg-2">{text.checks.unavailable}</p> : null;
  return (
    <Notice tone="warning" title={text.checks.title}>
      <ul className="space-y-3">
        {checks.map((check, index) => <CheckLine key={`${version.id}:${check.code}:${index}`} version={version} check={check} />)}
      </ul>
    </Notice>
  );
}

function CheckLine({ version, check }: { version: StudioVersion; check: Check }) {
  const id = useId();
  return (
    <li>
      <p id={id}>{check.explanation}</p>
      {check.code.startsWith('preserve_') && check.expected && check.observed && <p className="break-words">{text.checks.expected(check.expected, check.observed)}</p>}
      {canAnswer(check) && <Answer version={version} code={check.code as StudioValidationCheckCode} describedBy={id} />}
    </li>
  );
}

function Answer({ version, code, describedBy }: { version: StudioVersion; code: StudioValidationCheckCode; describedBy: string }) {
  const { answers, busy, answer, failed, pending } = useCheckAnswers(version);
  const saved = answers.find((item) => item.checkCode === code)?.response;
  return (
    <fieldset aria-describedby={describedBy} disabled={busy} className="mt-1.5 flex flex-wrap items-center gap-1.5">
      <legend className="float-left mr-1.5 text-st-fg">{text.checks.question}</legend>
      {(['confirmed', 'disputed'] as const).map((response) => (
        <Button
          key={response}
          size="sm"
          variant={saved === response ? 'solid' : 'secondary'}
          aria-pressed={saved === response}
          loading={pending?.checkCode === code && pending.response === response}
          className="h-7 px-2.5"
          onClick={() => answer({ checkCode: code, response })}
        >
          {text.checks[response]}
        </Button>
      ))}
      {failed?.checkCode === code && (
        <p role="alert" className="basis-full text-st-danger-fg">
          {text.checks.failed} <button type="button" className="font-medium underline underline-offset-2" onClick={() => answer(failed)}>{common.retry}</button>
        </p>
      )}
    </fieldset>
  );
}
