import { useMiniPlayer } from '../player/miniPlayerStore';

/** Where the bar at the bottom stands: beside the video that goes on in the corner, or in the middle. */
export const useBarPlace = (): string | undefined => (useMiniPlayer() ? 'max-md:mb-20 md:max-lg:flex-col-reverse md:max-xl:left-4 md:max-xl:translate-x-0' : undefined);
