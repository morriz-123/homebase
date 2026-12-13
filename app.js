'use strict';

// ---------- Settings & data (saved on this device) ----------
const ENGINES = {
  google: { name: 'Google', url: 'https://www.google.com/search?q=' },
  bing: { name: 'Bing', url: 'https://www.bing.com/search?q=' },
  duckduckgo: { name: 'DuckDuckGo', url: 'https://duckduckgo.com/?q=' },
  youtube: { name: 'YouTube', url: 'https://www.youtube.com/results?search_query=' },
  wikipedia: { name: 'Wikipedia', url: 'https://en.wikipedia.org/w/index.php?search=' },
};
const ACCENTS = ['#8b7cf6', '#3b82f6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899'];

const DEFAULT_SITES = [
  { name: 'Classroom', url: 'https://classroom.google.com' },
  { name: 'Drive', url: 'https://drive.google.com' },
  { name: 'Docs', url: 'https://docs.google.com' },
  { name: 'Gmail', url: 'https://mail.google.com' },
  { name: 'Calendar', url: 'https://calendar.google.com' },
  { name: 'Wikipedia', url: 'https://www.wikipedia.org' },
];

const store = {
  get(key, fallback) {
    try { const v = localStorage.getItem('hb.' + key); return v === null ? fallback : JSON.parse(v); }
    catch { return fallback; }
  },
  set(key, value) { localStorage.setItem('hb.' + key, JSON.stringify(value)); },
};

let settings = Object.assign(
  { appName: 'Homebase', userName: '', theme: 'dark', accent: ACCENTS[0], engine: 'google', keepHistory: true },
  store.get('settings', {})
);
let sites = store.get('sites', DEFAULT_SITES);
let history = store.get('history', []);

const $ = (id) => document.getElementById(id);

// ---------- Theme ----------
function applySettings() {
  const root = document.documentElement;
  const dark = settings.theme === 'dark' ||
    (settings.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  root.dataset.theme = dark ? 'dark' : 'light';
  root.style.setProperty('--accent', settings.accent);
  $('appName').textContent = settings.appName || 'Homebase';
  document.title = settings.appName || 'Homebase';
  document.querySelector('meta[name="theme-color"]').content = dark ? '#17151f' : '#f6f5fa';
  updateGreeting();
}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applySettings);

// ---------- Clock & greeting ----------
function updateClock() {
  $('time').textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}
function updateGreeting() {
  const h = new Date().getHours();
  const part = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  const date = new Date().toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' });
  $('greeting').textContent = `${part}${settings.userName ? ', ' + settings.userName : ''} · ${date}`;
}
updateClock();
setInterval(() => { updateClock(); updateGreeting(); }, 15000);

// ---------- Opening things (always in a normal browser tab) ----------
function toUrl(text) {
  const t = text.trim();
  if (/^https?:\/\//i.test(t)) return t;
  // Looks like a web address: no spaces, has a dot (example.com) or is localhost
  if (!/\s/.test(t) && (/^[^.\s]+(\.[^.\s]+)+(\/.*)?$/.test(t) || /^localhost(:\d+)?(\/.*)?$/i.test(t))) {
    return 'https://' + t;
  }
  return null;
}

function openInBrowser(url, entry) {
  if (settings.keepHistory && entry) {
    history = [{ ...entry, time: Date.now() }, ...history.filter((h) => h.url !== url)].slice(0, 25);
    store.set('history', history);
    renderHistory();
  }
  window.open(url, '_blank', 'noopener');
}

$('searchForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const text = $('q').value.trim();
  if (!text) return;
  const url = toUrl(text);
  if (url) {
    openInBrowser(url, { kind: 'site', label: text, url });
  } else {
    const engine = ENGINES[settings.engine] || ENGINES.google;
    const searchUrl = engine.url + encodeURIComponent(text);
    openInBrowser(searchUrl, { kind: 'search', label: text, url: searchUrl });
  }
  $('q').value = '';
});

// Search engine picker
for (const [id, eng] of Object.entries(ENGINES)) {
  $('engine').add(new Option(eng.name, id));
}
$('engine').value = settings.engine;
$('engine').addEventListener('change', () => {
  settings.engine = $('engine').value;
  store.set('settings', settings);
  $('q').focus();
});

// ---------- Speed dial ----------
function hostOf(url) {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; }
}

function renderDial() {
  const dial = $('dial');
  dial.innerHTML = '';
  if (!sites.length) {
    dial.innerHTML = '<p class="empty">No sites yet. Click “+ Add site” to pin one.</p>';
    return;
  }
  sites.forEach((site, i) => {
    const a = document.createElement('a');
    a.className = 'tile';
    a.href = site.url;
    a.target = '_blank';
    a.rel = 'noopener';
    a.addEventListener('click', (e) => {
      e.preventDefault();
      openInBrowser(site.url, { kind: 'site', label: site.name, url: site.url });
    });

    const ico = document.createElement('span');
    ico.className = 'ico';
    const letter = (site.name || hostOf(site.url) || '?').charAt(0).toUpperCase();
    const img = new Image();
    img.alt = '';
    img.src = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(hostOf(site.url))}&sz=64`;
    img.onerror = () => { ico.textContent = letter; ico.style.color = settings.accent; };
    ico.append(img);

    const label = document.createElement('span');
    label.className = 'label';
    label.textContent = site.name;

    const edit = document.createElement('button');
    edit.className = 'edit';
    edit.type = 'button';
    edit.title = 'Edit';
    edit.setAttribute('aria-label', `Edit ${site.name}`);
    edit.textContent = '✎';
    edit.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); openSiteDialog(i); });

    a.append(ico, label, edit);
    dial.append(a);
  });
}

let editingIndex = -1;
function openSiteDialog(index = -1) {
  editingIndex = index;
  const site = sites[index];
  $('siteDialogTitle').textContent = site ? 'Edit site' : 'Add site';
  $('siteName').value = site ? site.name : '';
  $('siteUrl').value = site ? site.url : '';
  $('deleteSite').hidden = !site;
  $('siteDialog').showModal();
}
$('addSite').addEventListener('click', () => openSiteDialog());

$('siteForm').addEventListener('submit', (e) => {
  const url = toUrl($('siteUrl').value);
  if (!url) {
    e.preventDefault();
    $('siteUrl').setCustomValidity('Enter a web address, like example.com');
    $('siteUrl').reportValidity();
    return;
  }
  const entry = { name: $('siteName').value.trim(), url };
  if (editingIndex >= 0) sites[editingIndex] = entry; else sites.push(entry);
  store.set('sites', sites);
  renderDial();
});
$('siteUrl').addEventListener('input', () => $('siteUrl').setCustomValidity(''));
$('deleteSite').addEventListener('click', () => {
  sites.splice(editingIndex, 1);
  store.set('sites', sites);
  renderDial();
  $('siteDialog').close();
});

// ---------- Recent ----------
function timeAgo(t) {
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return Math.round(s / 60) + 'm ago';
  if (s < 86400) return Math.round(s / 3600) + 'h ago';
  return Math.round(s / 86400) + 'd ago';
}
function renderHistory() {
  const list = $('history');
  list.innerHTML = '';
  const section = list.closest('section');
  section.hidden = !settings.keepHistory || !history.length;
  history.slice(0, 8).forEach((h) => {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = h.url;
    a.target = '_blank';
    a.rel = 'noopener';
    a.addEventListener('click', (e) => { e.preventDefault(); openInBrowser(h.url, h); });
    const kind = document.createElement('span'); kind.className = 'kind'; kind.textContent = h.kind === 'search' ? 'Search' : 'Site';
    const what = document.createElement('span'); what.className = 'what'; what.textContent = h.label;
    const when = document.createElement('span'); when.className = 'when'; when.textContent = timeAgo(h.time);
    a.append(kind, what, when);
    li.append(a);
    list.append(li);
  });
}
$('clearHistory').addEventListener('click', () => {
  history = [];
  store.set('history', history);
  renderHistory();
});

// ---------- Settings dialog ----------
function renderSwatches() {
  const box = $('accentPicker');
  box.innerHTML = '';
  ACCENTS.forEach((c) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.style.background = c;
    b.setAttribute('aria-label', 'Accent ' + c);
    b.setAttribute('aria-pressed', String(c === settings.accent));
    b.addEventListener('click', () => {
      settings.accent = c;
      store.set('settings', settings);
      applySettings();
      renderSwatches();
    });
    box.append(b);
  });
}
$('settingsBtn').addEventListener('click', () => {
  $('setAppName').value = settings.appName;
  $('setUserName').value = settings.userName;
  $('setTheme').value = settings.theme;
  $('setHistory').checked = settings.keepHistory;
  renderSwatches();
  $('settingsDialog').showModal();
});
function saveSettingsFromForm() {
  settings.appName = $('setAppName').value.trim() || 'Homebase';
  settings.userName = $('setUserName').value.trim();
  settings.theme = $('setTheme').value;
  settings.keepHistory = $('setHistory').checked;
  if (!settings.keepHistory) { history = []; store.set('history', history); }
  store.set('settings', settings);
  applySettings();
  renderHistory();
}
['setAppName', 'setUserName', 'setTheme', 'setHistory'].forEach((id) =>
  $(id).addEventListener('change', saveSettingsFromForm));
$('settingsForm').addEventListener('submit', saveSettingsFromForm);
$('resetAll').addEventListener('click', () => {
  if (!confirm('Reset all settings, sites and history on this device?')) return;
  Object.keys(localStorage).filter((k) => k.startsWith('hb.')).forEach((k) => localStorage.removeItem(k));
  location.reload();
});

// Close buttons and clicking the dark backdrop close dialogs
document.querySelectorAll('[data-close]').forEach((b) =>
  b.addEventListener('click', () => b.closest('dialog').close()));
document.querySelectorAll('dialog').forEach((d) =>
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); }));

// Press "/" anywhere to jump to the search box
document.addEventListener('keydown', (e) => {
  if (e.key === '/' && !e.target.closest('input, select, textarea, dialog')) {
    e.preventDefault();
    $('q').focus();
  }
});

// ---------- Install as an app ----------
// The button always shows in a normal tab. If Chrome offers a one-click
// install, use it; otherwise show a short guide to Chrome's menu.
let installEvent = null;
const isInstalled = () =>
  matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: window-controls-overlay)').matches;
$('installBtn').hidden = isInstalled();
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installEvent = e;
});
$('installBtn').addEventListener('click', async () => {
  if (installEvent) {
    installEvent.prompt();
    const { outcome } = await installEvent.userChoice;
    installEvent = null;
    if (outcome === 'accepted') $('installBtn').hidden = true;
  } else {
    $('installDialog').showModal();
  }
});
window.addEventListener('appinstalled', () => { $('installBtn').hidden = true; });

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js'));
}

// ---------- Start ----------
applySettings();
renderDial();
renderHistory();
