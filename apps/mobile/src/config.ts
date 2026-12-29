/**
 * Passes are paid access to videos. Apple limits how an app may sell them, so nothing about them is
 * drawn until this is switched on, as on the website (REACT_APP_SHOW_PASSES).
 */
export const PASSES_OPEN = process.env.EXPO_PUBLIC_SHOW_PASSES === 'true';

/** The website. `base.tube` alone is the landing page: it has no video and no legal page. */
export const WEB_URL = 'https://beta.base.tube';
export const TERMS_URL = `${WEB_URL}/terms`;
export const PRIVACY_URL = `${WEB_URL}/privacy`;
export const videoWebUrl = (id: string | number) => `${WEB_URL}/video/${id}`;

export const SUPPORT_EMAIL = 'support@base.tube';
