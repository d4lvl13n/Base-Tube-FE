import { plainApiError } from '../../../utils/plainApiError';
import { hubPassSpace } from '../../copy/hubPassSpace';
import { hubError } from '../hubError';

const words = hubPassSpace.order;

/** Why the new order of a list was not saved. The list on screen is already the server's again. */
export const orderRefusal = (error: unknown): string =>
  plainApiError(error).code === 'ORDER_STALE' ? words.stale : hubError(error, words.failed);

/** "Lesson one: 2 of 8", read aloud after a move. `index` counts from 0. */
export const placeOf = (name: string, index: number, total: number): string => words.place(name, index + 1, total);
