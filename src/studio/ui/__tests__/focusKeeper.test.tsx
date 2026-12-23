import React, { useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { Button, Dialog, isDialogOpen, Menu, MenuItem } from '..';
import { useKeyboardCare } from '../focusKeeper';

const later = (ms = 100) => act(async () => { await new Promise((resolve) => { setTimeout(resolve, ms); }); });

function Notes() {
  useKeyboardCare();
  const [notes, setNotes] = useState(['One', 'Two', 'Three']);
  const [open, setOpen] = useState(false);
  return (
    <main>
      <button type="button">Before</button>
      {notes.map((note) => <button key={note} type="button" onClick={() => setNotes(notes.filter((item) => item !== note))}>{note}</button>)}
      <Menu trigger={<button type="button">More</button>} label="More"><MenuItem onSelect={() => setOpen(true)}>Rename</MenuItem></Menu>
      <Dialog open={open} onOpenChange={setOpen} title="Rename"><input aria-label="Name" /></Dialog>
    </main>
  );
}
const press = async (name: string) => {
  const button = screen.getByRole('button', { name });
  button.focus();
  fireEvent.keyDown(button, { key: 'Enter' });
  fireEvent.click(button);
  await later();
};

it('moves to what takes the place of a button that goes away', async () => {
  render(<Notes />);
  await press('Two');
  expect(screen.getByRole('button', { name: 'Three' })).toHaveFocus();
  await press('Three');
  expect(screen.getByRole('button', { name: 'More' })).toHaveFocus();
});

it('leaves someone who points alone', async () => {
  render(<Notes />);
  const button = screen.getByRole('button', { name: 'Two' });
  fireEvent.pointerDown(button);
  button.focus();
  fireEvent.click(button);
  await later();
  expect(document.body).toHaveFocus();
});

it('returns from a window to the button of the menu that opened it', async () => {
  render(<Notes />);
  const more = screen.getByRole('button', { name: 'More' });
  more.focus();
  fireEvent.keyDown(more, { key: 'Enter' });
  fireEvent.click(await screen.findByRole('menuitem', { name: 'Rename' }));
  await screen.findByRole('dialog', { name: 'Rename' });
  expect(isDialogOpen()).toBe(true);
  fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
  await later();
  expect(isDialogOpen()).toBe(false);
  expect(screen.getByRole('button', { name: 'More' })).toHaveFocus();
});

it('keeps a button at work in place, and takes no second press', () => {
  const save = jest.fn();
  const view = render(<Button onClick={save}>Save</Button>);
  screen.getByRole('button').focus();
  view.rerender(<Button loading onClick={save}>Save</Button>);
  expect(screen.getByRole('button')).toHaveFocus();
  fireEvent.click(screen.getByRole('button'));
  expect(save).not.toHaveBeenCalled();
});
