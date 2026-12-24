window.EMS = window.EMS || {};

EMS.ui = (function () {

  function esc(value) {
    return String(value === null || value === undefined ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function toast(message, type) {
    type = type || 'info';
    var container = document.getElementById('toast-container');
    var el = document.createElement('div');
    el.className = 'toast toast-' + type + ' bg-surface shadow-lg border rounded-lg px-4 py-3 text-sm font-medium text-ink';
    el.textContent = message;
    container.appendChild(el);
    requestAnimationFrame(function () { el.classList.add('toast-in'); });
    setTimeout(function () {
      el.classList.remove('toast-in');
      setTimeout(function () { el.remove(); }, 200);
    }, 4200);
  }

  function openModal(title, bodyEl) {
    document.getElementById('modal-title').textContent = title;
    var body = document.getElementById('modal-body');
    body.innerHTML = '';
    body.appendChild(bodyEl);
    document.getElementById('modal-backdrop').classList.remove('hidden');
    EMS.paintIcons(document.getElementById('modal-backdrop'));
  }

  function closeModal() {
    document.getElementById('modal-backdrop').classList.add('hidden');
    document.getElementById('modal-body').innerHTML = '';
  }

  function confirmDialog(message, confirmLabel) {
    return new Promise(function (resolve) {
      var wrap = document.createElement('div');
      wrap.innerHTML =
        '<p class="text-sm text-inksoft mb-5 leading-relaxed">' + message + '</p>' +
        '<div class="flex justify-end gap-2">' +
          '<button id="confirm-cancel" class="btn-ghost">Cancel</button>' +
          '<button id="confirm-ok" class="btn-danger">' + (confirmLabel || 'Delete') + '</button>' +
        '</div>';
      openModal('Are you sure?', wrap);
      wrap.querySelector('#confirm-cancel').onclick = function () { closeModal(); resolve(false); };
      wrap.querySelector('#confirm-ok').onclick = function () { closeModal(); resolve(true); };
    });
  }

  function badge(text, tone) {
    return '<span class="badge badge-' + tone + '">' + text + '</span>';
  }

  var ROLE_TONE = { ADMIN: 'copper', HR: 'navy', MANAGER: 'ochre', EMPLOYEE: 'moss' };
  var ATT_TONE = { PRESENT: 'moss', ABSENT: 'brick', LATE: 'ochre', HALF_DAY: 'navy' };
  var LEAVE_TONE = { PENDING: 'ochre', APPROVED: 'moss', REJECTED: 'brick', CANCELLED: 'slate' };

  function roleBadge(role) { return badge(role, ROLE_TONE[role] || 'slate'); }
  function attendanceBadge(s) { return badge(s.replace('_', ' '), ATT_TONE[s] || 'slate'); }
  function leaveBadge(s) { return badge(s, LEAVE_TONE[s] || 'slate'); }

  function formatCurrency(n) {
    if (n === null || n === undefined) return '—';
    return '₹' + Number(n).toLocaleString('en-IN');
  }

  function formatDate(d) {
    if (!d) return '—';
    var dt = new Date(d + 'T00:00:00');
    if (isNaN(dt.getTime())) return d;
    return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function formatTime(t) {
    if (!t) return '—';
    return t.slice(0, 5);
  }

  function empId(id) {
    return 'EMP-' + String(id).padStart(4, '0');
  }

  function initials(name) {
    if (!name) return '?';
    return name.split(' ').filter(Boolean).slice(0, 2).map(function (w) { return w[0].toUpperCase(); }).join('');
  }

  function el(html) {
    var t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstChild;
  }

  function setBusy(btn, busy, busyLabel) {
    if (busy) {
      btn.dataset.originalLabel = btn.innerHTML;
      btn.innerHTML = busyLabel || 'Please wait…';
      btn.disabled = true;
    } else {
      btn.innerHTML = btn.dataset.originalLabel || btn.innerHTML;
      btn.disabled = false;
    }
  }

  return {
    esc: esc, toast: toast, openModal: openModal, closeModal: closeModal, confirmDialog: confirmDialog,
    badge: badge, roleBadge: roleBadge, attendanceBadge: attendanceBadge, leaveBadge: leaveBadge,
    formatCurrency: formatCurrency, formatDate: formatDate, formatTime: formatTime,
    empId: empId, initials: initials, el: el, setBusy: setBusy,
  };
})();

document.addEventListener('click', function (e) {
  if (e.target.id === 'modal-close' || e.target.closest('#modal-close')) EMS.ui.closeModal();
  if (e.target.id === 'modal-backdrop') EMS.ui.closeModal();
});
