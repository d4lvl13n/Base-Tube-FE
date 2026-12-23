import React from 'react';
import { isStudioTerminal } from '../../hooks/useStudioOperation';
import { studioFailureText } from '../../utils/studioLabels';
import { project as text } from '../copy/project';
import { Button, cn, Thumb, type ThumbShape, Working } from '../ui';
import { Frame } from './Frame';
import { DismissButton, MakingStatus, RetryButton } from './parts';
import { canRevise } from './revision';
import { useWorkspace } from './useWorkspace';
import { type BoardTile, shapeOf } from './versions';

const RATIO = { landscape: 'aspect-video', portrait: 'aspect-[9/16]' };

/** Every thumbnail of the project to choose from. Those being created hold their place. */
export function BoardView({ onRevise }: { onRevise: () => void }) {
  const { tiles, draft, history } = useWorkspace();
  const portrait = tiles.some((tile) => shapeOfTile(tile, draft.outputFormat) === 'portrait');
  const tile = (item: BoardTile, index: number) => <Tile key={item.key} tile={item} index={index} onRevise={onRevise} />;

  if (tiles.length === 1) return <Frame shape={shapeOfTile(tiles[0], draft.outputFormat)}>{tile(tiles[0], 0)}</Frame>;
  return (
    <div className="lg:h-full lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:p-1">
      <ul
        aria-label={text.views.all}
        className={cn('mx-auto grid max-w-[70rem] gap-4 lg:min-h-full lg:content-center', portrait ? 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-4' : tiles.length > 4 ? 'grid-cols-2 max-sm:gap-2' : tiles.length === 3 ? 'sm:grid-cols-2 min-[1500px]:grid-cols-3' : 'sm:grid-cols-2')}
      >
        {tiles.map(tile)}
      </ul>
      {history.hasOlder && (
        <div className="grid place-items-center py-6">
          <Button loading={history.loadingOlder} onClick={() => void history.loadOlder()}>{text.earlier}</Button>
        </div>
      )}
    </div>
  );
}

const shapeOfTile = (tile: BoardTile, fallback: ThumbShape): ThumbShape => (tile.version ? shapeOf(tile.version) : fallback);

function Tile({ tile: { operation, item, version }, index, onRevise }: { tile: BoardTile; index: number; onRevise: () => void }) {
  const { draft, history, go, work, data, target, tiles, nameOf } = useWorkspace();
  const shape = shapeOfTile({ key: '', operation, item, version }, draft.outputFormat);
  // The hook brings the page here when the work starts, and gives the focus to its first tile.
  const lead = operation && item && operation.items[0].id === item.id ? { id: `studio-operation-${operation.id}` } : {};

  if (version) {
    const image = history.image(version);
    // The tools beside act on this one.
    const chosen = tiles.length > 1 && target?.id === version.id;
    return (
      <li {...lead} className="group relative list-none">
        <button
          type="button"
          data-studio-focus={lead.id ? '' : undefined}
          aria-current={chosen || undefined}
          onClick={() => go({ version: version.id, view: null })}
          className="block w-full rounded-xl transition-transform duration-150 ease-st-out active:scale-[0.99]"
        >
          <Thumb src={image.src} alt={nameOf(version)} shape={shape} fresh={history.fresh.has(version.id)} eager={index < 4} className="rounded-xl" />
          <span aria-hidden="true" className={cn('pointer-events-none absolute inset-0 rounded-xl ring-inset transition-shadow duration-150', chosen ? 'ring-2 ring-white' : 'group-hover:ring-2 group-hover:ring-white/50')} />
        </button>
        {data.selectedVersionId === version.id && <KeptMark />}
      </li>
    );
  }
  if (!operation || !item) return <li className={cn('st-skeleton grid list-none place-items-center rounded-xl p-4', RATIO[shape])}><Working className="text-ui-sm text-st-fg">{text.making.creating}</Working></li>;
  if (!isStudioTerminal(operation.state) && item.state !== 'failed') {
    return (
      <li {...lead} className="list-none">
        <div tabIndex={-1} data-studio-focus={lead.id ? '' : undefined} className={cn('st-skeleton grid place-items-center rounded-xl p-4', RATIO[shape])}>
          <MakingStatus operation={operation} item={item} />
        </div>
      </li>
    );
  }
  return (
    <li {...lead} className="list-none">
      <div tabIndex={-1} data-studio-focus={lead.id ? '' : undefined} className={cn('relative flex flex-col items-center justify-center gap-3 overflow-y-auto rounded-xl bg-st-well p-5 text-center', RATIO[shape])}>
        {isStudioTerminal(operation.state) && <DismissButton className="absolute right-1.5 top-1.5" onClick={() => work.dismiss(operation)} />}
        <div className="max-w-sm space-y-1">
          <p className="text-ui font-medium text-st-fg">{text.failedTile}</p>
          <p className="text-ui-sm text-st-fg-2">{studioFailureText(item)}</p>
        </div>
        {canRevise(item) ? <Button size="sm" onClick={onRevise}>{text.revise.offer}</Button> : <RetryButton item={item} />}
      </div>
    </li>
  );
}

/** The version the creator chose. */
export const KeptMark = () => (
  <span className="pointer-events-none absolute left-2 top-2 rounded-md bg-st-fg px-1.5 py-0.5 text-ui-xs font-medium text-st-shell">{text.isKept}</span>
);
