/**
 * What the rest of Base.Tube knows of the Creator Hub. Kept apart from its menu (nav.ts), so that a
 * public page does not download the words of the Hub.
 */

/** Passes are not open everywhere yet: where they are closed, nothing about them is drawn. */
export const PASSES_OPEN = process.env.REACT_APP_SHOW_PASSES === 'true';

export const HUB_HOME = '/creator-hub';
export const ADD_VIDEOS = '/creator-hub/uploads';
export const CREATE_CHANNEL = '/create-channel';
