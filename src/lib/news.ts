import type { CollectionEntry } from 'astro:content';

export function newsUrl(item: CollectionEntry<'news'>) {
  return item.body?.trim() || !item.data.linkUrl ? `/news/${item.id}/` : item.data.linkUrl;
}

export function newsDate(date: Date) {
  return date.toLocaleDateString('uk-UA', {
    timeZone: 'Europe/Kyiv', day: 'numeric', month: 'long', year: 'numeric',
  });
}
