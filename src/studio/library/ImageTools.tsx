import React, { useEffect, useRef, useState } from 'react';
import { ListFilter } from 'lucide-react';
import { common } from '../copy/common';
import { library } from '../copy/library';
import { Button, Menu, MenuChoices, MenuSeparator, SearchInput } from '../ui';
import type { ImageFilter, ImageFormat, ImageOrder } from './images';

const FORMATS = (['all', 'video', 'short'] as const).map((value) => ({ value, label: library.images.formats[value] }));
const ORDERS = (['newest', 'oldest'] as const).map((value) => ({ value, label: library.images.orders[value] }));

export interface ImageToolsProps extends ImageFilter {
  onSearch: (search: string) => void;
  onFormat: (format: ImageFormat) => void;
  onOrder: (order: ImageOrder) => void;
}

/** Finding an image: a search, and one menu for the rest. Its button says what is shown. */
export function ImageTools({ search, format, order, onSearch, onFormat, onOrder }: ImageToolsProps) {
  const text = library.images;
  const shown = text.formats[format];
  return (
    <div className="flex w-full items-center gap-2 sm:w-auto">
      <SearchBox value={search} onChange={onSearch} />
      <Menu
        label={text.filter}
        trigger={
          <Button>
            <ListFilter aria-hidden="true" className="text-st-fg-3" />
            <span className="sr-only">{text.filter}: </span>
            {order === 'newest' ? shown : text.formatThenOrder(shown, text.orders[order])}
          </Button>
        }
      >
        <MenuChoices value={format} onChange={onFormat} options={FORMATS} />
        <MenuSeparator />
        <MenuChoices value={order} onChange={onOrder} options={ORDERS} />
      </Menu>
    </div>
  );
}

/** Typing answers at once; the address follows when it stops, because browsers limit how often it may change. */
function SearchBox({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [text, setText] = useState(value);
  const sent = useRef(value);
  useEffect(() => {
    if (value !== sent.current) { sent.current = value; setText(value); }
  }, [value]);
  useEffect(() => {
    if (text === sent.current) return;
    const timer = window.setTimeout(() => { sent.current = text; onChange(text); }, 200);
    return () => window.clearTimeout(timer);
  }, [text, onChange]);
  return <SearchInput label={library.images.search} placeholder={library.images.search} clearLabel={common.clearSearch} value={text} onValueChange={setText} className="flex-1 sm:w-60 sm:flex-none" />;
}
