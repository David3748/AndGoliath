// The site's pages, in the order the homepage's index lists them. Every page's frame reads this.
export const SITE_PAGES = [
  { label: 'Writing', href: '/writing' },
  { label: 'Projects', href: '/projects' },
  { label: 'Favorites', href: '/favorites' },
  { label: 'Gallery', href: '/gallery' },
  { label: '&Go', href: '/andgo' },
  { label: 'Resume', href: '/resume' },
];

export const isCurrent = (pathname: string, href: string) => pathname === href || pathname.startsWith(href + '/');
