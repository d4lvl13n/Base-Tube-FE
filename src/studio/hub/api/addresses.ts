import { hubApi } from '../../copy/hubApi';

/** Where the upload API answers: its own address, apart from the site's. */
const DEFAULT_API = 'https://api.base.tube/v1';
export const API_ADDRESS = (process.env.REACT_APP_UPLOAD_API_URL ?? DEFAULT_API).replace(/\/+$/, '');

/** The public documentation and the skill for AI agents. Missing until each is published. */
export const DOCS_URL = process.env.REACT_APP_UPLOAD_API_DOCS_URL;
export const SKILL_URL = process.env.REACT_APP_AGENT_SKILL_URL;

/** The command-line tool uses the default address unless another is named at sign-in. */
export const SIGN_IN_COMMAND = `npx basetube login${API_ADDRESS === DEFAULT_API ? '' : ` --api ${API_ADDRESS}`}`;
export const ADD_COMMAND = `npx basetube upload video.mp4 --title "${hubApi.terminal.exampleTitle}"`;
