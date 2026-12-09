// The site's pages, in the order the homepage's index lists them. Every page's frame reads this;
// wip marks a page that's live but not done (the frame's index tags it).
export const SITE_PAGES: { label: string; href: string; wip?: boolean }[] = [
  { label: 'Writing', href: '/writing' },
  { label: 'Favorites', href: '/favorites' },
  { label: 'Gallery', href: '/gallery' },
  { label: '&Go', href: '/andgo' },
  { label: 'Resume', href: '/resume' },
  { label: 'Sling', href: '/sling', wip: true },
];

export const isCurrent = (pathname: string, href: string) => pathname === href || pathname.startsWith(href + '/');
