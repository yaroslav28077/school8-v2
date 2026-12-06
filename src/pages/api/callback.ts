import type { APIRoute } from 'astro';
import { getRuntimeEnv } from '../../lib/cfEnv';

export const prerender = false;

function readCookie(header: string | null, name: string): string {
  if (!header) return '';
  for (const part of header.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) return rest.join('=');
  }
  return '';
}

function renderOAuthCallbackHtml(status: 'success' | 'error', payload: Record<string, unknown>, origin: string): Response {
  const message = `authorization:github:${status}:${JSON.stringify(payload)}`;
  const html = `<!doctype html>
<html lang="uk">
<head><meta charset="utf-8" /><title>Авторизація Sveltia CMS</title></head>
<body>
<p>Завершення авторизації...</p>
<script>
(function () {
  var msg = ${JSON.stringify(message)};
  var targetOrigin = ${JSON.stringify(origin)};
  function send() {
    if (window.opener) {
      window.opener.postMessage(msg, targetOrigin);
    }
  }
  window.addEventListener('message', function (e) {
    if (e.origin === targetOrigin && e.data === 'authorizing:github') {
      send();
    }
  });
  send();
  setTimeout(function () { window.close(); }, 300);
})();
</script>
</body>
</html>`;

  return new Response(html, {
    status: status === 'success' ? 200 : 400,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Set-Cookie': 'ukg_oauth_state=; Path=/api/callback; HttpOnly; SameSite=Lax; Max-Age=0',
    },
  });
}

export const GET: APIRoute = async ({ request }) => {
  const reqUrl = new URL(request.url);
  const code = reqUrl.searchParams.get('code') || '';
  const state = reqUrl.searchParams.get('state') || '';
  const cookieState = readCookie(request.headers.get('cookie'), 'ukg_oauth_state');

  if (!code || !state || !cookieState || state !== cookieState) {
    return renderOAuthCallbackHtml('error', { error: 'Invalid OAuth state.' }, reqUrl.origin);
  }

  const clientId = getRuntimeEnv('GITHUB_CLIENT_ID');
  const clientSecret = getRuntimeEnv('GITHUB_CLIENT_SECRET');
  if (!clientId || !clientSecret) {
    return renderOAuthCallbackHtml('error', { error: 'OAuth credentials not configured.' }, reqUrl.origin);
  }

  try {
    const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
      }),
    });

    if (!tokenRes.ok) {
      return renderOAuthCallbackHtml('error', { error: `GitHub HTTP ${tokenRes.status}` }, reqUrl.origin);
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string; error?: string };
    if (!tokenJson.access_token) {
      return renderOAuthCallbackHtml(
        'error',
        { error: tokenJson.error || 'Missing access_token' },
        reqUrl.origin
      );
    }

    return renderOAuthCallbackHtml(
      'success',
      { token: tokenJson.access_token, provider: 'github' },
      reqUrl.origin
    );
  } catch {
    return renderOAuthCallbackHtml('error', { error: 'GitHub OAuth request failed.' }, reqUrl.origin);
  }
};
