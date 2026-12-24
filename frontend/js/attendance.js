window.EMS = window.EMS || {};

EMS.attendance = (function () {
  var cache = [];
  var empCache = [];

  function actionsCell(rec) {
    var buttons = '';
    if (EMS.auth.can('attendance', 'update')) {
      buttons += '<button data-act="edit" data-id="' + rec.id + '" class="icon-btn" title="Edit"><span class="icon" data-icon="edit"></span></button>';
    }
    if (EMS.auth.can('attendance', 'assignEmployee')) {
      buttons += '<button data-act="assign" data-id="' + rec.id + '" class="icon-btn" title="Assign employee"><span class="icon" data-icon="link"></span></button>';
    }
    if (EMS.auth.can('attendance', 'delete')) {
      buttons += '<button data-act="delete" data-id="' + rec.id + '" class="icon-btn icon-btn-danger" title="Delete"><span class="icon" data-icon="trash"></span></button>';
    }
    return buttons || '<span class="text-inksoft text-xs">—</span>';
  }

  function render() {
    var tbody = document.querySelector('#attendance-table tbody');
    if (!cache.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="table-empty">No attendance records yet.</td></tr>';
      return;
    }
    var sorted = cache.slice().sort(function (a, b) { return (a.date < b.date ? 1 : -1); });
    tbody.innerHTML = sorted.map(function (r) {
      return (
        '<tr>' +
          '<td class="font-mono text-xs text-inksoft">#' + r.id + '</td>' +
          '<td>' + EMS.ui.esc(r.employeeName || '—') + '</td>' +
          '<td class="font-mono text-xs">' + EMS.ui.formatDate(r.date) + '</td>' +
          '<td class="font-mono text-xs">' + EMS.ui.formatTime(r.checkIn) + '</td>' +
          '<td class="font-mono text-xs">' + EMS.ui.formatTime(r.checkOut) + '</td>' +
          '<td>' + EMS.ui.attendanceBadge(r.status) + '</td>' +
          '<td class="text-right whitespace-nowrap">' + actionsCell(r) + '</td>' +
        '</tr>'
      );
    }).join('');
    EMS.paintIcons(tbody);
  }

  async function load() {
    var tbody = document.querySelector('#attendance-table tbody');
    tbody.innerHTML = '<tr><td colspan="7" class="table-empty">Loading attendance…</td></tr>';
    try {
      var results = await Promise.all([EMS.api.get('/attendances'), EMS.api.get('/employees')]);
      cache = results[0];
      empCache = results[1];
      render();
    } catch (e) {
      tbody.innerHTML = '<tr><td colspan="7" class="table-empty text-brick">' + EMS.ui.esc(e.message) + '</td></tr>';
    }
  }

  function pageActions() {
    var wrap = document.getElementById('page-actions');
    wrap.innerHTML = '';
    if (EMS.auth.can('attendance', 'create')) {
      var btn = EMS.ui.el('<button class="btn-primary"><span class="icon" data-icon="plus"></span>Log attendance</button>');
      btn.onclick = function () { openForm(null); };
      wrap.appendChild(btn);
      EMS.paintIcons(wrap);
    }
  }

  function toTimeInputValue(t) { return t ? t.slice(0, 5) : ''; }
  function toApiTime(v) { return v ? v + ':00' : null; }

  function openForm(rec) {
    var isEdit = !!rec;
    var form = EMS.ui.el(
      '<form class="form-grid">' +
        '<div><label class="field-label">Employee</label><select name="employeeId" required class="input">' +
          empCache.map(function (e) {
            return '<option value="' + e.id + '"' + (rec && rec.employeeId === e.id ? ' selected' : '') + '>' + EMS.ui.esc(e.name) + '</option>';
          }).join('') +
        '</select></div>' +
        '<div><label class="field-label">Date</label><input required type="date" name="date" class="input" value="' + (rec ? rec.date : '') + '" /></div>' +
        '<div class="grid grid-cols-2 gap-3">' +
          '<div><label class="field-label">Check in</label><input type="time" name="checkIn" class="input" value="' + (rec ? toTimeInputValue(rec.checkIn) : '') + '" /></div>' +
          '<div><label class="field-label">Check out</label><input type="time" name="checkOut" class="input" value="' + (rec ? toTimeInputValue(rec.checkOut) : '') + '" /></div>' +
        '</div>' +
        '<div><label class="field-label">Status</label>' +
          '<select name="status" required class="input">' +
            ['PRESENT', 'ABSENT', 'LATE', 'HALF_DAY'].map(function (s) {
              return '<option value="' + s + '"' + (rec && rec.status === s ? ' selected' : '') + '>' + s.replace('_', ' ') + '</option>';
            }).join('') +
          '</select>' +
        '</div>' +
        '<div id="att-form-error" class="hidden text-sm text-brick bg-brick/5 border border-brick/20 rounded px-3 py-2"></div>' +
        '<div class="flex justify-end gap-2 pt-1">' +
          '<button type="button" class="btn-ghost" data-act="cancel">Cancel</button>' +
          '<button type="submit" class="btn-primary">' + (isEdit ? 'Save changes' : 'Log attendance') + '</button>' +
        '</div>' +
      '</form>'
    );
    form.querySelector('[data-act="cancel"]').onclick = EMS.ui.closeModal;
    form.onsubmit = async function (ev) {
      ev.preventDefault();
      var fd = new FormData(form);
      var payload = {
        date: fd.get('date'),
        checkIn: toApiTime(fd.get('checkIn')),
        checkOut: toApiTime(fd.get('checkOut')),
        status: fd.get('status'),
        employeeId: Number(fd.get('employeeId')) || null,
      };
      var submitBtn = form.querySelector('button[type="submit"]');
      var errorBox = form.querySelector('#att-form-error');
      EMS.ui.setBusy(submitBtn, true, 'Saving…');
      try {
        if (isEdit) {
          await EMS.api.put('/attendances/' + rec.id, payload);
          EMS.ui.toast('Attendance updated', 'success');
        } else {
          await EMS.api.post('/attendances', payload);
          EMS.ui.toast('Attendance logged', 'success');
        }
        EMS.ui.closeModal();
        load();
      } catch (e) {
        errorBox.textContent = e.message;
        errorBox.classList.remove('hidden');
        EMS.ui.setBusy(submitBtn, false);
      }
    };
    EMS.ui.openModal(isEdit ? 'Edit attendance record' : 'Log attendance', form);
  }

  function openAssign(attendanceId) {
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
        await EMS.api.put('/attendances/' + attendanceId + '/employee/' + employeeId, {});
        EMS.ui.toast('Employee assigned to record', 'success');
        EMS.ui.closeModal();
        load();
      } catch (e) {
        EMS.ui.toast(e.message, 'error');
      }
    };
    EMS.ui.openModal('Assign employee', form);
  }

  async function handleDelete(id) {
    var ok = await EMS.ui.confirmDialog('This permanently deletes the attendance record.');
    if (!ok) return;
    try {
      await EMS.api.del('/attendances/' + id);
      EMS.ui.toast('Attendance record deleted', 'success');
      load();
    } catch (e) {
      EMS.ui.toast(e.message, 'error');
    }
  }

  var wired = false;
  function wireControls() {
    document.querySelector('#attendance-table tbody').addEventListener('click', function (e) {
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
