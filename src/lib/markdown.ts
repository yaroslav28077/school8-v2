import { Marked } from 'marked';

const md = new Marked({
  gfm: true,
  breaks: true,
});

const EMOJI_RE =
  /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{231A}-\u{23FA}\u{2139}\u{FE00}-\u{FE0F}\u{200D}]/gu;

export function stripEmoji(input?: string | null): string {
  if (!input) return '';
  return input
    .replace(EMOJI_RE, '')
    .replace(/^[ \t]+/, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function renderMarkdown(input?: string | null): string {
  if (!input) return '';
  const cleaned = input.replace(EMOJI_RE, '');
  return md.parse(cleaned, { async: false }) as string;
}

export function renderInline(input?: string | null): string {
  if (!input) return '';
  const cleaned = input.replace(EMOJI_RE, '');
  return md.parseInline(cleaned, { async: false }) as string;
}
