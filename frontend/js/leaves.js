window.EMS = window.EMS || {};

EMS.leaves = (function () {
  var cache = [];
  var empCache = [];

  function actionsCell(rec) {
    var buttons = '';
    if (EMS.auth.can('leaves', 'update')) {
      buttons += '<button data-act="edit" data-id="' + rec.id + '" class="icon-btn" title="Edit"><span class="icon" data-icon="edit"></span></button>';
    }
    if (EMS.auth.can('leaves', 'assignEmployee')) {
      buttons += '<button data-act="assign" data-id="' + rec.id + '" class="icon-btn" title="Assign employee"><span class="icon" data-icon="link"></span></button>';
    }
    if (EMS.auth.can('leaves', 'delete')) {
      buttons += '<button data-act="delete" data-id="' + rec.id + '" class="icon-btn icon-btn-danger" title="Delete"><span class="icon" data-icon="trash"></span></button>';
    }
    return buttons || '<span class="text-inksoft text-xs">—</span>';
  }

  function render() {
    var tbody = document.querySelector('#leaves-table tbody');
    if (!cache.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="table-empty">No leave requests yet.</td></tr>';
      return;
    }
    tbody.innerHTML = cache.map(function (r) {
      return (
        '<tr>' +
          '<td class="font-mono text-xs text-inksoft">#' + r.id + '</td>' +
          '<td>' + EMS.ui.esc(r.employeeName || '—') + '</td>' +
          '<td class="font-mono text-xs">' + EMS.ui.formatDate(r.startDate) + ' → ' + EMS.ui.formatDate(r.endDate) + '</td>' +
          '<td class="max-w-xs truncate" title="' + EMS.ui.esc(r.reason) + '">' + EMS.ui.esc(r.reason) + '</td>' +
          '<td>' + EMS.ui.leaveBadge(r.status) + '</td>' +
          '<td class="text-right whitespace-nowrap">' + actionsCell(r) + '</td>' +
        '</tr>'
      );
    }).join('');
    EMS.paintIcons(tbody);
  }

  async function load() {
    var tbody = document.querySelector('#leaves-table tbody');
    tbody.innerHTML = '<tr><td colspan="6" class="table-empty">Loading leave requests…</td></tr>';
    try {
      var results = await Promise.all([EMS.api.get('/leave-requests'), EMS.api.get('/employees')]);
      cache = results[0];
      empCache = results[1];
      render();
    } catch (e) {
      tbody.innerHTML = '<tr><td colspan="6" class="table-empty text-brick">' + EMS.ui.esc(e.message) + '</td></tr>';
    }
  }

  function pageActions() {
    var wrap = document.getElementById('page-actions');
    wrap.innerHTML = '';
    if (EMS.auth.can('leaves', 'create')) {
      var btn = EMS.ui.el('<button class="btn-primary"><span class="icon" data-icon="plus"></span>New request</button>');
      btn.onclick = function () { openForm(null); };
      wrap.appendChild(btn);
      EMS.paintIcons(wrap);
    }
  }

  function openForm(rec) {
    var isEdit = !!rec;
    var canSetStatus = EMS.auth.can('leaves', 'update');
    var form = EMS.ui.el(
      '<form class="form-grid">' +
        (canSetStatus ? '<div><label class="field-label">Employee</label><select name="employeeId" required class="input">' +
          empCache.map(function (e) {
            return '<option value="' + e.id + '"' + (rec && rec.employeeId === e.id ? ' selected' : '') + '>' + EMS.ui.esc(e.name) + '</option>';
          }).join('') +
        '</select></div>' : '') +
        '<div class="grid grid-cols-2 gap-3">' +
          '<div><label class="field-label">Start date</label><input required type="date" name="startDate" class="input" value="' + (rec ? rec.startDate : '') + '" /></div>' +
          '<div><label class="field-label">End date</label><input required type="date" name="endDate" class="input" value="' + (rec ? rec.endDate : '') + '" /></div>' +
        '</div>' +
        '<div><label class="field-label">Reason</label><textarea required name="reason" rows="3" class="input">' + (rec ? EMS.ui.esc(rec.reason) : '') + '</textarea></div>' +
        (canSetStatus
          ? '<div><label class="field-label">Status</label><select name="status" required class="input">' +
              ['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED'].map(function (s) {
                return '<option value="' + s + '"' + (rec && rec.status === s ? ' selected' : '') + '>' + s + '</option>';
              }).join('') +
            '</select></div>'
          : '<input type="hidden" name="status" value="PENDING" />') +
        '<div id="leave-form-error" class="hidden text-sm text-brick bg-brick/5 border border-brick/20 rounded px-3 py-2"></div>' +
        '<div class="flex justify-end gap-2 pt-1">' +
          '<button type="button" class="btn-ghost" data-act="cancel">Cancel</button>' +
          '<button type="submit" class="btn-primary">' + (isEdit ? 'Save changes' : 'Submit request') + '</button>' +
        '</div>' +
      '</form>'
    );
    form.querySelector('[data-act="cancel"]').onclick = EMS.ui.closeModal;
    form.onsubmit = async function (ev) {
      ev.preventDefault();
      var fd = new FormData(form);
      var payload = {
        startDate: fd.get('startDate'),
        endDate: fd.get('endDate'),
        reason: fd.get('reason'),
        status: fd.get('status'),
        employeeId: Number(fd.get('employeeId')) || null,
      };
      var submitBtn = form.querySelector('button[type="submit"]');
      var errorBox = form.querySelector('#leave-form-error');
      EMS.ui.setBusy(submitBtn, true, 'Saving…');
      try {
        if (isEdit) {
          await EMS.api.put('/leave-requests/' + rec.id, payload);
          EMS.ui.toast('Leave request updated', 'success');
        } else {
          await EMS.api.post('/leave-requests', payload);
          EMS.ui.toast('Leave request submitted', 'success');
        }
        EMS.ui.closeModal();
        load();
      } catch (e) {
        errorBox.textContent = e.message;
        errorBox.classList.remove('hidden');
        EMS.ui.setBusy(submitBtn, false);
      }
    };
    EMS.ui.openModal(isEdit ? 'Edit leave request' : 'New leave request', form);
  }

  function openAssign(leaveId) {
    if (!empCache.length) { EMS.ui.toast('Add an employee first', 'error'); return; }
    var options = empCache.map(function (e) { return '<option value="' + e.id + '">' + EMS.ui.esc(e.name) + ' (' + EMS.ui.empId(e.id) + ')</option>'; }).join('');
    var form = EMS.ui.el(
      '<form class="form-grid">' +
        '<div><label class="field-label">Employee</label><select name="employeeId" required class="input">' + options + '</select></div>' +
        '' +
        '<div class="flex justify-end gap-2 pt-1">' +
          '<button type="button" class="btn-ghost" data-act="cancel">Cancel</button>' +
          '<button type="submit" class="btn-primary">Assign</button>' +
        '</div>' +
      '</form>'
    );
    form.querySelector('[data-act="cancel"]').onclick = EMS.ui.closeModal;
    form.onsubmit = async function (ev) {
      ev.preventDefault();
      var employeeId = new FormData(form).get('employeeId');
      try {
        await EMS.api.put('/leave-requests/' + leaveId + '/employee/' + employeeId, {});
        EMS.ui.toast('Employee assigned to request', 'success');
        EMS.ui.closeModal();
        load();
      } catch (e) {
        EMS.ui.toast(e.message, 'error');
      }
    };
    EMS.ui.openModal('Assign employee', form);
  }

  async function handleDelete(id) {
    var ok = await EMS.ui.confirmDialog('This permanently deletes the leave request.');
    if (!ok) return;
    try {
      await EMS.api.del('/leave-requests/' + id);
      EMS.ui.toast('Leave request deleted', 'success');
      load();
    } catch (e) {
      EMS.ui.toast(e.message, 'error');
    }
  }

  var wired = false;
  function wireControls() {
    document.querySelector('#leaves-table tbody').addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-act]');
      if (!btn) return;
      var id = Number(btn.dataset.id);
      var rec = cache.find(function (x) { return x.id === id; });
      if (btn.dataset.act === 'edit') openForm(rec);
      if (btn.dataset.act === 'assign') openAssign(id);
      if (btn.dataset.act === 'delete') handleDelete(id);
    });
  }

  function activate() {
    pageActions();
    if (!wired) { wireControls(); wired = true; }
    load();
  }

  return { activate: activate };
})();
