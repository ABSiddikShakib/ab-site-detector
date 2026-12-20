'use strict';
const $ = (id) => document.getElementById(id);
let bulkRows = [];

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function normalizeUrl(raw) {
  const u = String(raw || '').trim();
  if (!u) return null;
  return /^https?:\/\//i.test(u) ? u : 'https://' + u;
}
function csvCell(v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }
function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  URL.revokeObjectURL(a.href);
}

async function checkUrl(url) {
  const res = await fetch(url, { credentials: 'omit', redirect: 'follow' });
  const headers = {};
  res.headers.forEach((v, k) => { headers[k] = v; });
  const html = (await res.text()).slice(0, 900000);
  const gen = (html.match(/<meta[^>]+name=["']generator["'][^>]+content=["']([^"']+)/i) || [])[1] || '';
  const techs = ABDetector.detect({
    url: res.url || url, html, headers, scripts: [], links: [],
    metas: { generator: gen }, cookies: '', globals: [], fonts: []
  });
  return { url: res.url || url, techs };
}

/* ---------- Bulk ---------- */
$('run').addEventListener('click', async () => {
  const urls = $('urls').value.split('\n').map(normalizeUrl).filter(Boolean).slice(0, 50);
  if (!urls.length) { $('status').textContent = 'Paste at least one URL.'; return; }
  bulkRows = [];
  $('bulk-results').innerHTML = '';
  for (let i = 0; i < urls.length; i++) {
    $('status').textContent = 'Checking ' + (i + 1) + ' / ' + urls.length + '…';
    try { bulkRows.push(await checkUrl(urls[i])); }
    catch (e) { bulkRows.push({ url: urls[i], error: String(e.message || e), techs: [] }); }
    renderBulk();
  }
  $('status').textContent = 'Done: ' + bulkRows.length + ' site(s).';
});
$('tech-filter').addEventListener('input', renderBulk);

function filteredBulk() {
  const q = $('tech-filter').value.trim().toLowerCase();
  if (!q) return bulkRows;
  return bulkRows.filter((r) => r.techs.some((t) => t.name.toLowerCase().includes(q)));
}
function renderBulk() {
  const rows = filteredBulk();
  if (!bulkRows.length) { $('bulk-results').innerHTML = ''; return; }
  let html = '<p class="muted">Showing ' + rows.length + ' of ' + bulkRows.length + ' site(s).</p>' +
    '<table><tr><th>Site</th><th>Technologies found</th></tr>';
  for (const row of rows) {
    const cell = row.error
      ? '<span class="muted">Could not load: ' + escapeHtml(row.error) + '</span>'
      : row.techs.map((t) => escapeHtml(t.name) + (t.version ? ' v' + escapeHtml(t.version) : '')).join(', ') ||
        '<span class="muted">None detected</span>';
    html += '<tr><td>' + escapeHtml(row.url) + '</td><td>' + cell + '</td></tr>';
  }
  $('bulk-results').innerHTML = html + '</table>';
}

$('csv').addEventListener('click', () => {
  if (!bulkRows.length) { $('status').textContent = 'Run a bulk check first.'; return; }
  const lines = ['url,category,technology,version,confidence,evidence'];
  for (const row of filteredBulk()) {
    if (!row.techs.length) lines.push([row.url, '', row.error || 'None detected', '', '', ''].map(csvCell).join(','));
    for (const t of row.techs) lines.push([row.url, t.category, t.name, t.version || '', t.confidence, t.evidence].map(csvCell).join(','));
  }
  download(new Blob([lines.join('\n')], { type: 'text/csv' }), 'ab-site-detector-bulk.csv');
});

/* ---------- Prospects ---------- */
async function getProspects() {
  const { prospects = [] } = await chrome.storage.local.get(['prospects']);
  return prospects;
}
$('save-prospects').addEventListener('click', async () => {
  if (!bulkRows.length) { $('status').textContent = 'Run a bulk check first.'; return; }
  const existing = await getProspects();
  const byUrl = new Map(existing.map((p) => [p.url, p]));
  for (const row of bulkRows) {
    const prev = byUrl.get(row.url);
    byUrl.set(row.url, {
      url: row.url, techs: row.techs.map((t) => t.name),
      status: prev ? prev.status : 'New', notes: prev ? prev.notes : '',
      addedAt: prev ? prev.addedAt : new Date().toISOString()
    });
  }
  await chrome.storage.local.set({ prospects: Array.from(byUrl.values()) });
  $('prospect-status').textContent = 'Saved. Total prospects: ' + byUrl.size;
  renderProspects();
});

async function renderProspects() {
  const prospects = await getProspects();
  if (!prospects.length) {
    $('prospects').innerHTML = '<p class="muted">No prospects yet. Run a bulk check, then “Save results as prospects”.</p>';
    return;
  }
  const statuses = ['New', 'Contacted', 'Replied', 'Client', 'Not a fit'];
  let html = '<table><tr><th>Site</th><th>Technologies</th><th>Status</th><th>Notes</th><th></th></tr>';
  prospects.forEach((p, i) => {
    html += '<tr><td>' + escapeHtml(p.url) + '</td><td>' + escapeHtml((p.techs || []).join(', ')) + '</td>' +
      '<td><select data-status="' + i + '">' + statuses.map((s) =>
        '<option' + (s === p.status ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></td>' +
      '<td><input data-notes="' + i + '" type="text" value="' + escapeHtml(p.notes || '') + '" placeholder="Note…"></td>' +
      '<td><button data-del-prospect="' + i + '" type="button">Remove</button></td></tr>';
  });
  $('prospects').innerHTML = html + '</table>';
  const save = async (mutate) => {
    const list = await getProspects();
    mutate(list);
    await chrome.storage.local.set({ prospects: list });
  };
  $('prospects').querySelectorAll('[data-status]').forEach((el) =>
    el.addEventListener('change', () => save((l) => { l[Number(el.dataset.status)].status = el.value; })));
  $('prospects').querySelectorAll('[data-notes]').forEach((el) =>
    el.addEventListener('change', () => save((l) => { l[Number(el.dataset.notes)].notes = el.value; })));
  $('prospects').querySelectorAll('[data-del-prospect]').forEach((el) =>
    el.addEventListener('click', async () => {
      await save((l) => l.splice(Number(el.dataset.delProspect), 1));
      renderProspects();
    }));
}
$('prospects-csv').addEventListener('click', async () => {
  const prospects = await getProspects();
  if (!prospects.length) { $('prospect-status').textContent = 'No prospects to export.'; return; }
  const lines = ['url,status,notes,technologies,added_at'];
  for (const p of prospects) {
    lines.push([p.url, p.status, p.notes, (p.techs || []).join('; '), p.addedAt].map(csvCell).join(','));
  }
  download(new Blob([lines.join('\n')], { type: 'text/csv' }), 'ab-site-detector-prospects.csv');
});

/* ---------- Compare ---------- */
$('compare-run').addEventListener('click', async () => {
  const a = normalizeUrl($('compare-a').value), b = normalizeUrl($('compare-b').value);
  if (!a || !b) { $('compare-status').textContent = 'Enter both sites.'; return; }
  $('compare-status').textContent = 'Checking both…';
  try {
    const [ra, rb] = await Promise.all([checkUrl(a), checkUrl(b)]);
    const namesA = new Map(ra.techs.map((t) => [t.name, t]));
    const namesB = new Map(rb.techs.map((t) => [t.name, t]));
    const all = Array.from(new Set([...namesA.keys(), ...namesB.keys()])).sort();
    let html = '<table><tr><th>Technology</th><th>' + escapeHtml(new URL(ra.url).hostname) +
      '</th><th>' + escapeHtml(new URL(rb.url).hostname) + '</th></tr>';
    for (const name of all) {
      const ta = namesA.get(name), tb = namesB.get(name);
      html += '<tr><td><b>' + escapeHtml(name) + '</b><br><span class="muted">' +
        escapeHtml((ta || tb).category) + '</span></td><td>' + (ta ? '✅' + (ta.version ? ' v' + escapeHtml(ta.version) : '') : '—') +
        '</td><td>' + (tb ? '✅' + (tb.version ? ' v' + escapeHtml(tb.version) : '') : '—') + '</td></tr>';
    }
    $('compare-results').innerHTML = html + '</table>';
    $('compare-status').textContent = 'Done.';
  } catch (e) {
    $('compare-status').textContent = 'Failed: ' + (e.message || e);
  }
});

/* ---------- DNS / email domain ---------- */
async function doh(name, type) {
  const res = await fetch('https://cloudflare-dns.com/dns-query?name=' +
    encodeURIComponent(name) + '&type=' + type, { headers: { accept: 'application/dns-json' } });
  if (!res.ok) throw new Error('DNS lookup failed (' + res.status + ')');
  const data = await res.json();
  return (data.Answer || []).map((a) => a.data);
}
$('dns-run').addEventListener('click', async () => {
  const raw = $('dns-input').value.trim().toLowerCase();
  if (!raw) { $('dns-status').textContent = 'Type a domain or email.'; return; }
  const isEmail = raw.includes('@');
  const domain = (isEmail ? raw.split('@').pop() : raw.replace(/^https?:\/\//, '').split('/')[0]).trim();
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) { $('dns-status').textContent = 'That does not look like a valid domain.'; return; }
  $('dns-status').textContent = 'Looking up ' + domain + '…';
  try {
    const types = ['A', 'AAAA', 'MX', 'TXT', 'NS'];
    const results = await Promise.all(types.map((t) => doh(domain, t).catch(() => [])));
    let html = '';
    if (isEmail) {
      const mx = results[2];
      html += '<p>' + (mx.length
        ? '✅ <b>' + escapeHtml(domain) + '</b> has MX records, so the domain can receive email. The mailbox itself is not verified.'
        : '❌ <b>' + escapeHtml(domain) + '</b> has no MX records, so email to this domain will likely bounce.') + '</p>';
    }
    html += '<table><tr><th>Record</th><th>Value</th></tr>';
    types.forEach((t, i) => {
      html += '<tr><td><b>' + t + '</b></td><td>' +
        (results[i].length ? results[i].map(escapeHtml).join('<br>') : '<span class="muted">None</span>') + '</td></tr>';
    });
    $('dns-results').innerHTML = html + '</table>';
    $('dns-status').textContent = 'Done.';
  } catch (e) {
    $('dns-status').textContent = 'Failed: ' + (e.message || e);
  }
});

/* ---------- Followed ---------- */
async function renderFollowed() {
  const { followed = [] } = await chrome.storage.local.get(['followed']);
  if (!followed.length) {
    $('followed').innerHTML = '<p class="muted">No followed sites yet. Open a site, click the extension, then “Follow site”.</p>';
    return;
  }
  let html = '<table><tr><th>Site</th><th>Technologies</th><th>Last checked</th><th>Last change</th><th></th></tr>';
  followed.forEach((s, i) => {
    const change = s.lastChange
      ? [s.lastChange.added && s.lastChange.added.length ? 'Added: ' + s.lastChange.added.join(', ') : '',
         s.lastChange.removed && s.lastChange.removed.length ? 'Removed: ' + s.lastChange.removed.join(', ') : '']
          .filter(Boolean).join(' | ')
      : '-';
    html += '<tr><td>' + escapeHtml(s.url) + '</td><td>' + escapeHtml((s.techs || []).join(', ')) +
      '</td><td>' + escapeHtml(s.lastChecked ? new Date(s.lastChecked).toLocaleString() : '-') +
      (s.lastError ? '<br><span class="muted">' + escapeHtml(s.lastError) + '</span>' : '') +
      '</td><td>' + escapeHtml(change) + '</td><td><button data-remove="' + i + '" type="button">Remove</button></td></tr>';
  });
  $('followed').innerHTML = html + '</table>';
  $('followed').querySelectorAll('[data-remove]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const store = await chrome.storage.local.get(['followed']);
      const next = (store.followed || []).filter((_, i) => i !== Number(btn.dataset.remove));
      await chrome.storage.local.set({ followed: next });
      renderFollowed();
    });
  });
}
$('check-now').addEventListener('click', async () => {
  $('follow-status').textContent = 'Checking…';
  const res = await chrome.runtime.sendMessage({ type: 'check-followed-now' });
  $('follow-status').textContent = res && res.error ? 'Failed: ' + res.error : 'Done.';
  renderFollowed();
});

/* ---------- Rule browser ---------- */
function renderRules() {
  const q = $('rule-filter').value.trim().toLowerCase();
  const rules = (ABDetector.RULES || []).filter((r) =>
    !q || r.name.toLowerCase().includes(q) || r.category.toLowerCase().includes(q));
  $('rule-count').textContent = 'This build ships ' + ABDetector.ruleCount +
    ' table rules plus built-in WordPress theme/plugin, font, header and generator detection. Showing ' + rules.length + '.';
  $('rules').innerHTML = '<table><tr><th>Technology</th><th>Category</th></tr>' +
    rules.slice(0, 300).map((r) => '<tr><td>' + escapeHtml(r.name) + '</td><td>' + escapeHtml(r.category) + '</td></tr>').join('') +
    '</table>';
}
$('rule-filter').addEventListener('input', renderRules);

/* ---------- Settings ---------- */
async function loadSettings() {
  const { settings = {} } = await chrome.storage.local.get(['settings']);
  $('set-interval').value = String(settings.intervalHours || 6);
  $('set-confidence').value = settings.minConfidence || 0;
  $('set-webhook').value = settings.webhookUrl || '';
  $('set-notifications').checked = settings.notifications !== false;
}
$('save-settings').addEventListener('click', async () => {
  const webhookUrl = $('set-webhook').value.trim();
  if (webhookUrl && !/^https?:\/\//i.test(webhookUrl)) {
    $('settings-status').textContent = 'Webhook must start with http:// or https://';
    return;
  }
  await chrome.storage.local.set({
    settings: {
      intervalHours: Number($('set-interval').value),
      minConfidence: Math.min(100, Math.max(0, Number($('set-confidence').value) || 0)),
      webhookUrl,
      notifications: $('set-notifications').checked
    }
  });
  $('settings-status').textContent = 'Saved ✓';
});

/* ---------- History ---------- */
async function renderHistory() {
  const { history = [] } = await chrome.storage.local.get(['history']);
  if (!history.length) { $('history').innerHTML = '<p class="muted">No scans yet.</p>'; return; }
  let html = '<table><tr><th>Site</th><th>When</th><th>Technologies</th></tr>';
  for (const h of history) {
    html += '<tr><td>' + escapeHtml(h.url) + '</td><td>' + escapeHtml(new Date(h.at).toLocaleString()) +
      '</td><td>' + escapeHtml((h.techs || []).join(', ')) + '</td></tr>';
  }
  $('history').innerHTML = html + '</table>';
}
$('clear-history').addEventListener('click', async () => {
  await chrome.storage.local.set({ history: [] });
  renderHistory();
});

/* ---------- Init (incl. right-click menu handoff) ---------- */
(async () => {
  const { pendingBulkUrl } = await chrome.storage.local.get(['pendingBulkUrl']);
  if (pendingBulkUrl) {
    $('urls').value = pendingBulkUrl;
    await chrome.storage.local.remove(['pendingBulkUrl']);
    $('run').click();
  }
  renderProspects();
  renderFollowed();
  renderRules();
  loadSettings();
  renderHistory();
})();
