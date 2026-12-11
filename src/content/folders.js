// The four folders and the Threads page behind each one.
export const FOLDERS = ['inbox', 'following', 'activity', 'sent'];

// Address of the navigation link that opens the folder's page.
export function folderHref(folder, me) {
  if (folder === 'inbox') return '/';
  if (folder === 'following') return '/following/';
  if (folder === 'activity') return '/activity';
  return me ? `/@${me}` : null;
}

// Which folder a Threads address shows; null for any other page (a single post, search, ...).
export function folderOfPath(pathname, me) {
  if (pathname === '/' || /^\/for_you\/?$/.test(pathname)) return 'inbox';
  if (/^\/following\/?$/.test(pathname)) return 'following';
  if (/^\/activity\/?$/.test(pathname)) return 'activity';
  if (me && (pathname === `/@${me}` || pathname === `/@${me}/`)) return 'sent';
  return null;
}
