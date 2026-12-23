import React, { useState } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ConfirmDialog, type ConfirmDialogProps } from '../ConfirmDialog';
import { CopyField } from '../Copy';
import { TooltipProvider } from '../Tooltip';

function Page(props: Partial<ConfirmDialogProps>) {
  const [open, setOpen] = useState(true);
  return <ConfirmDialog open={open} onOpenChange={setOpen} title="Delete the channel?" action="Delete channel" failed="The channel wasn’t deleted." onConfirm={() => undefined} {...props} />;
}

it('closes once the work is done', async () => {
  const onConfirm = jest.fn().mockResolvedValue(undefined);
  render(<Page onConfirm={onConfirm} />);
  fireEvent.click(screen.getByRole('button', { name: 'Delete channel' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  expect(onConfirm).toHaveBeenCalledTimes(1);
});

it('stays open and says what failed', async () => {
  render(<Page onConfirm={() => Promise.reject(new Error('boom'))} />);
  fireEvent.click(screen.getByRole('button', { name: 'Delete channel' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('The channel wasn’t deleted.');
  expect(screen.getByRole('button', { name: 'Delete channel' })).toBeEnabled();
});

it('waits for the sentence to be ticked and the name to be typed', () => {
  render(<Page acknowledge="My videos will be deleted" type={{ label: 'Type the channel’s name', word: 'Side Project' }} />);
  const action = screen.getByRole('button', { name: 'Delete channel' });
  expect(action).toBeDisabled();
  fireEvent.click(screen.getByRole('checkbox', { name: 'My videos will be deleted' }));
  expect(action).toBeDisabled();
  fireEvent.change(screen.getByRole('textbox', { name: 'Type the channel’s name' }), { target: { value: 'Side Project' } });
  expect(action).toBeEnabled();
});

it('copies a text and says so, or says that the browser refused', async () => {
  const writeText = jest.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('denied'));
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  render(<TooltipProvider><CopyField label="Link" value="https://example.com/p/1" /></TooltipProvider>);
  fireEvent.click(screen.getByRole('button', { name: 'Copy link' }));
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Copied'));
  expect(writeText).toHaveBeenCalledWith('https://example.com/p/1');
  fireEvent.click(screen.getByRole('button', { name: 'Copied' }));
  expect(await screen.findByText(/blocked the copy/)).toBeInTheDocument();
});
