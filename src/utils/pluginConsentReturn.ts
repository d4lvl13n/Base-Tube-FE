// The registered OAuth client identifier is public. Do not copy tokens or
// persist these parameters. Clerk owns the consent page and authorization.
const CLIENT = 'cCk2fSnPA45nF1um';
const CONSENT = 'https://accounts.base.tube/oauth-consent';
// Match the registered public client exactly. Never accept arbitrary loopback
// ports or paths even though the OAuth client is running on the creator's Mac.
const CALLBACKS = new Set([
  'https://chatgpt.com/connector_platform_oauth_redirect',
  'http://127.0.0.1:53682/callback/basetube',
]);
const SCOPES = new Set([
  'openid', 'offline_access', 'audits:read', 'audits:write', 'projects:write',
  'studio:read', 'studio:generate',
]);
const CONSENT_PARAMS = new Set([
  'client_id', 'redirect_uri', 'resource', 'response_type', 'code_challenge_method', 'code_challenge',
  'scope', 'state', 'nonce', 'prompt', 'response_mode',
]);
const REDIRECT_KEYS = [
  'redirect_url', 'after_sign_in_url', 'after_sign_up_url',
  'sign_in_force_redirect_url', 'sign_in_fallback_redirect_url',
  'sign_up_force_redirect_url', 'sign_up_fallback_redirect_url',
];

function validConsent(target: string) {
  // Pin the entire address up to the query, including the path and authority.
  if (!target.startsWith(CONSENT + '?') || /[#\s\\]/.test(target)) return false;
  const params = new URL(target).searchParams;
  const keys = Array.from(params.keys());
  const scope = params.get('scope');
  return keys.length === new Set(keys).size && keys.every(key => CONSENT_PARAMS.has(key))
    && params.get('client_id') === CLIENT
    && CALLBACKS.has(params.get('redirect_uri') || '')
    && params.get('resource') === 'https://api.base.tube/mcp'
    && params.get('response_type') === 'code'
    && params.get('code_challenge_method') === 'S256'
    && /^[A-Za-z0-9_-]{43}$/.test(params.get('code_challenge') || '')
    && (scope === null || scope.split(' ').every(key => SCOPES.has(key)));
}

type ConsentReturn = { destination?: string; switchQuery: string; replace?: { search: string; hash: string } };

// Clerk can mirror the URL into #/?... when switching forms. A forced
// redirect in either query takes precedence over component props, so strip
// conflicting OAuth requests before mounting Clerk. Keep unrelated auth as is.
export function pluginConsentReturn({ search, hash }: { search: string; hash: string }): ConsentReturn {
  const split = hash.startsWith('#/') ? hash.indexOf('?') : -1;
  const route = split < 0 ? hash : hash.slice(0, split);
  const query = new URLSearchParams(search);
  const fragment = new URLSearchParams(split < 0 ? '' : hash.slice(split));
  const sources = [query, fragment];
  const values = sources.flatMap(source => REDIRECT_KEYS.flatMap(key => source.getAll(key)));
  if (!values.some(value => value.includes('/oauth-consent') || value.includes(CLIENT))) return { switchQuery: '' };

  const destination = values[0];
  const valid = validConsent(destination) && values.every(value => value === destination)
    && sources.every(source => REDIRECT_KEYS.every(key => source.getAll(key).length <= 1));
  if (valid) {
    return { destination, switchQuery: '?' + new URLSearchParams({ redirect_url: destination }) };
  }

  sources.forEach(source => REDIRECT_KEYS.forEach(key => source.delete(key)));
  const remaining = fragment.toString();
  return { switchQuery: '', replace: {
    search: query.toString(), hash: remaining ? route + '?' + remaining : route === '#/' ? '' : route,
  } };
}
