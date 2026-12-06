import { env as cfEnv } from 'cloudflare:workers';

export function getRuntimeEnv(key: string): string {
  try {
    if (cfEnv && typeof cfEnv === 'object' && key in cfEnv) {
      const val = cfEnv[key];
      if (typeof val === 'string' && val.trim().length > 0) {
        return val.trim();
      }
    }
  } catch {
    // Fallback when running outside Cloudflare workerd.
  }

  const metaEnv = import.meta.env as Record<string, unknown>;
  const fromMeta = metaEnv[key];
  if (typeof fromMeta === 'string' && fromMeta.trim().length > 0) {
    return fromMeta.trim();
  }

  if (typeof process !== 'undefined' && process.env && typeof process.env[key] === 'string') {
    const val = process.env[key]!;
    if (val.trim().length > 0) return val.trim();
  }

  return '';
}
