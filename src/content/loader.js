// Runs at document_start. Covers the page at once so Threads never shows before the mail view,
// then loads the modules. main.js takes the cover away.
(() => {
  const cover = document.createElement('div');
  cover.style.cssText = 'position:fixed;inset:0;color-scheme:light dark;background:Canvas;z-index:2147483647';
  document.documentElement.appendChild(cover);
  import(chrome.runtime.getURL('src/content/main.js')).then(m => m.start(cover), () => cover.remove());
})();
