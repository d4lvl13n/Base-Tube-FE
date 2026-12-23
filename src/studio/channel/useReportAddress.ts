import { useCallback, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { KEPT } from './address';

export const REPORT_VIEWS = ['next', 'videos', 'numbers', 'peers'] as const;
export type ReportView = (typeof REPORT_VIEWS)[number];
type Detail = 'video' | 'reference';

/**
 * Where a person is in a report: `?view=` for the tab, `?video=` or `?reference=` for the
 * sheet open on it. Back closes a sheet that was opened here, like on a phone.
 */
export function useReportAddress() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const opened = useRef(false);
  const view = params.get('view') as ReportView | null;

  const write = useCallback((change: (next: URLSearchParams) => void, push = false) => {
    setParams((current) => {
      const next = new URLSearchParams(current);
      change(next);
      return next;
    }, { replace: !push, state: KEPT, preventScrollReset: true });
  }, [setParams]);

  const setView = useCallback((next: ReportView) => write((all) => {
    all.delete('video');
    all.delete('reference');
    if (next === 'next') all.delete('view'); else all.set('view', next);
  }), [write]);

  const open = useCallback((detail: Detail, id: string) => {
    opened.current = true;
    write((all) => {
      all.delete(detail === 'video' ? 'reference' : 'video');
      all.set(detail, id);
    }, true);
  }, [write]);

  const close = useCallback(() => {
    if (opened.current) {
      opened.current = false;
      navigate(-1);
    } else write((all) => { all.delete('video'); all.delete('reference'); });
  }, [navigate, write]);

  return {
    view: view && REPORT_VIEWS.includes(view) ? view : 'next',
    setView,
    videoId: params.get('video'),
    referenceId: params.get('reference'),
    openVideo: useCallback((id: string) => open('video', id), [open]),
    openReference: useCallback((id: string) => open('reference', id), [open]),
    close,
  };
}
