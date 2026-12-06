import type { APIRoute } from 'astro';
import { getRuntimeEnv } from '../../lib/cfEnv';

export const prerender = false;

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const CATEGORY_LABELS: Record<string, string> = {
  question: 'Загальне питання',
  admission: 'Вступ та зарахування',
  educational: 'Освітній процес',
  financial: 'Фінансові питання',
  complaint: 'Скарга',
  suggestion: 'Пропозиція',
  other: 'Інше',
};

export const POST: APIRoute = async ({ request }) => {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return jsonResponse({ ok: false, error: 'Некоректні дані форми.' }, 400);
  }

  // Honeypot anti-spam check
  const botField = String(formData.get('bot-field') ?? '').trim();
  if (botField.length > 0) {
    return jsonResponse({ ok: true });
  }

  const name = String(formData.get('name') ?? '').trim();
  const phone = String(formData.get('phone') ?? '').trim();
  const email = String(formData.get('email') ?? '').trim();
  const category = String(formData.get('category') ?? '').trim();
  const subject = String(formData.get('subject') ?? '').trim();
  const message = String(formData.get('message') ?? '').trim();
  const agree = formData.get('agree');

  if (!name || !email || !subject || !message || !agree) {
    return jsonResponse({ ok: false, error: 'Будь ласка, заповніть усі обовʼязкові поля.' }, 400);
  }

  if (name.length > 160 || email.length > 160 || phone.length > 40 || subject.length > 240 || message.length > 5000) {
    return jsonResponse({ ok: false, error: 'Перевищено допустиму довжину поля.' }, 400);
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return jsonResponse({ ok: false, error: 'Некоректна адреса електронної пошти.' }, 400);
  }

  // Canonical server-side Turnstile verification
  const reqUrl = new URL(request.url);
  const isLocalhost = reqUrl.hostname === 'localhost' || reqUrl.hostname === '127.0.0.1';
  const turnstileSecret = getRuntimeEnv('TURNSTILE_SECRET_KEY');
  const turnstileHostnames = new Set(
    (getRuntimeEnv('TURNSTILE_HOSTNAMES') || 'lubny-ukg.co.ua')
      .split(',')
      .map((h) => h.trim().toLowerCase())
      .filter(Boolean)
  );

  if (turnstileSecret) {
    const token = String(formData.get('cf-turnstile-response') ?? '').trim();
    if (!token || token.length > 2048) {
      return jsonResponse({ ok: false, error: 'Підтвердьте, що ви не робот.' }, 403);
    }

    const clientIp =
      request.headers.get('CF-Connecting-IP') ||
      request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
      '';

    let verifyData: { success?: boolean; action?: string; hostname?: string } | null = null;
    try {
      const verifyBody = new URLSearchParams({
        secret: turnstileSecret,
        response: token,
      });
      if (clientIp) verifyBody.set('remoteip', clientIp);

      const verifyRes = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        signal: AbortSignal.timeout(10_000),
        body: verifyBody,
      });
      if (!verifyRes.ok) {
        return jsonResponse({ ok: false, error: 'Помилка перевірки захисту.' }, 403);
      }
      verifyData = (await verifyRes.json()) as {
        success?: boolean;
        action?: string;
        hostname?: string;
      };
    } catch {
      return jsonResponse({ ok: false, error: 'Сервіс перевірки тимчасово недоступний.' }, 403);
    }

    const hostnameOk =
      Boolean(verifyData?.hostname) &&
      (turnstileHostnames.has(verifyData!.hostname!.toLowerCase()) ||
        verifyData!.hostname!.toLowerCase().endsWith('.pages.dev') ||
        verifyData!.hostname!.toLowerCase().endsWith('.workers.dev'));

    if (!verifyData?.success || (verifyData.action && verifyData.action !== 'appeal') || !hostnameOk) {
      return jsonResponse({ ok: false, error: 'Перевірку безпеки не пройдено.' }, 403);
    }
  } else if (!isLocalhost) {
    return jsonResponse({ ok: false, error: 'Серверна перевірка Turnstile не налаштована.' }, 503);
  }

  const categoryLabel = CATEGORY_LABELS[category] || 'Не вказано';
  const toEmail = getRuntimeEnv('APPEAL_TO_EMAIL') || 'school8lub_@ukr.net';
  const resendApiKey = getRuntimeEnv('RESEND_API_KEY');
  const fromEmail = getRuntimeEnv('RESEND_FROM_EMAIL') || 'Сайт гімназії <noreply@lubny-ukg.co.ua>';

  if (!resendApiKey) {
    if (isLocalhost) {
      console.info(
        JSON.stringify({
          event: 'appeal_dev_submission',
          toEmail,
          name,
          email,
          category: categoryLabel,
          subject,
        })
      );
      return jsonResponse({ ok: true, mode: 'dev-log' });
    }
    return jsonResponse({ ok: false, error: 'Поштовий сервіс не налаштовано.' }, 503);
  }

  const htmlBody = `
    <h2>Нове звернення з сайту Української класичної гімназії</h2>
    <p><strong>Відправник:</strong> ${escapeHtml(name)}</p>
    <p><strong>Email:</strong> ${escapeHtml(email)}</p>
    <p><strong>Телефон:</strong> ${escapeHtml(phone || 'Не вказано')}</p>
    <p><strong>Категорія:</strong> ${escapeHtml(categoryLabel)}</p>
    <p><strong>Тема:</strong> ${escapeHtml(subject)}</p>
    <hr />
    <p style="white-space:pre-line;">${escapeHtml(message)}</p>
  `;

  try {
    const emailRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(10_000),
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        reply_to: email,
        subject: `[Звернення] ${subject}`,
        html: htmlBody,
      }),
    });

    if (!emailRes.ok) {
      return jsonResponse({ ok: false, error: 'Не вдалося надіслати звернення.' }, 502);
    }
  } catch {
    return jsonResponse({ ok: false, error: 'Тимчасова помилка поштового сервісу.' }, 502);
  }

  return jsonResponse({ ok: true });
};
