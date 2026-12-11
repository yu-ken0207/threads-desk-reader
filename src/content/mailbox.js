// Mails kept in memory per folder, in the order they were first seen.
// Threads drops cards it has scrolled past, so nothing here is ever taken away while the page lives.
// `merge(old, fresh)` decides what a mail seen again keeps.
export function createMailbox(merge = (old, fresh) => fresh) {
  const folders = new Map();
  const read = new Set();
  const box = folder => {
    if (!folders.has(folder)) folders.set(folder, { ids: [], byId: new Map() });
    return folders.get(folder);
  };
  return {
    // Adds new mails at the end and refreshes ones seen again. Returns how many were new.
    add(folder, mails) {
      const b = box(folder);
      let added = 0;
      for (const m of mails) {
        const old = b.byId.get(m.id);
        if (!old) {
          b.ids.push(m.id);
          added += 1;
        }
        b.byId.set(m.id, old ? merge(old, m) : m);
      }
      return added;
    },
    list(folder) {
      const b = box(folder);
      return b.ids.map(id => b.byId.get(id));
    },
    get(folder, id) {
      return box(folder).byId.get(id) || null;
    },
    markRead(id) {
      read.add(id);
    },
    isRead(id) {
      return read.has(id);
    },
    unread(folder) {
      return box(folder).ids.filter(id => !read.has(id)).length;
    },
  };
}
