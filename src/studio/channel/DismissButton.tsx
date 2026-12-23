import React from 'react';
import { channel as copy } from '../copy/channel';
import { Button } from '../ui';

/** Closes a notice. Alone under its text on a phone, its word lines up with that text. */
export const DismissButton = ({ onClick }: { onClick: () => void }) => (
  <Button size="sm" variant="ghost" className="first:-ml-3 sm:first:ml-0" onClick={onClick}>{copy.errors.dismiss}</Button>
);
