'use strict';

let current = { url: '', title: '', techs: [], siteInfo: {}, security: [], contacts: {} };
let settings = { minConfidence: 0, webhookUrl: '', notifications: true, intervalHours: 6 };
const $ = (id) => document.getElementById(id);

/* Runs in the page (MAIN world) so page globals are visible. Self-contained. */
function collectSignals() {
  const wantedGlobals = ['React', '__REACT_DEVTOOLS_GLOBAL_HOOK__', '__NEXT_DATA__', 'Next',
    '__VUE__', 'Vue', 'jQuery', 'Shopify', 'wp', 'elementorFrontend', 'dataLayer', 'gtag', 'fbq'];
  const globals = wantedGlobals.filter((g) => { try { return typeof window[g] !== 'undefined'; } catch (e) { return false; } });
  const metas = {};
  document.querySelectorAll('meta[name],meta[property]').forEach((el) => {
    const key = (el.getAttribute('name') || el.getAttribute('property') || '').toLowerCase();
    if (key) metas[key] = el.getAttribute('content') || '';
  });
  const fonts = [];
  ['body', 'h1', 'h2', 'p', 'a', 'button'].forEach((sel) => {
    const el = document.querySelector(sel);
    if (el) fonts.push(getComputedStyle(el).fontFamily);
  });
  const anchors = Array.from(document.querySelectorAll('a[href]'));
  const emails = new Set(), phones = new Set(), socials = new Set(), subdomains = new Set();
  const socialHosts = ['facebook.com', 'instagram.com', 'linkedin.com', 'x.com', 'twitter.com',
    'youtube.com', 'tiktok.com', 'pinterest.com', 'github.com', 'dribbble.com', 'behance.net'];
  anchors.forEach((a) => {
    const href = a.href || '';
    if (href.startsWith('mailto:')) emails.add(href.slice(7).split('?')[0].toLowerCase());
    if (href.startsWith('tel:')) phones.add(href.slice(4));
    try {
      const u = new URL(href);
      if (socialHosts.some((h) => u.hostname === h || u.hostname.endsWith('.' + h))) socials.add(href.split('?')[0]);
      const root = location.hostname.split('.').slice(-2).join('.');
      if (u.hostname !== location.hostname && u.hostname.endsWith('.' + root)) subdomains.add(u.hostname);
    } catch (e) {}
  });
  const bodyText = (document.body && document.body.innerText || '').slice(0, 200000);
  (bodyText.match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi) || [])
    .slice(0, 20).forEach((e) => emails.add(e.toLowerCase()));
  let organization = null;
  document.querySelectorAll('script[type="application/ld+json"]').forEach((s) => {
    if (organization) return;
    try {
      const data = JSON.parse(s.textContent);
      const items = Array.isArray(data) ? data : (data['@graph'] || [data]);
      const org = items.find((i) => i && /Organization|LocalBusiness|Corporation/.test(String(i['@type'] || '')));
      if (org) organization = { name: org.name || '', email: org.email || '', telephone: org.telephone || '',
        url: org.url || '', sameAs: Array.isArray(org.sameAs) ? org.sameAs.slice(0, 8) : [] };
    } catch (e) {}
  });
  const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  const linkHref = (rel) => {
    const el = document.querySelector('link[rel~="' + rel + '"]');
    return el ? el.href : '';
  };
  return {
    url: location.href, title: document.title,
    html: document.documentElement.outerHTML.slice(0, 900000),
    scripts: Array.from(document.scripts).map((s) => s.src).filter(Boolean),
    links: Array.from(document.querySelectorAll('link[href]')).map((l) => l.href),
    metas, cookies: document.cookie || '', globals, fonts,
    siteInfo: {
      domain: location.hostname, https: location.protocol === 'https:',
      language: document.documentElement.lang || '', charset: document.characterSet || '',
      description: metas.description || '', canonical: linkHref('canonical'),
      robots: metas.robots || '', viewport: metas.viewport ? 'Yes (responsive)' : 'Missing',
      favicon: linkHref('icon') || linkHref('shortcut'),
      rss: (document.querySelector('link[type="application/rss+xml"]') || {}).href || '',
      ogTitle: metas['og:title'] || '', ogImage: metas['og:image'] || '',
      scriptCount: document.scripts.length,
      styleCount: document.querySelectorAll('link[rel~="stylesheet"],style').length,
      imageCount: document.images.length, linkCount: anchors.length,
      domNodes: document.getElementsByTagName('*').length,
      htmlSizeKB: Math.round(document.documentElement.outerHTML.length / 1024),
      loadTimeMs: nav ? Math.round(nav.loadEventEnd || nav.responseEnd || 0) : 0,
      cookieNames: document.cookie ? document.cookie.split(';').map((c) => c.split('=')[0].trim()).filter(Boolean).slice(0, 20) : [],
      localStorageKeys: (() => { try { return localStorage.length; } catch (e) { return 0; } })(),
      subdomains: Array.from(subdomains).slice(0, 20)
    },
    contacts: {
      emails: Array.from(emails).slice(0, 10), phones: Array.from(phones).slice(0, 5),
      socials: Array.from(socials).slice(0, 10), organization
    }
  };
}

async function fetchHeaders(url) {
  try {
    const res = await fetch(url, { credentials: 'omit', redirect: 'follow' });
    const headers = {};
    res.headers.forEach((v, k) => { headers[k] = v; });
    if (res.body) { try { await res.body.cancel(); } catch (e) {} }
    return headers;
  } catch (e) { return {}; }
}

function securityChecks(headers) {
  const has = (k) => !!headers[k];
  const checks = [
    ['HTTPS', current.siteInfo.https],
    ['HSTS (Strict-Transport-Security)', has('strict-transport-security')],
    ['Content-Security-Policy', has('content-security-policy')],
    ['Clickjacking protection (X-Frame-Options / frame-ancestors)',
      has('x-frame-options') || /frame-ancestors/.test(headers['content-security-policy'] || '')],
    ['X-Content-Type-Options: nosniff', /nosniff/.test(headers['x-content-type-options'] || '')],
    ['Referrer-Policy', has('referrer-policy')],
    ['Permissions-Policy', has('permissions-policy')]
  ].map(([name, ok]) => ({ name, ok: !!ok }));
  const score = checks.filter((c) => c.ok).length;
  const grade = ['F', 'F', 'E', 'D', 'C', 'B', 'A', 'A+'][score] || 'F';
  return { checks, score, total: checks.length, grade };
}

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function render(filterText) {
  const q = (filterText || '').toLowerCase();
  const visible = current.techs.filter((t) => t.confidence >= (settings.minConfidence || 0));
  const techs = visible.filter((t) =>
    !q || t.name.toLowerCase().includes(q) || t.category.toLowerCase().includes(q));
  $('count').textContent = current.techs.length ? current.techs.length + ' found' : '';
  let html = '';
  if (!techs.length) {
    html += '<p class="muted">No known technology detected on this page.</p>';
  } else {
    let lastCat = '';
    for (const t of techs) {
      if (t.category !== lastCat) { html += '<h2>' + escapeHtml(t.category) + '</h2>'; lastCat = t.category; }
      html += '<div class="tech"><span class="avatar">' + escapeHtml(t.name.slice(0, 1).toUpperCase()) + '</span>' +
        '<div class="tech-main"><b>' + escapeHtml(t.name) + (t.version ? ' <span class="ver">v' + escapeHtml(t.version) + '</span>' : '') +
        '</b><small>' + escapeHtml(t.evidence || '') + '</small></div><span class="conf">' + t.confidence + '%</span></div>';
    }
  }
  if (!q) html += renderExtras();
  $('results').innerHTML = html;
}

function infoRow(label, value) {
  if (value === '' || value == null || (Array.isArray(value) && !value.length)) return '';
  const v = Array.isArray(value) ? value.join(', ') : value;
  return '<div class="info"><span>' + escapeHtml(label) + '</span><b>' + escapeHtml(v) + '</b></div>';
}

function renderExtras() {
  const s = current.siteInfo || {}, c = current.contacts || {}, sec = current.security || {};
  let html = '<h2>Site info</h2>';
  html += infoRow('Domain', s.domain) + infoRow('Language', s.language) + infoRow('Charset', s.charset) +
    infoRow('Viewport', s.viewport) + infoRow('Robots meta', s.robots) + infoRow('Canonical', s.canonical) +
    infoRow('Description', s.description) +
    infoRow('Scripts / Styles / Images', [s.scriptCount, s.styleCount, s.imageCount].join(' / ')) +
    infoRow('DOM nodes', s.domNodes) + infoRow('HTML size', s.htmlSizeKB ? s.htmlSizeKB + ' KB' : '') +
    infoRow('Load time', s.loadTimeMs ? s.loadTimeMs + ' ms' : '') +
    infoRow('Cookies (names)', s.cookieNames) + infoRow('Subdomains linked', s.subdomains);
  if (sec.checks) {
    html += '<h2>Security headers — grade ' + escapeHtml(sec.grade) + ' (' + sec.score + '/' + sec.total + ')</h2>';
    html += sec.checks.map((ch) =>
      '<div class="info"><span>' + (ch.ok ? '✅' : '❌') + ' ' + escapeHtml(ch.name) + '</span></div>').join('');
  }
  const org = c.organization;
  if ((c.emails && c.emails.length) || (c.phones && c.phones.length) || (c.socials && c.socials.length) || org) {
    html += '<h2>Public contacts on page</h2>';
    if (org) html += infoRow('Organization (schema)', org.name) + infoRow('Org email', org.email) + infoRow('Org phone', org.telephone);
    html += infoRow('Emails', c.emails) + infoRow('Phones', c.phones) + infoRow('Social profiles', c.socials);
  }
  return html;
}

async function refreshFollowButton() {
  const { followed = [] } = await chrome.storage.local.get(['followed']);
  const isFollowing = followed.some((s) => s.url === current.url);
  $('follow').textContent = isFollowing ? '♥ Following' : '♥ Follow site';
  $('follow').classList.toggle('active', isFollowing);
}

async function saveHistoryAndLast() {
  const { history = [] } = await chrome.storage.local.get(['history']);
  const entry = { url: current.url, title: current.title, at: new Date().toISOString(), techs: current.techs.map((t) => t.name) };
  const next = [entry, ...history.filter((h) => h.url !== current.url)].slice(0, 100);
  await chrome.storage.local.set({ history: next, lastScan: { ...current, at: entry.at } });
}

async function scan() {
  $('results').innerHTML = '<p class="muted">Reading this page…</p>';
  try {
    const stored = await chrome.storage.local.get(['settings']);
    settings = { ...settings, ...(stored.settings || {}) };
    $('webhook').style.display = settings.webhookUrl ? '' : 'none';
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !/^https?:/.test(tab.url || '')) {
      $('domain').textContent = 'Open a normal website first';
      $('results').innerHTML = '<div class="error">This page cannot be scanned (browser/internal page). Open any http/https website and click again.</div>';
      return;
    }
    $('domain').textContent = new URL(tab.url).hostname;
    const [injected] = await chrome.scripting.executeScript({
      target: { tabId: tab.id }, world: 'MAIN', func: collectSignals
    });
    const signals = injected.result;
    signals.headers = await fetchHeaders(tab.url);
    current = {
      url: tab.url, title: signals.title || tab.title || '',
      techs: ABDetector.detect(signals),
      siteInfo: signals.siteInfo || {}, contacts: signals.contacts || {}
    };
    current.security = securityChecks(signals.headers);
    render($('filter').value);
    try {
      await chrome.action.setBadgeText({ tabId: tab.id, text: String(current.techs.length || '') });
      await chrome.action.setBadgeBackgroundColor({ tabId: tab.id, color: '#111111' });
    } catch (e) {}
    await saveHistoryAndLast();
    await refreshFollowButton();
  } catch (e) {
    $('results').innerHTML = '<div class="error">Scan failed: ' + escapeHtml(e.message || e) + '</div>';
  }
}

$('filter').addEventListener('input', (e) => render(e.target.value));
$('rescan').addEventListener('click', scan);
$('bulk').addEventListener('click', () => chrome.runtime.openOptionsPage());
$('report').addEventListener('click', () => chrome.tabs.create({ url: chrome.runtime.getURL('report.html') }));
$('copy').addEventListener('click', async () => {
  const text = current.url + '\n' + current.techs.map((t) =>
    t.category + ': ' + t.name + (t.version ? ' v' + t.version : '') + ' (' + t.confidence + '%)').join('\n');
  await navigator.clipboard.writeText(text);
  $('copy').textContent = 'Copied ✓';
  setTimeout(() => { $('copy').textContent = 'Copy'; }, 1500);
});
$('export').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify({ ...current, exportedAt: new Date().toISOString() }, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'tech-' + new URL(current.url).hostname + '.json';
  a.click();
  URL.revokeObjectURL(a.href);
});
$('webhook').addEventListener('click', async () => {
  if (!settings.webhookUrl || !current.url) return;
  $('webhook').textContent = 'Sending…';
  try {
    const res = await fetch(settings.webhookUrl, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ source: 'AB Site Detector', ...current, sentAt: new Date().toISOString() })
    });
    $('webhook').textContent = res.ok ? 'Sent ✓' : 'Failed ' + res.status;
  } catch (e) { $('webhook').textContent = 'Failed'; }
  setTimeout(() => { $('webhook').textContent = 'Send to webhook'; }, 2000);
});
$('follow').addEventListener('click', async () => {
  if (!current.url) return;
  const { followed = [] } = await chrome.storage.local.get(['followed']);
  const exists = followed.some((s) => s.url === current.url);
  const next = exists
    ? followed.filter((s) => s.url !== current.url)
    : [...followed, { url: current.url, techs: current.techs.map((t) => t.name), lastChecked: new Date().toISOString() }];
  await chrome.storage.local.set({ followed: next });
  await refreshFollowButton();
});

scan();
