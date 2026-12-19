import { readFileSync } from 'fs';
import { join } from 'path';
import { runInNewContext } from 'vm';

const html = readFileSync(join(process.cwd(), 'public/index.html'), 'utf8');
const scripts = Array.from(html.split('</head>')[0].matchAll(/<script>([\s\S]*?)<\/script>/g), item => item[1]);

function loadedOn(url: string) {
  const sources: string[] = [];
  const insert = (node: { src: string }) => sources.push(new URL(node.src).hostname);
  const document = {
    documentElement: { classList: { add: jest.fn() } },
    createElement: () => ({}), head: { appendChild: insert },
    getElementsByTagName: () => [{ parentNode: { insertBefore: insert } }],
  };
  const page: Record<string, unknown> = { document, URLSearchParams, location: new URL(url, 'https://beta.base.tube') };
  page.window = page;
  scripts.forEach(code => runInNewContext(code, page));
  return { sources: sources.sort(), trackers: ['gtag', 'twq', 'fbq'].filter(k => k in page) };
}

const consent = new URLSearchParams({ redirect_url: 'https://accounts.base.tube/oauth-consent?state=synthetic' });
it.each([
  '/sign-in?' + consent, '/sign-up?' + consent, '/sign-up/sso-callback#/?' + consent,
  '/sign-up?' + consent.toString().replace('oauth-consent', 'oauth%2Dconsent'),
  '/sign-in/factor-one?' + consent, '/signin?' + consent, '/signup?' + consent,
])('does not expose OAuth consent parameters to marketing scripts on %s', path => {
  expect(loadedOn(path)).toEqual({ sources: [], trackers: [] });
});

it.each(['/', '/sign-in', '/sign-up?ref=creator', '/ai-thumbnails', '/sign-in?redirect_url=%2Fonboarding'])(
  'keeps the normal production analytics setup on %s', path => {
    expect(loadedOn(path)).toEqual({
      sources: ['connect.facebook.net', 'static.ads-twitter.com', 'www.googletagmanager.com'],
      trackers: ['gtag', 'twq', 'fbq'],
    });
  },
);

it('keeps the document URL out of the existing no-script pixel request', () => {
  const img = html.match(/<noscript>\s*<img[^>]+facebook\.com\/tr[^>]*>/i);
  expect(img?.[0]).toContain('referrerpolicy="no-referrer"');
});
