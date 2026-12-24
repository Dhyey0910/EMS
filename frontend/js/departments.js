window.EMS = window.EMS || {};

EMS.departments = (function () {
  var cache = [];

  function render() {
    var grid = document.getElementById('departments-grid');
    if (!cache.length) {
      grid.innerHTML = '<p class="table-empty col-span-full">No departments yet.</p>';
      return;
    }
    grid.innerHTML = cache.map(function (d) {
      var actions = '';
      if (EMS.auth.can('departments', 'update')) {
        actions += '<button data-act="edit" data-id="' + d.id + '" class="icon-btn" title="Edit"><span class="icon" data-icon="edit"></span></button>';
      }
      if (EMS.auth.can('departments', 'delete')) {
        actions += '<button data-act="delete" data-id="' + d.id + '" class="icon-btn icon-btn-danger" title="Delete"><span class="icon" data-icon="trash"></span></button>';
      }
      return (
        '<div class="panel flex items-start justify-between gap-3">' +
          '<div>' +
            '<div class="font-mono text-xs text-inksoft mb-1">DEPT-' + String(d.id).padStart(3, '0') + '</div>' +
            '<div class="font-display font-600 text-base">' + EMS.ui.esc(d.name) + '</div>' +
          '</div>' +
          '<div class="flex gap-1">' + actions + '</div>' +
        '</div>'
      );
    }).join('');
    EMS.paintIcons(grid);
  }

  async function load() {
    var grid = document.getElementById('departments-grid');
    grid.innerHTML = '<p class="table-empty col-span-full">Loading departments…</p>';
    try {
      cache = await EMS.api.get('/departments');
      render();
    } catch (e) {
      grid.innerHTML = '<p class="table-empty text-brick col-span-full">' + EMS.ui.esc(e.message) + '</p>';
    }
  }

  function pageActions() {
    var wrap = document.getElementById('page-actions');
    wrap.innerHTML = '';
    if (EMS.auth.can('departments', 'create')) {
      var btn = EMS.ui.el('<button class="btn-primary"><span class="icon" data-icon="plus"></span>Add department</button>');
      btn.onclick = function () { openForm(null); };
      wrap.appendChild(btn);
      EMS.paintIcons(wrap);
    }
  }

  function openForm(dept) {
    var isEdit = !!dept;
    var form = EMS.ui.el(
      '<form class="form-grid">' +
        '<div><label class="field-label">Department name</label><input required name="name" class="input" value="' + (dept ? EMS.ui.esc(dept.name) : '') + '" /></div>' +
        '<div id="dept-form-error" class="hidden text-sm text-brick bg-brick/5 border border-brick/20 rounded px-3 py-2"></div>' +
        '<div class="flex justify-end gap-2 pt-1">' +
          '<button type="button" class="btn-ghost" data-act="cancel">Cancel</button>' +
          '<button type="submit" class="btn-primary">' + (isEdit ? 'Save changes' : 'Add department') + '</button>' +
        '</div>' +
      '</form>'
    );
    form.querySelector('[data-act="cancel"]').onclick = EMS.ui.closeModal;
    form.onsubmit = async function (ev) {
      ev.preventDefault();
      var name = new FormData(form).get('name');
      var submitBtn = form.querySelector('button[type="submit"]');
      var errorBox = form.querySelector('#dept-form-error');
      EMS.ui.setBusy(submitBtn, true, 'Saving…');
      try {
        if (isEdit) {
          await EMS.api.put('/departments/' + dept.id, { name: name });
          EMS.ui.toast('Department updated', 'success');
        } else {
          await EMS.api.post('/departments', { name: name });
          EMS.ui.toast('Department added', 'success');
        }
        EMS.ui.closeModal();
        load();
      } catch (e) {
        errorBox.textContent = e.message;
        errorBox.classList.remove('hidden');
        EMS.ui.setBusy(submitBtn, false);
      }
    };
    EMS.ui.openModal(isEdit ? 'Edit department' : 'Add department', form);
  }

  async function handleDelete(id) {
    var ok = await EMS.ui.confirmDialog('Employees assigned to this department will keep their record, but lose the department link.');
    if (!ok) return;
    try {
      await EMS.api.del('/departments/' + id);
      EMS.ui.toast('Department deleted', 'success');
      load();
    } catch (e) {
      EMS.ui.toast(e.message, 'error');
    }
  }

  var wired = false;
  function wireControls() {
    document.getElementById('departments-grid').addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-act]');
      if (!btn) return;
      var id = Number(btn.dataset.id);
      var dept = cache.find(function (x) { return x.id === id; });
      if (btn.dataset.act === 'edit') openForm(dept);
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
