'use strict';

const $ = selector => document.querySelector(selector);
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[c]);
const normalized = value => String(value ?? '').toLocaleLowerCase('tr-TR')
  .normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
const currency = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 2 });
const money = value => currency.format(Number(value));

let categories = [], activeCategory = 'all', searchText = '', staticMode = false, modeReady = false;
let publicEmail = '', currentGroups = [];

const icons = {
  coffee: '<path d="M4 10h13v4a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 11h2a2 2 0 0 1 0 4h-2M7 3c-2 2 2 3 0 5m4-5c-2 2 2 3 0 5m4-5c-2 2 2 3 0 5"/>',
  cold: '<path d="m6 8 2 13h8l2-13zM5 8h14M14 8l3-6M9 12l3 2 3-2"/>',
  tea: '<path d="M5 9h13l-2 8a4 4 0 0 1-4 3h-1a4 4 0 0 1-4-3zM8 3c-2 2 2 3 0 5m4-5c-2 2 2 3 0 5"/>',
  cake: '<path d="m3 13 16-8 2 8-14 6zM3 13v4l4 4 14-6v-2M7 17l14-6"/>',
  food: '<path d="m3 14 9-9 9 8-14 7zM4 14l3 4 13-6M9 10l2 1m3-4 2 2"/>',
  all: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>'
};
function categoryKind(name) {
  const n = normalized(name);
  if (/tatli|pasta|cake|brownie|kek/.test(n)) return 'cake';
  if (/yiyecek|pizza|sandvic|tost|kruvasan/.test(n)) return 'food';
  if (/cay/.test(n)) return 'tea';
  if (/soguk|iced|frappe|limonata|cold/.test(n)) return 'cold';
  return 'coffee';
}
function icon(kind) {
  return '<svg viewBox="0 0 24 24" aria-hidden="true">' + icons[kind] + '</svg>';
}

// Original, locally rendered illustrations. No remote product photography is used.
function illustration(kind, index, name) {
  const palettes = {
    coffee: ['#E8C49B','#BE895E','#765038','#F4DEC0'],
    cold: ['#C4D7C0','#80A28A','#5D7966','#EFF2CE'],
    tea: ['#D9C996','#A99968','#776542','#F4E6B9'],
    cake: ['#E2BBB0','#BD8C80','#865A50','#F8DCD0'],
    food: ['#DCC398','#B79968','#805D39','#F4E2B8']
  };
  const p = palettes[kind], id = 'art-' + index;
  let shape = '';
  if (kind === 'coffee') {
    const dark = /espresso|americano|filtre|turk/.test(normalized(name));
    shape = '<ellipse cx="180" cy="143" rx="94" ry="17" fill="' + p[2] + '" opacity=".21"/>' +
      '<ellipse cx="176" cy="136" rx="87" ry="16" fill="url(#' + id + '-ceramic)" stroke="' + p[2] + '" stroke-opacity=".5"/>' +
      '<ellipse cx="176" cy="134" rx="70" ry="11" fill="none" stroke="' + p[1] + '" opacity=".65"/>' +
      '<path d="M224 74c27-12 40 1 36 18-3 15-18 22-38 19" fill="none" stroke="' + p[2] + '" stroke-width="11" opacity=".35"/>' +
      '<path d="M224 72c27-12 40 1 36 18-3 15-18 22-38 19" fill="none" stroke="url(#' + id + '-ceramic)" stroke-width="9"/>' +
      '<path d="M116 72h111l-10 43c-4 16-18 22-47 22-28 0-42-7-46-22z" fill="url(#' + id + '-ceramic)" stroke="' + p[2] + '" stroke-opacity=".45"/>' +
      '<ellipse cx="171" cy="72" rx="56" ry="15" fill="#F3E0B8" stroke="' + p[2] + '" stroke-opacity=".6"/>' +
      '<ellipse cx="171" cy="72" rx="49" ry="11.5" fill="url(#' + id + '-drink)"/>' +
      (dark ? '<path d="M142 73c18-8 40-8 57-1" fill="none" stroke="#D59961" stroke-width="2" opacity=".8"/>' :
      '<path d="M143 73c11-8 20-8 28 0 8-8 17-8 28 0-12 1-20 5-28 8-8-3-16-7-28-8z" fill="#F5DAB0"/>' +
      '<path d="M154 69c7-4 12-4 17 1 6-5 11-5 18-1-7 1-13 4-18 7-5-3-10-6-17-7z" fill="#F9E4BF"/>') +
      '<g fill="none" stroke="' + p[3] + '" stroke-width="2.4" stroke-linecap="round" opacity=".8"><path d="M148 51c-8-9 8-13 1-24m23 23c-8-9 8-13 1-24m23 25c-8-9 8-13 1-24"/></g>';
  } else if (kind === 'cold' || kind === 'tea') {
    const tea = kind === 'tea', glass = tea ?
      'M130 62c3 22 17 35 18 47 0 11-7 20-9 28 14 8 48 8 62 0-3-8-10-17-9-28 1-12 15-25 18-47z' :
      'M132 47l10 91c13 8 46 8 59 0l10-91z';
    shape = '<ellipse cx="172" cy="148" rx="60" ry="10" fill="' + p[2] + '" opacity=".2"/>' +
      (tea ? '' : '<path d="m183 52 12-32 16-8" fill="none" stroke="' + p[2] + '" stroke-width="4" stroke-linecap="round"/>') +
      '<path d="' + glass + '" fill="url(#' + id + '-drink)" stroke="#F5E7C7" stroke-width="3"/>' +
      '<ellipse cx="171" cy="' + (tea ? 62 : 47) + '" rx="' + (tea ? 40 : 40) + '" ry="9" fill="#DCA879" stroke="#F8E8C7" stroke-width="2"/>' +
      (tea ? '' : '<g fill="#F4EBD3" fill-opacity=".8" stroke="#FFF5DF" stroke-width="1"><rect x="141" y="42" width="18" height="14" rx="3" transform="rotate(-12 150 49)"/><rect x="164" y="41" width="19" height="15" rx="3" transform="rotate(10 173 49)"/><rect x="185" y="43" width="17" height="13" rx="3"/></g>') +
      '<path d="M143 64l7 63" fill="none" stroke="#FFF7E5" stroke-width="3" opacity=".48" stroke-linecap="round"/>';
  } else if (kind === 'cake') {
    shape = '<ellipse cx="177" cy="143" rx="94" ry="15" fill="' + p[2] + '" opacity=".22"/>' +
      '<path d="m105 99 93-40 53 28-94 45z" fill="#F3D5A8" stroke="#946B50"/>' +
      '<path d="m105 99 52 33 94-45v34l-94 33-52-26z" fill="#B77B55" stroke="#875D48"/>' +
      '<path d="m106 110 51 31 93-40v9l-93 40-51-30z" fill="#F1D2A5"/>' +
      '<path d="m105 98 93-41 53 29-94 43z" fill="url(#' + id + '-ceramic)" stroke="#AD795B"/>' +
      '<path d="M154 94c5-12 16-15 25-7 8-10 20-8 25 0-4 12-17 19-25 23-9-4-21-9-25-16z" fill="#A05243"/>' +
      '<path d="m177 86 3-8 5 8 8-3-5 8-10 2z" fill="#688653"/>';
  } else {
    shape = '<ellipse cx="176" cy="143" rx="97" ry="16" fill="' + p[2] + '" opacity=".2"/>' +
      '<path d="m89 108 83-49 100 42-83 41z" fill="#A16D3F" stroke="#785132" stroke-width="2"/>' +
      '<path d="m89 103 83-48 100 41-83 42z" fill="#E0A966" stroke="#96653A"/>' +
      '<path d="m90 98 83-47 99 40-83 42z" fill="#69834D"/>' +
      '<path d="m91 91 82-47 99 40-82 42z" fill="#E5B776" stroke="#A77C46" stroke-width="2"/>' +
      '<g stroke="#A2733E" stroke-width="3" stroke-linecap="round" opacity=".75"><path d="m113 91 64-37m-43 46 63-37m-41 46 63-37m-40 45 61-36"/></g>';
    if (/pizza/.test(normalized(name))) {
      shape = '<ellipse cx="179" cy="137" rx="94" ry="14" fill="' + p[2] + '" opacity=".2"/>' +
        '<ellipse cx="177" cy="97" rx="91" ry="43" fill="#AF7741" stroke="#80552C" stroke-width="2"/>' +
        '<ellipse cx="177" cy="92" rx="81" ry="35" fill="#E6BD72" stroke="#EBCB86" stroke-width="3"/>' +
        '<g fill="#B76C45"><ellipse cx="137" cy="82" rx="10" ry="5"/><ellipse cx="186" cy="72" rx="10" ry="5"/><ellipse cx="218" cy="96" rx="11" ry="6"/><ellipse cx="162" cy="109" rx="10" ry="5"/></g>' +
        '<g fill="#69834D"><ellipse cx="163" cy="87" rx="6" ry="3"/><ellipse cx="202" cy="85" rx="6" ry="3"/><ellipse cx="189" cy="109" rx="6" ry="3"/></g>';
    }
  }
  return '<svg viewBox="0 0 360 180" role="presentation" aria-hidden="true" preserveAspectRatio="xMidYMid slice">' +
    '<defs><linearGradient id="' + id + '-bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="' + p[0] + '"/><stop offset="1" stop-color="' + p[1] + '"/></linearGradient>' +
    '<linearGradient id="' + id + '-ceramic" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#FFF3D5"/><stop offset="1" stop-color="' + p[3] + '"/></linearGradient>' +
    '<linearGradient id="' + id + '-drink" x1="0" y1="0" x2=".6" y2="1"><stop stop-color="#D6A06A"/><stop offset=".5" stop-color="#A76940"/><stop offset="1" stop-color="#70422C"/></linearGradient></defs>' +
    '<rect width="360" height="180" fill="url(#' + id + '-bg)"/><circle cx="306" cy="20" r="63" fill="' + p[3] + '" opacity=".23"/>' +
    '<path d="M0 153c71-27 109-12 181 8 65 18 111 13 179-7v26H0z" fill="' + p[2] + '" opacity=".12"/>' +
    '<g fill="none" stroke="' + p[3] + '" opacity=".38"><path d="M-12 39c32-22 58-29 92-29M-13 49c34-22 61-29 92-29M-13 59c36-22 63-29 91-29"/></g>' +
    shape + '</svg>';
}

function renderCategories() {
  const list = [{ id: 'all', name: 'Tümü' }, ...categories];
  $('#categories').innerHTML = list.map(c => '<button type="button" class="category" data-category="' +
    escapeHtml(c.id) + '" aria-pressed="' + (String(c.id) === String(activeCategory)) + '">' +
    icon(c.id === 'all' ? 'all' : categoryKind(c.name)) + escapeHtml(c.name) + '</button>').join('');
}

function groupedProducts() {
  const groups = [];
  for (const c of categories) {
    const byName = new Map();
    for (const p of c.products || []) {
      const key = normalized(p.name);
      if (!byName.has(key)) byName.set(key, { name: p.name, category: c.name, categoryId: c.id, variants: [], featured: false });
      const g = byName.get(key);
      g.variants.push(p);
      g.featured ||= Boolean(p.featured);
    }
    for (const g of byName.values()) {
      g.variants.sort((a,b) => Number(a.price) - Number(b.price));
      groups.push(g);
    }
  }
  return groups;
}

function renderProducts() {
  const term = normalized(searchText.trim());
  currentGroups = groupedProducts().filter(g => (activeCategory === 'all' || String(g.categoryId) === String(activeCategory)) &&
    (!term || normalized(g.name + ' ' + g.category + ' ' + g.variants.map(v => v.size + ' ' + v.description).join(' ')).includes(term)));
  $('#result-count').textContent = currentGroups.length + ' ürün';
  $('#products').innerHTML = currentGroups.map((g,i) => {
    const p = g.variants[0], kind = categoryKind(g.category);
    return '<article class="product"><div class="product-art">' + illustration(kind,i,g.name) +
      (g.featured ? '<span class="featured">Öne çıkan</span>' : '') + '</div>' +
      '<div class="product-body"><p class="product-category">' + escapeHtml(g.category) + '</p><h3>' +
      escapeHtml(g.name) + '</h3><p class="product-description">' + escapeHtml(p.description) + '</p>' +
      '<div class="product-bottom"><span class="product-price">' + money(p.price) + '</span>' +
      '<div class="sizes" role="group" aria-label="' + escapeHtml(g.name) + ' boyları">' + g.variants.map((v,k) =>
        '<button type="button" class="size" data-group="' + i + '" data-variant="' + k +
        '" aria-pressed="' + (k === 0) + '">' + escapeHtml(v.size || 'Standart') + '</button>').join('') +
      '</div></div></div></article>';
  }).join('');
  $('#menu-state').hidden = currentGroups.length > 0;
  $('#menu-state').innerHTML = 'Aramanıza uygun ürün bulunamadı. <button type="button" class="button submit" id="clear-filters">Filtreleri temizle</button>';
}

async function loadMenu() {
  staticMode = false;
  modeReady = false;
  updateContactMode();
  $('#menu-state').hidden = false;
  $('#menu-state').textContent = 'Menü yükleniyor…';
  try {
    let response = await fetch('./api/menu', { headers: { Accept: 'application/json' } });
    if (response.status === 404 || (response.ok && !response.headers.get('content-type')?.includes('application/json'))) {
      response = await fetch('./menu.json');
      staticMode = true;
    }
    if (!response.ok) throw Error('Menü yüklenemedi.');
    const data = await response.json();
    if (!Array.isArray(data.categories)) throw Error('Menü biçimi okunamadı.');
    categories = data.categories;
    modeReady = true;
    renderCategories();
    renderProducts();
    updateContactMode();
  } catch (error) {
    staticMode = true;
    modeReady = true;
    updateContactMode();
    $('#menu-state').hidden = false;
    $('#menu-state').innerHTML = 'Menü yüklenemedi. <button type="button" class="button submit" id="retry-menu">Tekrar dene</button>';
  }
}

function updateContactMode() {
  const mode = $('#contact-mode'), button = $('#contact-form button[type="submit"]');
  if (!modeReady) {
    mode.textContent = 'İletişim bağlantısı hazırlanıyor…';
    button.disabled = true;
    return;
  }
  if (staticMode) {
    mode.textContent = publicEmail ? 'Gönderim için e-posta uygulamanız açılır.' : 'İletişim adresi henüz tanımlanmadı.';
    button.textContent = 'E-posta uygulamasını aç ↗';
    button.disabled = !publicEmail;
  } else {
    mode.textContent = 'Mesajınız doğrudan iletişim kayıtlarımıza gönderilir.';
    button.textContent = 'Mesajı gönder ↗';
    button.disabled = false;
  }
}

async function loadContactConfig() {
  try {
    const response = await fetch('./site-config.json');
    if (response.ok) publicEmail = String((await response.json()).contactEmail || '').trim();
  } catch {}
  if (publicEmail) {
    const link = $('#email-link');
    link.href = 'mailto:' + publicEmail;
    link.textContent = publicEmail + ' ↗';
    link.hidden = false;
  }
  updateContactMode();
}

$('#categories').addEventListener('click', event => {
  const button = event.target.closest('[data-category]');
  if (!button) return;
  activeCategory = button.dataset.category;
  for (const el of $('#categories').querySelectorAll('button')) el.setAttribute('aria-pressed', String(el === button));
  renderProducts();
});
$('#products').addEventListener('click', event => {
  const button = event.target.closest('[data-variant]');
  if (!button) return;
  const variant = currentGroups[Number(button.dataset.group)]?.variants[Number(button.dataset.variant)];
  if (!variant) return;
  const card = button.closest('.product');
  card.querySelector('.product-price').textContent = money(variant.price);
  card.querySelector('.product-description').textContent = variant.description || '';
  for (const el of card.querySelectorAll('.size')) el.setAttribute('aria-pressed', String(el === button));
});
$('#search').addEventListener('input', event => { searchText = event.target.value; renderProducts(); });
$('#menu-state').addEventListener('click', event => {
  if (event.target.id === 'retry-menu') loadMenu();
  if (event.target.id === 'clear-filters') {
    activeCategory = 'all';
    searchText = '';
    $('#search').value = '';
    renderCategories();
    renderProducts();
    $('#search').focus();
  }
});
$('#contact-form').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget, fields = Object.fromEntries(new FormData(form));
  const status = $('#form-status'), button = form.querySelector('button[type="submit"]');
  status.textContent = ''; status.dataset.kind = '';
  if (staticMode) {
    if (!publicEmail) { status.dataset.kind = 'error'; status.textContent = 'İletişim adresi henüz tanımlanmadı.'; return; }
    const subject = encodeURIComponent('TableFlow iletişim · ' + fields.name);
    const body = encodeURIComponent('Ad: ' + fields.name + '\nE-posta: ' + fields.email + '\n\n' + fields.message);
    status.textContent = 'E-posta uygulamanız açılmalı. Gönderimi oradan tamamlayın.';
    window.location.href = 'mailto:' + publicEmail + '?subject=' + subject + '&body=' + body;
    return;
  }
  button.disabled = true; status.textContent = 'Mesaj gönderiliyor…';
  try {
    let response, data = {};
    try { response = await fetch('./api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(fields) }); }
    catch { throw Error('Bağlantı kurulamadı. İnternetinizi kontrol edip tekrar deneyin.'); }
    try { data = await response.json(); } catch {}
    if (!response.ok || !data.ok) throw Error(data.error || 'Mesaj şu anda gönderilemedi. Lütfen biraz sonra tekrar deneyin.');
    status.dataset.kind = 'success'; status.textContent = 'Mesajınız kaydedildi. Teşekkürler!';
    form.reset();
  } catch (error) {
    status.dataset.kind = 'error'; status.textContent = error.message;
  } finally { button.disabled = false; }
});

loadMenu();
loadContactConfig();
