import navigationData from '../data/navigation.json';

export interface NavLinkItem {
  label: string;
  url: string;
  targetBlank?: boolean;
  isDanger?: boolean;
}

export interface NavGroup {
  id: string;
  chip: string;
  title: string;
  links: NavLinkItem[];
}

export interface NavColumn {
  groups: NavGroup[];
}

export interface MenuItem {
  id: string;
  num?: string;
  label: string;
  hint?: string;
  url?: string;
  dropdownType: 'none' | 'simple' | 'mega';
  megaCols?: number;
  styleClass?: string;
  groups?: NavGroup[];
  columns?: NavColumn[];
}

export interface MobileNavSection {
  id: string;
  num: string;
  title: string;
  hint: string;
  totalCount: number;
  groups: NavGroup[];
}

// CMS entries may be duplicated or reordered. Keep DOM IDs unique in both menus.
let sectionNumber = 0;
const reserved = new Set(['home', 'appeal']);
export const menuItems = (navigationData.menuItems as MenuItem[]).map((item, i) => {
  if (item.dropdownType === 'none') {
    const special = (item.id !== 'home' || item.url === '/') && reserved.delete(item.id);
    return { ...item, id: special ? item.id : 'link-' + i };
  }
  const groups = getGroupsForItem(item);
  groups.forEach((group, j) => { group.id = 'group-' + i + '-' + j; });
  return {
    ...item,
    id: 'section-' + i,
    num: String(++sectionNumber).padStart(2, '0'),
    megaCols: item.columns?.length,
  };
});

export function getGroupsForItem(item: MenuItem): NavGroup[] {
  if (item.dropdownType === 'mega' && item.columns) {
    return item.columns.flatMap((col) => col.groups);
  }
  if (item.dropdownType === 'simple' && item.groups) {
    return item.groups;
  }
  return [];
}

export function getMobileSections(): MobileNavSection[] {
  return menuItems
    .filter((item) => item.dropdownType !== 'none')
    .map((item) => {
      const groups = getGroupsForItem(item);
      const totalCount = groups.reduce((sum, g) => sum + g.links.length, 0);
      return {
        id: item.id,
        num: item.num ?? '00',
        title: item.label,
        hint: item.hint ?? '',
        totalCount,
        groups,
      };
    });
}

export function getAllNavigationLinks() {
  const results: Array<{
    title: string;
    url: string;
    section: string;
    external: boolean;
    danger: boolean;
  }> = [];

  for (const item of menuItems) {
    if (item.dropdownType === 'none' && item.url) {
      results.push({
        title: item.label,
        url: item.url,
        section: 'Навігація',
        external: false,
        danger: false,
      });
      continue;
    }

    const groups = getGroupsForItem(item);
    for (const grp of groups) {
      for (const lnk of grp.links) {
        results.push({
          title: lnk.label,
          url: lnk.url,
          section: groups.length > 1 ? `${item.label} › ${grp.title}` : item.label,
          external: Boolean(lnk.targetBlank),
          danger: Boolean(lnk.isDanger),
        });
      }
    }
  }

  return results;
}
