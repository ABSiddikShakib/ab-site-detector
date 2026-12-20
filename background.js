importScripts('detector.js');

const ALARM = 'ab-check-followed-sites';

async function scheduleAlarm() {
  const { settings = {} } = await chrome.storage.local.get(['settings']);
  const hours = [1, 6, 12, 24].includes(settings.intervalHours) ? settings.intervalHours : 6;
  chrome.alarms.create(ALARM, { periodInMinutes: hours * 60 });
}

function createMenus() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'ab-scan-page', title: 'AB Site Detector: check this site',
      contexts: ['page']
    });
    chrome.contextMenus.create({
      id: 'ab-scan-link', title: 'AB Site Detector: check linked site',
      contexts: ['link']
    });
  });
}

chrome.runtime.onInstalled.addListener(() => { scheduleAlarm(); createMenus(); });
chrome.runtime.onStartup.addListener(() => { scheduleAlarm(); createMenus(); });

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  const url = info.menuItemId === 'ab-scan-link' ? info.linkUrl : (tab && tab.url);
  if (!url || !/^https?:/.test(url)) return;
  await chrome.storage.local.set({ pendingBulkUrl: url });
  chrome.runtime.openOptionsPage();
});

async function fetchSignals(url) {
  const res = await fetch(url, { credentials: 'omit', redirect: 'follow' });
  const headers = {};
  res.headers.forEach((v, k) => { headers[k] = v; });
  const html = (await res.text()).slice(0, 900000);
  return { url: res.url || url, html, headers, scripts: [], links: [], metas: {}, cookies: '', globals: [], fonts: [] };
}

async function checkFollowed(notify) {
  const store = await chrome.storage.local.get(['followed', 'settings']);
  const followed = store.followed || [];
  const notificationsOn = !store.settings || store.settings.notifications !== false;
  let changedAny = false;
  for (const site of followed) {
    try {
      const signals = await fetchSignals(site.url);
      const techs = self.ABDetector.detect(signals).map(t => t.name);
      const before = new Set(site.techs || []);
      const after = new Set(techs);
      const added = techs.filter(t => !before.has(t));
      const removed = (site.techs || []).filter(t => !after.has(t));
      site.techs = techs;
      site.lastChecked = new Date().toISOString();
      delete site.lastError;
      if ((added.length || removed.length) && before.size) {
        changedAny = true;
        site.lastChange = { at: site.lastChecked, added, removed };
        if (notify && notificationsOn) {
          chrome.notifications.create('ab-change-' + Date.now(), {
            type: 'basic', iconUrl: 'icons/icon128.png',
            title: 'Tech changed: ' + new URL(site.url).hostname,
            message: [
              added.length ? 'Added: ' + added.join(', ') : '',
              removed.length ? 'Removed: ' + removed.join(', ') : ''
            ].filter(Boolean).join(' | ').slice(0, 240)
          });
        }
      }
    } catch (e) {
      site.lastError = String(e && e.message || e);
    }
  }
  await chrome.storage.local.set({ followed });
  return { followed, changedAny };
}

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM) checkFollowed(true);
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.settings) scheduleAlarm();
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg && msg.type === 'check-followed-now') {
    checkFollowed(false).then(sendResponse).catch(e => sendResponse({ error: String(e) }));
    return true;
  }
  return false;
});
