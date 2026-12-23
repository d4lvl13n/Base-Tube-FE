import { useMutation } from '@tanstack/react-query';
import { exportBusinessCustomers, type CustomersParams } from '../../../api/creatorBusiness';
import { hubBusiness } from '../../copy/hubBusiness';
import { toast } from '../../ui';

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Some browsers read the file after the click returns.
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/**
 * The customers of the page as a file, every page of them. The server stops at a number of rows:
 * a file that is cut (`data.truncated`) is said on the page, a complete one is only news.
 */
export const useCustomerExport = () => useMutation({
  mutationFn: ({ page: _page, pageSize: _pageSize, ...params }: CustomersParams) => exportBusinessCustomers(params),
  onSuccess: ({ blob, filename, rows, truncated }) => {
    download(blob, filename);
    if (!truncated) toast.success(hubBusiness.customers.exported(filename, rows));
  },
});
