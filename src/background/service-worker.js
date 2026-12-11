// The toolbar button turns the mail view on and off. The state is one stored value,
// read by every Threads tab; the badge shows when it is off.
async function showState() {
  const { enabled = true } = await chrome.storage.local.get('enabled');
  await chrome.action.setBadgeText({ text: enabled ? '' : chrome.i18n.getMessage('badgeOff') });
  await chrome.action.setBadgeBackgroundColor({ color: '#6b7280' });
}

chrome.action.onClicked.addListener(async () => {
  const { enabled = true } = await chrome.storage.local.get('enabled');
  await chrome.storage.local.set({ enabled: !enabled });
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.enabled) showState();
});
chrome.runtime.onInstalled.addListener(showState);
chrome.runtime.onStartup.addListener(showState);
