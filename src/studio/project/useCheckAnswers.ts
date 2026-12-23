import { useEffect } from 'react';
import { useIsMutating, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { StudioValidationFeedback, StudioValidationFeedbackInput } from '@basetube/api';
import { thumbnailStudioApi } from '../../api/thumbnailStudio';
import { useStudioAccount } from '../../hooks/useStudioAccount';
import { studioProjectKey } from '../../hooks/useStudioProject';
import type { StudioVersion } from '../../types/thumbnailStudio';

/** Keeps a newer answer when a project read started before it was saved. */
export function mergeAnswers(current: StudioValidationFeedback[] = [], incoming: StudioValidationFeedback[] = []) {
  const merged = new Map(current.map((value) => [value.checkCode, value]));
  incoming.forEach((value) => {
    const known = merged.get(value.checkCode);
    if (!known || Date.parse(value.updatedAt) >= Date.parse(known.updatedAt)) merged.set(value.checkCode, value);
  });
  const result = Array.from(merged.values());
  return JSON.stringify(current) === JSON.stringify(result) ? current : result;
}

/** What the creator said about the automatic checks of a version. The project's own reads fill it. */
export function useCheckAnswers(version: StudioVersion) {
  const account = useStudioAccount();
  const client = useQueryClient();
  const { id, projectId, validationFeedback } = version;
  const key = ['thumbnail-studio', account, 'validation-feedback', id] as const;
  const { data: answers = [] } = useQuery({ queryKey: key, queryFn: () => validationFeedback || [], initialData: validationFeedback || [], enabled: false });
  useEffect(() => {
    client.setQueryData<StudioValidationFeedback[]>(['thumbnail-studio', account, 'validation-feedback', id], (known) => mergeAnswers(known, validationFeedback));
  }, [client, account, id, validationFeedback]);
  const mutation = useMutation({
    mutationKey: key,
    mutationFn: (input: StudioValidationFeedbackInput) => thumbnailStudioApi.saveValidationFeedback(id, input),
    onSuccess: (result) => {
      client.setQueryData<StudioValidationFeedback[]>(key, (known) => mergeAnswers(known, result.validationFeedback));
      void client.invalidateQueries({ queryKey: studioProjectKey(projectId, account) });
    },
    retry: false,
  });
  return {
    answers,
    busy: useIsMutating({ mutationKey: key }) > 0,
    answer: (input: StudioValidationFeedbackInput) => mutation.mutate(input),
    failed: mutation.isError ? mutation.variables : undefined,
    pending: mutation.isPending ? mutation.variables : undefined,
  };
}
