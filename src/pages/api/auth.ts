import type { APIRoute } from 'astro';
import { getRuntimeEnv } from '../../lib/cfEnv';

export const prerender = false;

export const GET: APIRoute = async ({ request }) => {
  const clientId = getRuntimeEnv('GITHUB_CLIENT_ID');
  if (!clientId || !getRuntimeEnv('GITHUB_CLIENT_SECRET')) {
    return new Response('Вхід через GitHub ще не налаштовано. Зверніться до адміністратора сайту для підключення GitHub OAuth.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }

  const reqUrl = new URL(request.url);
  const state = crypto.randomUUID();
  const redirectUri = `${reqUrl.origin}/api/callback`;

  const authUrl = new URL('https://github.com/login/oauth/authorize');
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', redirectUri);
  authUrl.searchParams.set('scope', 'repo,user');
  authUrl.searchParams.set('state', state);

  const isSecure = reqUrl.protocol === 'https:';
  const cookie = [
    `ukg_oauth_state=${state}`,
    'Path=/api/callback',
    'HttpOnly',
    'SameSite=Lax',
    'Max-Age=600',
    isSecure ? 'Secure' : '',
  ]
    .filter(Boolean)
    .join('; ');

  return new Response(null, {
    status: 302,
    headers: {
      Location: authUrl.toString(),
      'Set-Cookie': cookie,
      'Cache-Control': 'no-store',
    },
  });
};
