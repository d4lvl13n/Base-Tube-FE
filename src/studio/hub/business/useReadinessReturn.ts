import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '../../../utils/queryKeys';
import { toast } from '../../ui';
import { readinessReturnNotice } from './readinessView';

/**
 * Back from Google (`?ytLinked=1`, `?ytError=…`) or Stripe (`?stripe=…`): the numbers are read
 * again and the address is cleaned. What went wrong is returned, to stay on the page.
 */
export function useReadinessReturn(): string | undefined {
  const [params, setParams] = useSearchParams();
  const client = useQueryClient();
  const [failure, setFailure] = useState<string>();
  const handled = useRef<string>();
  useEffect(() => {
    const notice = readinessReturnNotice(params);
    const address = params.toString();
    if (!notice || handled.current === address) return;
    handled.current = address;
    if (notice.kind === 'success') toast.success(notice.message);
    setFailure(notice.kind === 'error' ? notice.message : undefined);
    void client.invalidateQueries({ queryKey: queryKeys.creatorBusiness.all });
    const next = new URLSearchParams(params);
    notice.consumed.forEach((key) => next.delete(key));
    setParams(next, { replace: true });
  }, [params, setParams, client]);
  return failure;
}
