import React from 'react';
import { Toaster as Sonner, toast } from 'sonner';
import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react';
import { Spinner } from './Spinner';

/**
 * Short news that needs no answer: "Saved", "Link copied". An error a person must act
 * on stays in the page as a `Notice`, next to what failed.
 */
export function Toaster() {
  return (
    <Sonner
      theme="dark"
      position="bottom-right"
      offset={20}
      mobileOffset={{ bottom: 'calc(var(--st-tabbar) + 16px + env(safe-area-inset-bottom))' }}
      className="studio !z-st-toast"
      icons={{
        success: <CircleCheck className="size-4 text-st-success-fg" />,
        error: <CircleAlert className="size-4 text-st-danger-fg" />,
        warning: <TriangleAlert className="size-4 text-st-warning-fg" />,
        info: <Info className="size-4 text-st-fg-2" />,
        loading: <Spinner className="text-st-fg-2" />,
      }}
      toastOptions={{
        unstyled: true,
        classNames: {
          toast: 'studio flex w-full items-center gap-3 rounded-xl bg-st-overlay px-4 py-3 text-ui-sm text-st-fg shadow-st-float sm:w-[22rem]',
          content: 'min-w-0 flex-1',
          title: 'font-medium',
          description: 'mt-0.5 text-st-fg-2',
          actionButton: 'shrink-0 rounded-md bg-st-fill-active px-2.5 py-1.5 text-ui-xs font-medium text-st-fg hover:bg-st-line-strong',
        },
      }}
    />
  );
}

export { toast };
