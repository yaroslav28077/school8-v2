import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { getAllNavigationLinks } from '../lib/navigation';
import { newsUrl } from '../lib/news';
import { stripEmoji } from '../lib/markdown';

export const prerender = true;

interface SearchItem {
  title: string;
  url: string;
  section: string;
  keywords: string;
}

// CMS blocks can nest document categories and cards under tabs.
function collectLabels(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(collectLabels);
  if (!value || typeof value !== 'object') return [];
  return Object.entries(value).flatMap(([key, child]) => {
    if (typeof child === 'string' && ['title', 'subtitle', 'name'].includes(key)) return [child];
    return collectLabels(child);
  });
}

export const GET: APIRoute = async () => {
  const map = new Map<string, SearchItem>();

  const navLinks = getAllNavigationLinks();
  for (const link of navLinks) {
    if (link.external) continue;
    map.set(link.url, {
      title: link.title,
      url: link.url,
      section: link.section,
      keywords: link.title.toLowerCase(),
    });
  }

  const pages = await getCollection('pages');
  for (const page of pages) {
    const existing = map.get(page.data.permalink);
    const keywords = [existing?.title, page.data.title, page.data.description, ...collectLabels(page.data.blocks)]
      .filter((value): value is string => typeof value === 'string')
      .map((value) => stripEmoji(value).replace(/\s+/g, ' '))
      .map((value) => value.toLowerCase());

    map.set(page.data.permalink, {
      title: page.data.title,
      url: page.data.permalink,
      section: existing?.section || 'Сторінка гімназії',
      keywords: [...new Set(keywords)].join(' '),
    });
  }

  if (!map.has('/news/')) {
    map.set('/news/', {
      title: 'Новини гімназії',
      url: '/news/',
      section: 'Новини',
      keywords: 'архів новин усі новини',
    });
  }

  const newsItems = await getCollection('news');
  for (const item of newsItems) {
    const url = newsUrl(item);
    if (!map.has(url)) {
      map.set(url, {
        title: item.data.title,
        url,
        section: `Новини · ${item.data.categoryLabel}`,
        keywords: `${item.data.title} ${item.data.excerpt}`.toLowerCase(),
      });
    } else {
      const prev = map.get(url)!;
      prev.keywords = `${prev.keywords} ${item.data.title} ${item.data.excerpt}`.toLowerCase();
    }
  }

  if (!map.has('/schedule/')) {
    map.set('/schedule/', {
      title: 'Розклад уроків і дзвінків (1–9 класи)',
      url: '/schedule/',
      section: 'Освітній процес',
      keywords: 'розклад уроків дзвінків 1-4 5-9 класи початкова середня школа',
    });
  }

  if (!map.has('/ostapenko/')) {
    map.set('/ostapenko/', {
      title: 'Технічна розробка сайту',
      url: '/ostapenko/',
      section: 'Інформація',
      keywords: 'розробник сайт ярослав остапенко',
    });
  }

  return new Response(JSON.stringify([...map.values()]), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
    },
  });
};
