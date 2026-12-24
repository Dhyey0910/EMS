window.EMS = window.EMS || {};

EMS.employees = (function () {
  var cache = [];
  var deptCache = [];

  function actionsCell(emp) {
    var buttons = '';
    if (EMS.auth.can('employees', 'update')) {
      buttons += '<button data-act="edit" data-id="' + emp.id + '" class="icon-btn" title="Edit"><span class="icon" data-icon="edit"></span></button>';
    }
    if (EMS.auth.can('employees', 'assignDept')) {
      buttons += '<button data-act="dept" data-id="' + emp.id + '" class="icon-btn" title="Assign department"><span class="icon" data-icon="building"></span></button>';
    }
    if (EMS.auth.can('employees', 'assignManager')) {
      buttons += '<button data-act="manager" data-id="' + emp.id + '" class="icon-btn" title="Assign manager"><span class="icon" data-icon="link"></span></button>';
    }
    if (EMS.auth.can('employees', 'delete')) {
      buttons += '<button data-act="delete" data-id="' + emp.id + '" class="icon-btn icon-btn-danger" title="Delete"><span class="icon" data-icon="trash"></span></button>';
    }
    return buttons || '<span class="text-inksoft text-xs">—</span>';
  }

  function render() {
    var tbody = document.querySelector('#employees-table tbody');
    var search = document.getElementById('employees-search').value.trim().toLowerCase();
    var roleFilter = document.getElementById('employees-role-filter').value;

    var rows = cache.filter(function (emp) {
      var matchesSearch = !search || (emp.name || '').toLowerCase().indexOf(search) !== -1 || (emp.email || '').toLowerCase().indexOf(search) !== -1;
      var matchesRole = !roleFilter || emp.role === roleFilter;
      return matchesSearch && matchesRole;
    });

    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="7" class="table-empty">No employees match. Try a different search, or add one.</td></tr>';
      return;
    }

    tbody.innerHTML = rows.map(function (emp) {
      return (
        '<tr>' +
          '<td class="font-mono text-xs text-inksoft">' + EMS.ui.empId(emp.id) + '</td>' +
          '<td><div class="flex items-center gap-3">' +
            '<span class="avatar avatar-navy">' + EMS.ui.esc(EMS.ui.initials(emp.name)) + '</span>' +
            '<div><div class="font-medium">' + EMS.ui.esc(emp.name) + '</div><div class="text-xs text-inksoft">' + EMS.ui.esc(emp.email) + '</div></div>' +
          '</div></td>' +
          '<td>' + EMS.ui.roleBadge(emp.role) + '</td>' +
          '<td>' + EMS.ui.formatCurrency(emp.salary) + '</td>' +
          '<td class="font-mono text-xs">' + EMS.ui.formatDate(emp.joiningDate) + '</td>' +
          '<td class="font-mono text-xs">' + (emp.phoneNumber || '—') + '</td>' +
          '<td class="text-right whitespace-nowrap">' + actionsCell(emp) + '</td>' +
        '</tr>'
      );
    }).join('');
    EMS.paintIcons(tbody);
  }

  async function load() {
    var tbody = document.querySelector('#employees-table tbody');
    tbody.innerHTML = '<tr><td colspan="7" class="table-empty">Loading employees…</td></tr>';
    try {
      var results = await Promise.all([EMS.api.get('/employees'), EMS.api.get('/departments')]);
      cache = results[0];
      deptCache = results[1];
      render();
    } catch (e) {
      tbody.innerHTML = '<tr><td colspan="7" class="table-empty text-brick">' + EMS.ui.esc(e.message) + '</td></tr>';
    }
  }

  function pageActions() {
    var wrap = document.getElementById('page-actions');
    wrap.innerHTML = '';
    if (EMS.auth.can('employees', 'create')) {
      var btn = EMS.ui.el('<button class="btn-primary"><span class="icon" data-icon="plus"></span>Add employee</button>');
      btn.onclick = function () { openForm(null); };
      wrap.appendChild(btn);
      EMS.paintIcons(wrap);
    }
  }

  function openForm(employee) {
    var isEdit = !!employee;
    var form = EMS.ui.el(
      '<form class="form-grid">' +
        '<div><label class="field-label">Full name</label><input required name="name" class="input" value="' + (employee ? EMS.ui.esc(employee.name) : '') + '" /></div>' +
        '<div class="grid grid-cols-2 gap-3">' +
          '<div><label class="field-label">Email</label><input required type="email" name="email" class="input" value="' + (employee ? EMS.ui.esc(employee.email) : '') + '" /></div>' +
          '<div><label class="field-label">Phone</label><input name="phoneNumber" class="input" value="' + (employee ? EMS.ui.esc(employee.phoneNumber) : '') + '" /></div>' +
        '</div>' +
        '<div><label class="field-label">Password</label><input ' + (isEdit ? '' : 'required ') + 'type="password" minlength="6" name="password" class="input" placeholder="' + (isEdit ? 'Leave blank to keep current' : '') + '" /></div>' +
        '<div class="grid grid-cols-2 gap-3">' +
          '<div><label class="field-label">Role</label>' +
            '<select name="role" class="input" required>' +
              ['ADMIN', 'HR', 'MANAGER', 'EMPLOYEE'].map(function (r) {
                return '<option value="' + r + '"' + (employee && employee.role === r ? ' selected' : '') + '>' + r + '</option>';
              }).join('') +
            '</select>' +
          '</div>' +
          '<div><label class="field-label">Salary (₹/yr)</label><input required type="number" min="1" name="salary" class="input" value="' + (employee ? employee.salary : '') + '" /></div>' +
        '</div>' +
        '<div><label class="field-label">Joining date</label><input required type="date" name="joiningDate" class="input" value="' + (employee ? employee.joiningDate : '') + '" /></div>' +
        '<div id="employee-form-error" class="hidden text-sm text-brick bg-brick/5 border border-brick/20 rounded px-3 py-2"></div>' +
        '<div class="flex justify-end gap-2 pt-1">' +
          '<button type="button" class="btn-ghost" data-act="cancel">Cancel</button>' +
          '<button type="submit" class="btn-primary">' + (isEdit ? 'Save changes' : 'Add employee') + '</button>' +
        '</div>' +
      '</form>'
    );

    form.querySelector('[data-act="cancel"]').onclick = EMS.ui.closeModal;

    form.onsubmit = async function (ev) {
      ev.preventDefault();
      var fd = new FormData(form);
      var payload = {
        name: fd.get('name'),
        email: fd.get('email'),
        phoneNumber: Number(fd.get('phoneNumber')) || 0,
        password: fd.get('password') || null,
        role: fd.get('role'),
        salary: Number(fd.get('salary')),
        joiningDate: fd.get('joiningDate'),
      };
      var submitBtn = form.querySelector('button[type="submit"]');
      var errorBox = form.querySelector('#employee-form-error');
      errorBox.classList.add('hidden');
      EMS.ui.setBusy(submitBtn, true, 'Saving…');
      try {
        if (isEdit) {
          await EMS.api.put('/employees/' + employee.id, payload);
          EMS.ui.toast('Employee updated', 'success');
        } else {
          await EMS.api.post('/employees', payload);
          EMS.ui.toast('Employee added', 'success');
        }
        EMS.ui.closeModal();
        load();
      } catch (e) {
        errorBox.textContent = e.message;
        errorBox.classList.remove('hidden');
        EMS.ui.setBusy(submitBtn, false);
      }
    };

    EMS.ui.openModal(isEdit ? 'Edit employee' : 'Add employee', form);
  }

  function openAssign(kind, employeeId) {
    var isDept = kind === 'dept';
    var options = isDept
      ? deptCache.map(function (d) { return '<option value="' + d.id + '">' + EMS.ui.esc(d.name) + '</option>'; }).join('')
      : cache.filter(function (e) { return e.id !== employeeId; })
             .map(function (e) { return '<option value="' + e.id + '">' + EMS.ui.esc(e.name) + ' (' + EMS.ui.empId(e.id) + ')</option>'; }).join('');

    if (isDept && !deptCache.length) {
      EMS.ui.toast('Add a department first', 'error');
      return;
    }

    var form = EMS.ui.el(
      '<form class="form-grid">' +
        '<div><label class="field-label">' + (isDept ? 'Department' : 'Manager') + '</label>' +
          '<select name="targetId" required class="input">' + options + '</select>' +
        '</div>' +
        '<p class="text-xs text-inksoft -mt-1">The API confirms this, but its response doesn\'t include the link back, so it won\'t show up in the table.</p>' +
        '<div class="flex justify-end gap-2 pt-1">' +
          '<button type="button" class="btn-ghost" data-act="cancel">Cancel</button>' +
          '<button type="submit" class="btn-primary">Assign</button>' +
        '</div>' +
      '</form>'
    );
    form.querySelector('[data-act="cancel"]').onclick = EMS.ui.closeModal;
    form.onsubmit = async function (ev) {
      ev.preventDefault();
      var targetId = new FormData(form).get('targetId');
      var path = isDept
        ? '/employees/' + employeeId + '/department/' + targetId
        : '/employees/' + employeeId + '/manager/' + targetId;
      try {
        await EMS.api.put(path, {});
        EMS.ui.toast(isDept ? 'Department assigned' : 'Manager assigned', 'success');
        EMS.ui.closeModal();
      } catch (e) {
        EMS.ui.toast(e.message, 'error');
      }
    };
    EMS.ui.openModal(isDept ? 'Assign department' : 'Assign manager', form);
  }

  async function handleDelete(id) {
    var ok = await EMS.ui.confirmDialog('This permanently deletes the employee record. This can\'t be undone.');
    if (!ok) return;
    try {
      await EMS.api.del('/employees/' + id);
      EMS.ui.toast('Employee deleted', 'success');
      load();
    } catch (e) {
      EMS.ui.toast(e.message, 'error');
    }
  }

  function wireControls() {
    document.getElementById('employees-search').oninput = render;
    document.getElementById('employees-role-filter').onchange = render;

    document.querySelector('#employees-table tbody').addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-act]');
      if (!btn) return;
      var id = Number(btn.dataset.id);
      var emp = cache.find(function (x) { return x.id === id; });
      if (btn.dataset.act === 'edit') openForm(emp);
      if (btn.dataset.act === 'dept') openAssign('dept', id);
      if (btn.dataset.act === 'manager') openAssign('manager', id);
      if (btn.dataset.act === 'delete') handleDelete(id);
    });
  }

  var wired = false;
  function activate() {
    pageActions();
    if (!wired) { wireControls(); wired = true; }
    load();
  }

  return { activate: activate };
})();
