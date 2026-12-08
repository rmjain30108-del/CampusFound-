import {
  firebaseReady, initialiseFirebase, watchAuth, signIn, signUp, resetPassword,
  signOutCurrentUser, getStudentProfile, saveStudentProfile, watchReports,
  publishReport, updateReport, submitClaim, getClaims, reviewClaim
} from './firebase-client.js';

/* CampusFound — Firebase-backed campus lost-and-found application. */
(function () {
  'use strict';

  const CATEGORIES = ['Electronics', 'Accessories', 'Books & stationery', 'ID & cards', 'Other'];
  const ICONS = {
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/>',
    search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/>',
    folder: '<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5H10l2 2h6.5A2.5 2.5 0 0 1 21 9.5v8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5Z"/><path d="M3.5 9h17"/>',
    'map-pin': '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5M3 16l9 5 9-5"/>',
    'hand-heart': '<path d="M7 11.5 4.5 9 2 11.5 7.5 17a4 4 0 0 0 2.8 1.2H15"/><path d="M17 13.5c1.4-1.5 4-3.2 4-5.3a2.7 2.7 0 0 0-4.8-1.7 2.7 2.7 0 0 0-4.8 1.7c0 .8.4 1.5 1 2.2"/><path d="m10 14 3-2 3 2-3.5 4"/>',
    'check-circle': '<circle cx="12" cy="12" r="9"/><path d="m8 12.2 2.5 2.5L16.5 9"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.7 9a2.4 2.4 0 1 1 4.3 1.5c-.9 1.1-2 1.3-2 3"/><path d="M12 17.5h.01"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    x: '<path d="m6 6 12 12M18 6 6 18"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    upload: '<path d="M12 16V4m-4 4 4-4 4 4"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
    pin: '<path d="M12 21s7-5.4 7-12a7 7 0 1 0-14 0c0 6.6 7 12 7 12Z"/><circle cx="12" cy="9" r="2.3"/>',
    shield: '<path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
    arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>'
  };

  const svgIcon = (name, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
  const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const todayISO = () => new Date().toISOString().slice(0, 10);
  const makeId = () => `CF-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

  let items = [];
  let currentUser = null;
  let currentProfile = null;
  let unsubscribeReports = null;
  let activeView = 'dashboard';
  let activeTypeFilter = 'all';
  let activeCategoryFilter = 'all';
  let searchTerm = '';
  let sortMode = 'newest';
  let previousFocus = null;

  const el = (id) => document.getElementById(id);
  const isOpen = (item) => item.status !== 'returned';
  const categoryClass = (category) => ({ 'Electronics': 'art-electronics', 'Accessories': 'art-accessories', 'Books & stationery': 'art-books', 'ID & cards': 'art-id', 'Other': 'art-other' }[category] || 'art-other');
  const categoryEmoji = (category) => ({ 'Electronics': '🎧', 'Accessories': '🎒', 'Books & stationery': '📓', 'ID & cards': '🪪', 'Other': '🧴' }[category] || '📦');
  const formattedDate = (date) => {
    if (!date) return 'Date not provided';
    const parsed = new Date(`${date}T12:00:00`);
    return Number.isNaN(parsed.getTime()) ? date : parsed.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };
  const relativeDate = (date) => {
    if (!date) return '';
    const days = Math.floor((new Date(`${todayISO()}T12:00:00`) - new Date(`${date}T12:00:00`)) / 86400000);
    if (days <= 0) return 'Today';
    if (days === 1) return 'Yesterday';
    if (days < 7) return `${days} days ago`;
    return formattedDate(date);
  };
  const statusLabel = (item) => item.status === 'returned' ? 'Returned' : item.status === 'pending' ? 'Claim pending' : item.type === 'found' ? 'Found' : 'Lost';
  const statusClass = (item) => item.status === 'returned' ? 'returned' : item.status === 'pending' ? 'pending' : item.type;


  function renderItemVisual(item, compact = false) {
    if (item.image) return `<div class="item-image${compact ? ' compact' : ''}"><img src="${escapeHtml(item.image)}" alt="Photo of ${escapeHtml(item.title)}" loading="lazy"><span class="item-status ${statusClass(item)}">${escapeHtml(statusLabel(item))}</span><span class="item-date">${escapeHtml(relativeDate(item.date))}</span></div>`;
    return `<div class="item-image${compact ? ' compact' : ''}"><div class="item-art ${categoryClass(item.category)}"><span class="art-emoji" aria-hidden="true">${categoryEmoji(item.category)}</span></div><span class="item-status ${statusClass(item)}">${escapeHtml(statusLabel(item))}</span><span class="item-date">${escapeHtml(relativeDate(item.date))}</span></div>`;
  }

  function renderCard(item) {
    return `<article class="item-card" data-item-id="${escapeHtml(item.id)}" tabindex="0" role="button" aria-label="View details for ${escapeHtml(item.title)}">
      ${renderItemVisual(item)}
      <div class="item-body"><div class="item-category">${escapeHtml(item.category)}</div><h3>${escapeHtml(item.title)}</h3>
      <div class="item-meta">${svgIcon('map-pin')}<span>${escapeHtml(item.location)}</span></div>
      <div class="item-meta">${svgIcon('calendar')}<span>${escapeHtml(formattedDate(item.date))}</span></div>
      <div class="item-card-footer"><span class="item-reporter"><span class="mini-avatar">${escapeHtml(item.initials || 'ST')}</span>${escapeHtml(item.reporter || 'Student')}</span><button class="card-action" data-open-item="${escapeHtml(item.id)}" type="button">View details →</button></div></div></article>`;
  }

  function renderStats() {
    const openItems = items.filter(isOpen);
    el('stat-open').textContent = openItems.length;
    el('stat-lost').textContent = openItems.filter((item) => item.type === 'lost').length;
    el('stat-found').textContent = openItems.filter((item) => item.type === 'found').length;
    el('stat-returned').textContent = items.filter((item) => item.status === 'returned').length;
    el('nav-open-count').textContent = openItems.length;
    el('filter-all-count').textContent = openItems.length;
  }

  function renderHotspots() {
    const counts = new Map();
    items.filter(isOpen).forEach((item) => {
      const location = (item.location || 'Other campus area').split(/[·,]/)[0].trim();
      counts.set(location, (counts.get(location) || 0) + 1);
    });
    const entries = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const max = Math.max(1, ...entries.map((entry) => entry[1]));
    el('hotspot-list').innerHTML = entries.length ? entries.map(([name, count]) => `<div class="hotspot-item"><span class="hotspot-label">${escapeHtml(name)}</span><span class="hotspot-value">${count} ${count === 1 ? 'report' : 'reports'}</span><div class="hotspot-track"><span style="width:${Math.round(count / max * 100)}%"></span></div></div>`).join('') : '<p class="field-hint">No location data yet.</p>';
  }

  function renderDashboard() {
    renderStats();
    const recent = [...items].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).filter(isOpen).slice(0, 3);
    el('recent-items').innerHTML = recent.map(renderCard).join('') || '<div class="empty-state"><h3>No reports yet</h3><p>Be the first to add a listing.</p></div>';
    renderHotspots();
  }

  function getFilteredItems() {
    let result = items.filter(isOpen);
    if (activeTypeFilter !== 'all') result = result.filter((item) => item.type === activeTypeFilter);
    if (activeCategoryFilter !== 'all') result = result.filter((item) => item.category === activeCategoryFilter);
    if (searchTerm.trim()) {
      const needle = searchTerm.trim().toLowerCase();
      result = result.filter((item) => [item.title, item.category, item.description, item.location, item.color, item.brand].join(' ').toLowerCase().includes(needle));
    }
    if (sortMode === 'oldest') result.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    else if (sortMode === 'az') result.sort((a, b) => a.title.localeCompare(b.title));
    else result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return result;
  }

  function renderBrowse() {
    const result = getFilteredItems();
    el('browse-items').innerHTML = result.map(renderCard).join('');
    el('browse-empty').classList.toggle('hidden', result.length > 0);
    el('browse-items').classList.toggle('hidden', result.length === 0);
    el('results-count').textContent = `Showing ${result.length} ${result.length === 1 ? 'listing' : 'listings'}`;
    document.querySelectorAll('[data-filter]').forEach((button) => button.classList.toggle('is-selected', button.dataset.filter === activeTypeFilter));
    document.querySelectorAll('[data-category]').forEach((button) => button.classList.toggle('is-selected', button.dataset.category === activeCategoryFilter));
  }

  function renderMyReports() {
    const mine = items.filter((item) => item.ownerId === currentUser?.uid).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const open = mine.filter(isOpen).length;
    const returned = mine.filter((item) => item.status === 'returned').length;
    el('my-report-summary').innerHTML = `<div class="report-summary-card"><span>TOTAL REPORTS</span><strong>${mine.length}</strong></div><div class="report-summary-card"><span>STILL ACTIVE</span><strong>${open}</strong></div><div class="report-summary-card"><span>RETURNED</span><strong>${returned}</strong></div>`;
    el('my-reports-list').innerHTML = mine.map((item) => `<article class="report-row"><div class="report-thumb ${categoryClass(item.category)}">${item.image ? `<img src="${escapeHtml(item.image)}" alt="" style="width:100%;height:100%;object-fit:cover">` : categoryEmoji(item.category)}</div><div class="report-row-copy"><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(item.type === 'lost' ? 'Lost item' : 'Found item')} · ${escapeHtml(item.location)}</small></div><span class="report-row-date">${escapeHtml(formattedDate(item.date))}</span><span class="status-badge ${statusClass(item)}">${escapeHtml(statusLabel(item))}</span><button class="icon-button" data-open-item="${escapeHtml(item.id)}" type="button" aria-label="Open ${escapeHtml(item.title)}">${svgIcon('arrow')}</button></article>`).join('');
    el('my-reports-list').classList.toggle('hidden', mine.length === 0);
    el('reports-empty').classList.toggle('hidden', mine.length > 0);
  }

  function setView(view) {
    if (!['dashboard', 'browse', 'my-reports'].includes(view)) view = 'dashboard';
    activeView = view;
    document.querySelectorAll('.view').forEach((node) => node.classList.toggle('is-visible', node.id === `view-${view}`));
    document.querySelectorAll('.nav-link').forEach((node) => node.classList.toggle('is-active', node.dataset.view === view));
    const labels = { dashboard: 'Overview', browse: 'Browse items', 'my-reports': 'My reports' };
    el('breadcrumb-current').textContent = labels[view];
    el('sidebar').classList.remove('is-open');
    if (view === 'dashboard') renderDashboard();
    if (view === 'browse') renderBrowse();
    if (view === 'my-reports') renderMyReports();
    window.location.hash = view;
  }

  function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type === 'error' ? 'error' : ''}`;
    toast.textContent = message;
    el('toast-region').appendChild(toast);
    window.setTimeout(() => toast.remove(), 3800);
  }

  function openModal(title, subtitle, content, eyebrow = 'CAMPUS COMMUNITY') {
    previousFocus = document.activeElement;
    el('modal-title').textContent = title;
    el('modal-subtitle').textContent = subtitle;
    el('modal-eyebrow').textContent = eyebrow;
    el('modal-content').innerHTML = content;
    el('modal-backdrop').classList.remove('hidden');
    el('modal-backdrop').setAttribute('aria-hidden', 'false');
    el('modal').classList.toggle('wide', Boolean(el('modal-content').querySelector('.item-detail')));
    document.body.style.overflow = 'hidden';
    el('modal').focus();
  }

  function closeModal() {
    el('modal-backdrop').classList.add('hidden');
    el('modal-backdrop').setAttribute('aria-hidden', 'true');
    el('modal-content').innerHTML = '';
    document.body.style.overflow = '';
    if (previousFocus && typeof previousFocus.focus === 'function') previousFocus.focus();
  }

  function openReport(type = 'lost', prefill = {}) {
    const isLost = type === 'lost';
    const title = isLost ? 'Report a lost item' : 'Report a found item';
    const subtitle = isLost ? 'Tell the campus community what went missing.' : 'Share a few details so the right owner can recognise it.';
    const categoryOptions = CATEGORIES.map((category) => `<option value="${escapeHtml(category)}" ${prefill.category === category ? 'selected' : ''}>${escapeHtml(category)}</option>`).join('');
    const content = `<form id="report-form" novalidate>
      <div class="form-grid">
        <div class="field full"><label for="item-title">Item name <span aria-hidden="true">*</span></label><input id="item-title" name="title" required maxlength="70" placeholder="e.g. Black wireless earbuds case" value="${escapeHtml(prefill.title || '')}" /></div>
        <div class="field"><label for="item-category">Category <span aria-hidden="true">*</span></label><select id="item-category" name="category" required><option value="">Choose a category</option>${categoryOptions}</select></div>
        <div class="field"><label for="item-color">Main colour <span class="optional">(optional)</span></label><input id="item-color" name="color" maxlength="35" placeholder="e.g. Matte black" /></div>
        <div class="field full"><label for="item-location">Where ${isLost ? 'was it last seen' : 'was it found'}? <span aria-hidden="true">*</span></label><input id="item-location" name="location" required maxlength="90" placeholder="e.g. Library, first-floor reading area" value="${escapeHtml(prefill.location || '')}" /></div>
        <div class="field"><label for="item-date">Date ${isLost ? 'last seen' : 'found'} <span aria-hidden="true">*</span></label><input id="item-date" name="date" type="date" required max="${todayISO()}" value="${escapeHtml(todayISO())}" /></div>
        <div class="field"><label for="item-brand">Brand / identifier <span class="optional">(optional)</span></label><input id="item-brand" name="brand" maxlength="45" placeholder="Only if useful" /></div>
        <div class="field full"><label for="item-description">Description <span aria-hidden="true">*</span></label><textarea id="item-description" name="description" required maxlength="500" placeholder="Add visible details that could help identify the item. Keep serial numbers, ID numbers and unique proof private."></textarea><span class="field-hint">Do not post student ID numbers, phone numbers, passwords or other sensitive details.</span></div>
        <div class="form-divider"></div>
        <div class="field full"><label for="reporter-name">Reported by</label><input id="reporter-name" name="reporter" readonly value="${escapeHtml(currentProfile?.fullName || '')}" /></div>
        <div class="form-note">This report will be saved to the shared campus database. Your email, student ID, division and roll number are not displayed in public listings. Photo uploads will be enabled separately after secure cloud image storage is configured.</div>
      </div>
      <div class="form-actions"><button class="button button-secondary" type="button" data-close-modal>Cancel</button><button class="button button-primary" type="submit">Publish ${isLost ? 'lost' : 'found'} report <span>→</span></button></div>
    </form>`;
    openModal(title, subtitle, content, isLost ? 'MISSING SOMETHING?' : 'HELP IT FIND ITS OWNER');
    el('report-form').dataset.type = type;
    el('item-title').focus();
    el('report-form').addEventListener('submit', submitReport);
  }

  async function submitReport(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const required = ['title', 'category', 'location', 'date', 'description'];
    for (const key of required) {
      if (!String(data.get(key) || '').trim()) {
        const field = form.querySelector(`[name="${key}"]`);
        field?.focus();
        field?.setAttribute('aria-invalid', 'true');
        showToast('Please complete all required fields.', 'error');
        return;
      }
    }
    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    submit.textContent = 'Publishing…';
    const reporter = currentProfile.fullName;
    const item = {
      title: String(data.get('title')).trim(), type: form.dataset.type,
      category: String(data.get('category')), description: String(data.get('description')).trim(),
      location: String(data.get('location')).trim(), date: String(data.get('date')),
      color: String(data.get('color') || '').trim(), brand: String(data.get('brand') || '').trim(),
      reporter, initials: reporter.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
    };
    try {
      await publishReport(item);
      closeModal();
      showToast('Your report is live and visible to signed-in campus users.');
      setView('my-reports');
    } catch (error) {
      console.error('Report publishing failed:', error);
      showToast(firebaseErrorMessage(error), 'error');
      submit.disabled = false;
      submit.innerHTML = `Publish ${form.dataset.type} report <span>→</span>`;
    }
  }

  function openItemDetails(id) {
    const item = items.find((entry) => entry.id === id);
    if (!item) return;
    const owner = item.ownerId === currentUser?.uid;
    const canClaim = !owner && item.status !== 'returned';
    const description = item.description || 'No additional description was provided.';
    const imageBlock = item.image ? `<img src="${escapeHtml(item.image)}" alt="Photo of ${escapeHtml(item.title)}">` : `<div class="item-art ${categoryClass(item.category)}"><span class="art-emoji">${categoryEmoji(item.category)}</span></div>`;
    const action = owner ? `<button class="button button-secondary" data-view-claims="${escapeHtml(item.id)}" type="button">Review claim requests</button>${item.status !== 'returned' ? `<button class="button button-primary" data-mark-returned="${escapeHtml(item.id)}" type="button">${svgIcon('check-circle')} Mark as returned</button>` : '<span class="status-badge returned">Successfully returned</span>'}` : canClaim ? `<button class="button button-primary" data-claim-item="${escapeHtml(item.id)}" type="button">${item.type === 'found' ? 'This belongs to me' : 'I found a possible match'} <span>→</span></button>` : '';
    const content = `<div class="item-detail"><div class="detail-visual">${imageBlock}</div><div class="detail-main"><span class="item-status ${statusClass(item)}">${escapeHtml(statusLabel(item))}</span><h3>${escapeHtml(item.title)}</h3><div class="item-category">${escapeHtml(item.category)}</div><p class="detail-description">${escapeHtml(description)}</p><div class="detail-meta"><div class="item-meta">${svgIcon('map-pin')}<span>${escapeHtml(item.location)}</span></div><div class="item-meta">${svgIcon('calendar')}<span>${escapeHtml(formattedDate(item.date))}</span></div><div class="item-meta">${svgIcon('clock')}<span>Reported by ${escapeHtml(item.reporter || 'Campus member')}</span></div>${item.color ? `<div class="item-meta"><span>Colour: ${escapeHtml(item.color)}</span></div>` : ''}</div></div></div>
      <div class="detail-owner-note">${svgIcon('shield')} For everyone's safety, public listings never display phone numbers, personal email addresses, student ID numbers or private ownership clues. Arrange handover through the campus-approved process.</div>
      <div class="detail-actions">${action}<button class="button button-secondary" data-close-modal type="button">Close</button></div>`;
    openModal('Item details', 'Check the details carefully before taking the next step.', content, `LISTING · ${item.id}`);
  }

  function openClaimForm(id) {
    const item = items.find((entry) => entry.id === id);
    if (!item) return;
    const headline = item.type === 'found' ? 'Request to claim this item' : 'Report a possible match';
    const content = `<div class="claim-callout">Please do not include passwords, full ID numbers or other sensitive information. Describe a detail that only the rightful owner or finder is likely to know. This private request is visible only to you and the report owner.</div><form id="claim-form" data-item-id="${escapeHtml(item.id)}"><div class="form-grid"><div class="field full"><label for="claim-name">Your name</label><input id="claim-name" name="name" readonly value="${escapeHtml(currentProfile.fullName)}" /></div><div class="field full"><label for="claim-proof">How can you verify the match? <span aria-hidden="true">*</span></label><textarea id="claim-proof" name="proof" required maxlength="350" placeholder="Describe a private identifying detail, or explain where you last had the item."></textarea></div></div><div class="form-actions"><button class="button button-secondary" type="button" data-close-modal>Cancel</button><button class="button button-primary" type="submit">Send request <span>→</span></button></div></form>`;
    openModal(headline, 'Your request is stored privately in Firebase and can be reviewed by the person who posted the item.', content, 'VERIFY BEFORE HANDOVER');
    el('claim-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const proof = el('claim-proof').value.trim();
      if (!proof) { showToast('Please explain how the item can be verified.', 'error'); return; }
      const button = event.currentTarget.querySelector('button[type="submit"]');
      button.disabled = true; button.textContent = 'Sending…';
      try {
        await submitClaim(id, currentProfile.fullName, proof);
        closeModal();
        showToast('Private claim request sent to the report owner.');
      } catch (error) {
        console.error('Claim request failed:', error);
        showToast(firebaseErrorMessage(error), 'error');
        button.disabled = false; button.innerHTML = 'Send request <span>→</span>';
      }
    });
  }

  async function openClaims(reportId) {
    try {
      const requests = await getClaims(reportId);
      const content = requests.length ? `<div class="claim-requests">${requests.map((request) => `<article class="claim-request"><div class="claim-request-head"><strong>${escapeHtml(request.requesterName || 'Campus member')}</strong><span class="status-badge ${request.status === 'approved' ? 'found' : request.status === 'rejected' ? 'returned' : 'pending'}">${escapeHtml(request.status || 'pending')}</span></div><p>${escapeHtml(request.proof || '')}</p><small>${escapeHtml(formattedDate((request.createdAt || '').slice(0,10)))}</small>${request.status === 'pending' ? `<div class="detail-actions"><button class="button button-primary" data-review-claim="${escapeHtml(request.id)}" data-review-status="approved" data-report-id="${escapeHtml(reportId)}" type="button">Approve</button><button class="button button-secondary" data-review-claim="${escapeHtml(request.id)}" data-review-status="rejected" data-report-id="${escapeHtml(reportId)}" type="button">Decline</button></div>` : ''}</article>`).join('')}</div>` : '<div class="empty-state"><h3>No claim requests yet</h3><p>Requests sent by other campus accounts will appear here.</p></div>';
      openModal('Claim requests', 'These details are private to the report owner and the student who submitted each request.', content, 'OWNER WORKSPACE');
    } catch (error) {
      console.error('Could not load claims:', error);
      showToast(firebaseErrorMessage(error), 'error');
    }
  }

  async function handleClaimReview(claimId, reportId, status) {
    try {
      await reviewClaim(reportId, claimId, status);
      showToast(status === 'approved' ? 'Claim request approved.' : 'Claim request declined.');
      await openClaims(reportId);
    } catch (error) {
      console.error('Claim review failed:', error);
      showToast(firebaseErrorMessage(error), 'error');
    }
  }

  async function markReturned(id) {
    const item = items.find((entry) => entry.id === id);
    if (!item || item.ownerId !== currentUser?.uid) return;
    try {
      await updateReport(id, { status: 'returned', returnedAt: 'SERVER_TIMESTAMP' });
      closeModal();
      showToast('Marked as returned. Thank you for closing the loop.');
    } catch (error) {
      console.error('Could not update report:', error);
      showToast(firebaseErrorMessage(error), 'error');
    }
  }

  function renderAll() {
    renderStats();
    if (activeView === 'dashboard') renderDashboard();
    if (activeView === 'browse') renderBrowse();
    if (activeView === 'my-reports') renderMyReports();
  }

  function showHowItWorks() {
    const content = `<div class="how-list"><div class="claim-callout"><strong>1. Report clearly.</strong><br>Choose Lost or Found, add a useful description, select the campus location and add a clear description and campus location.</div><div class="claim-callout"><strong>2. Browse and compare.</strong><br>Use search and category filters. Compare dates and locations, but do not rely on a photo alone to prove ownership.</div><div class="claim-callout"><strong>3. Verify safely.</strong><br>Keep one or two identifying details private. Confirm ownership through a campus-approved contact or handover process.</div><div class="claim-callout"><strong>4. Close the report.</strong><br>When the item has been returned, update its status so the listing no longer appears among open reports.</div><p class="field-hint">Reports are stored in your connected Firebase project and synchronised for signed-in users. Claim requests are private to the requester and report owner.</p></div><div class="form-actions"><button class="button button-primary" data-close-modal type="button">Got it</button></div>`;
    openModal('How CampusFound works', 'Four simple steps to help belongings find their way back.', content, 'A BETTER CAMPUS HABIT');
  }

  document.addEventListener('click', (event) => {
    const viewLink = event.target.closest('[data-view-link]');
    if (viewLink) { setView(viewLink.dataset.viewLink); return; }
    const navLink = event.target.closest('[data-view]');
    if (navLink) { event.preventDefault(); setView(navLink.dataset.view); return; }
    const reportButton = event.target.closest('[data-open-report]');
    if (reportButton) { openReport(reportButton.dataset.openReport); return; }
    const openItem = event.target.closest('[data-open-item]');
    if (openItem) { openItemDetails(openItem.dataset.openItem); return; }
    const itemCard = event.target.closest('.item-card');
    if (itemCard && !event.target.closest('button, a')) { openItemDetails(itemCard.dataset.itemId); return; }
    const claim = event.target.closest('[data-claim-item]');
    if (claim) { openClaimForm(claim.dataset.claimItem); return; }
    const returned = event.target.closest('[data-mark-returned]');
    if (returned) { markReturned(returned.dataset.markReturned); return; }
    const claims = event.target.closest('[data-view-claims]');
    if (claims) { openClaims(claims.dataset.viewClaims); return; }
    const claimReview = event.target.closest('[data-review-claim]');
    if (claimReview) { handleClaimReview(claimReview.dataset.reviewClaim, claimReview.dataset.reportId, claimReview.dataset.reviewStatus); return; }
    if (event.target.closest('[data-close-modal]')) { closeModal(); return; }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !el('modal-backdrop').classList.contains('hidden')) closeModal();
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      setView('browse');
      el('search-input').focus();
    }
    if (event.key === 'Enter' && event.target.matches('.item-card')) openItemDetails(event.target.dataset.itemId);
  });

  el('modal-close').addEventListener('click', closeModal);
  el('modal-backdrop').addEventListener('click', (event) => { if (event.target === el('modal-backdrop')) closeModal(); });
  el('how-it-works').addEventListener('click', showHowItWorks);
  el('menu-toggle').addEventListener('click', () => el('sidebar').classList.toggle('is-open'));
  el('search-input').addEventListener('input', (event) => { searchTerm = event.target.value; renderBrowse(); });
  el('sort-select').addEventListener('change', (event) => { sortMode = event.target.value; renderBrowse(); });
  document.querySelectorAll('[data-filter]').forEach((button) => button.addEventListener('click', () => { activeTypeFilter = button.dataset.filter; renderBrowse(); }));
  document.querySelectorAll('[data-category]').forEach((button) => button.addEventListener('click', () => { activeCategoryFilter = button.dataset.category; renderBrowse(); }));
  el('clear-filters').addEventListener('click', clearFilters);
  el('empty-reset').addEventListener('click', clearFilters);

  function clearFilters() {
    activeTypeFilter = 'all'; activeCategoryFilter = 'all'; searchTerm = ''; sortMode = 'newest';
    el('search-input').value = ''; el('sort-select').value = 'newest'; renderBrowse();
  }

  function setAuthAlert(message, type = 'error') {
    const alert = el('auth-alert');
    alert.textContent = message || '';
    alert.classList.toggle('is-error', Boolean(message) && type === 'error');
    alert.classList.toggle('is-success', Boolean(message) && type === 'success');
  }

  function setProfileAlert(message, type = 'error') {
    const alert = el('profile-alert');
    alert.textContent = message || '';
    alert.classList.toggle('is-error', Boolean(message) && type === 'error');
    alert.classList.toggle('is-success', Boolean(message) && type === 'success');
  }

  function firebaseErrorMessage(error) {
    const code = error?.code || '';
    const messages = {
      'auth/invalid-email': 'Please enter a valid email address.',
      'auth/invalid-credential': 'The email or password is incorrect.',
      'auth/user-not-found': 'No account was found for this email. Create an account first.',
      'auth/wrong-password': 'The password is incorrect. Try again or reset it.',
      'auth/email-already-in-use': 'An account already exists with this email. Sign in instead.',
      'auth/weak-password': 'Choose a password with at least 6 characters.',
      'auth/too-many-requests': 'Too many attempts. Please try again later.',
      'auth/unauthorized-domain': 'This website domain is not authorised in Firebase Authentication settings.',
      'auth/operation-not-allowed': 'Enable Email/Password in Firebase Authentication sign-in providers.',
      'permission-denied': 'Firebase blocked this action. Check that the Firestore security rules were published.',
      'unavailable': 'Firebase is temporarily unavailable. Check your internet connection and retry.'
    };
    return messages[code] || error?.message || 'Something went wrong. Check your Firebase setup and try again.';
  }

  function showAuthScreen() {
    document.body.classList.remove('is-authenticated');
    el('auth-screen').classList.remove('hidden');
    el('profile-screen').classList.add('hidden');
  }

  function showProfileScreen(profile = {}) {
    document.body.classList.remove('is-authenticated');
    el('auth-screen').classList.add('hidden');
    el('profile-screen').classList.remove('hidden');
    el('student-name').value = profile.fullName || '';
    el('student-division').value = profile.division || '';
    el('student-roll').value = profile.rollNumber || '';
    el('student-id').value = profile.studentId || '';
    setProfileAlert('');
  }

  function showWorkspace(profile) {
    currentProfile = profile;
    document.body.classList.add('is-authenticated');
    el('auth-screen').classList.add('hidden');
    el('profile-screen').classList.add('hidden');
    const initials = profile.fullName.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
    el('sidebar-avatar').textContent = initials || 'ST';
    el('sidebar-student-name').textContent = profile.fullName;
    el('sidebar-student-meta').textContent = `Div ${profile.division} · Roll ${profile.rollNumber}`;
    if (unsubscribeReports) unsubscribeReports();
    unsubscribeReports = watchReports((records) => {
      items = records;
      renderAll();
    }, (error) => {
      console.error('Firebase report listener failed:', error);
      showToast(firebaseErrorMessage(error), 'error');
    });
    renderAll();
  }

  let authMode = 'signin';
  function setAuthMode(mode) {
    authMode = mode;
    const isSignup = mode === 'signup';
    el('mode-signin').classList.toggle('is-active', !isSignup);
    el('mode-signup').classList.toggle('is-active', isSignup);
    el('mode-signin').setAttribute('aria-selected', String(!isSignup));
    el('mode-signup').setAttribute('aria-selected', String(isSignup));
    el('auth-title').textContent = isSignup ? 'Join your campus.' : 'Welcome back.';
    el('auth-intro').textContent = isSignup ? 'Create an account with your email and password. You will add your student details after registration.' : 'Sign in with your email and password to continue to your campus workspace.';
    el('auth-submit').innerHTML = isSignup ? 'Create account <span>→</span>' : 'Sign in <span>→</span>';
    el('reset-password').classList.toggle('hidden', isSignup);
    el('auth-password').autocomplete = isSignup ? 'new-password' : 'current-password';
    setAuthAlert('');
  }

  el('mode-signin').addEventListener('click', () => setAuthMode('signin'));
  el('mode-signup').addEventListener('click', () => setAuthMode('signup'));
  el('auth-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!firebaseReady()) {
      setAuthAlert('Firebase is not configured. Open SETUP-FIREBASE.md and paste your Firebase Web App config into js/firebase-config.js.');
      return;
    }
    const email = el('auth-email').value.trim();
    const password = el('auth-password').value;
    if (!email || !password) { setAuthAlert('Enter your email address and password.'); return; }
    const button = el('auth-submit');
    button.disabled = true; button.textContent = authMode === 'signup' ? 'Creating account…' : 'Signing in…';
    setAuthAlert('');
    try {
      if (authMode === 'signup') await signUp(email, password);
      else await signIn(email, password);
      // Firebase's auth observer continues to the profile step or workspace.
    } catch (error) {
      setAuthAlert(firebaseErrorMessage(error));
      button.disabled = false;
      button.innerHTML = authMode === 'signup' ? 'Create account <span>→</span>' : 'Sign in <span>→</span>'; 
    }
  });

  el('reset-password').addEventListener('click', async () => {
    if (!firebaseReady()) { setAuthAlert('Connect Firebase first using SETUP-FIREBASE.md.'); return; }
    const email = el('auth-email').value.trim();
    if (!email) { setAuthAlert('Enter your email address first, then choose Forgot password.'); el('auth-email').focus(); return; }
    try { await resetPassword(email); setAuthAlert('Password reset email sent. Check your inbox.', 'success'); }
    catch (error) { setAuthAlert(firebaseErrorMessage(error)); }
  });

  el('profile-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!currentUser) return;
    const profile = {
      fullName: el('student-name').value.trim().replace(/\s+/g, ' '),
      division: el('student-division').value.trim().toUpperCase(),
      rollNumber: el('student-roll').value.trim(),
      studentId: el('student-id').value.trim()
    };
    if (!profile.fullName || !profile.division || !profile.rollNumber || !profile.studentId) {
      setProfileAlert('Please complete all four student details.'); return;
    }
    const button = el('profile-submit');
    button.disabled = true; button.textContent = 'Saving profile…';
    try {
      const saved = await saveStudentProfile(currentUser.uid, profile);
      showWorkspace(saved);
    } catch (error) {
      console.error('Profile save failed:', error);
      setProfileAlert(firebaseErrorMessage(error));
    } finally {
      button.disabled = false; button.innerHTML = 'Save profile and continue <span>→</span>' ;
    }
  });

  async function performSignOut() {
    try {
      if (unsubscribeReports) unsubscribeReports();
      unsubscribeReports = null;
      currentUser = null; currentProfile = null; items = [];
      await signOutCurrentUser();
      showAuthScreen();
    } catch (error) { showToast(firebaseErrorMessage(error), 'error'); }
  }
  el('signout-button').addEventListener('click', performSignOut);
  el('profile-signout').addEventListener('click', performSignOut);

  function startFirebaseSession() {
    if (!firebaseReady()) {
      showAuthScreen();
      el('firebase-config-note').classList.remove('hidden');
      el('auth-submit').disabled = false;
      return;
    }
    el('firebase-config-note').classList.add('hidden');
    initialiseFirebase();
    watchAuth(async (user) => {
      currentUser = user || null;
      items = [];
      if (unsubscribeReports) { unsubscribeReports(); unsubscribeReports = null; }
      if (!user) {
        currentProfile = null; items = []; showAuthScreen(); setAuthMode('signin');
        el('auth-submit').disabled = false;
        return;
      }
      try {
        const profile = await getStudentProfile(user.uid);
        if (!profile || !profile.fullName || !profile.division || !profile.rollNumber || !profile.studentId) {
          showProfileScreen(profile || {});
          return;
        }
        showWorkspace(profile);
      } catch (error) {
        console.error('Profile lookup failed:', error);
        showProfileScreen();
        setProfileAlert(firebaseErrorMessage(error));
      }
    }, (error) => setAuthAlert(firebaseErrorMessage(error)));
  }

  // Initialise icon placeholders and the first view.
  document.querySelectorAll('[data-icon]').forEach((node) => { node.innerHTML = svgIcon(node.dataset.icon); });
  const initialView = window.location.hash.replace('#', '');
  setView(['dashboard', 'browse', 'my-reports'].includes(initialView) ? initialView : 'dashboard');
  startFirebaseSession();
})();
