window.EMS = window.EMS || {};

EMS.app = (function () {
  var VIEWS = {
    dashboard: { title: 'Dashboard', subtitle: 'An overview of your workforce.', module: 'dashboard', method: 'load' },
    employees: { title: 'Employees', subtitle: 'Add, edit and manage employee records.', module: 'employees', method: 'activate' },
    departments: { title: 'Departments', subtitle: 'Organize your workforce into departments.', module: 'departments', method: 'activate' },
    attendance: { title: 'Attendance', subtitle: 'Daily check-in and check-out records.', module: 'attendance', method: 'activate' },
    leaves: { title: 'Leave requests', subtitle: 'Track and action leave applications.', module: 'leaves', method: 'activate' },
  };

  function showLogin() {
    document.getElementById('view-app').classList.add('hidden');
    document.getElementById('view-login').classList.remove('hidden');
    var pwd = document.getElementById('login-password');
    if (pwd) pwd.value = '';
    var errBox = document.getElementById('login-error');
    errBox.classList.add('hidden');
  }

  function showApp() {
    document.getElementById('view-login').classList.add('hidden');
    document.getElementById('view-app').classList.remove('hidden');

    var email = EMS.auth.getEmail();
    var role = EMS.auth.getRole();
    document.getElementById('user-email').textContent = email || '';
    document.getElementById('user-role').textContent = role || '';
    document.getElementById('user-avatar').textContent = EMS.ui.initials(email || '?');

    EMS.paintIcons(document.getElementById('view-app'));
    goTo('dashboard');
  }

  function goTo(viewName) {
    var view = VIEWS[viewName];
    if (!view) return;

    document.querySelectorAll('.nav-link').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.view === viewName);
    });
    document.querySelectorAll('.view-section').forEach(function (sec) {
      sec.classList.add('hidden');
    });
    document.getElementById('section-' + viewName).classList.remove('hidden');
    document.getElementById('page-title').textContent = view.title;
    document.getElementById('page-subtitle').textContent = view.subtitle;

    EMS[view.module][view.method]();
  }

  function wireLogin() {
    var apiInput = document.getElementById('api-base-input');
    apiInput.value = window.EMS_CONFIG.API_BASE_URL;
    apiInput.onchange = function () {
      var v = apiInput.value.trim().replace(/\/+$/, '') || 'http://localhost:8080';
      apiInput.value = v;
      window.EMS_CONFIG.API_BASE_URL = v;
      localStorage.setItem('ems_api_base', v);
    };

    document.getElementById('login-form').addEventListener('submit', async function (ev) {
      ev.preventDefault();
      var email = document.getElementById('login-email').value.trim();
      var password = document.getElementById('login-password').value;
      var errBox = document.getElementById('login-error');
      var submitBtn = document.getElementById('login-submit');
      errBox.classList.add('hidden');
      EMS.ui.setBusy(submitBtn, true, 'Signing in…');
      try {
        await EMS.auth.login(email, password);
        showApp();
      } catch (e) {
        errBox.textContent = e.message;
        errBox.classList.remove('hidden');
      } finally {
        EMS.ui.setBusy(submitBtn, false);
      }
    });
  }

  function wireNav() {
    document.querySelectorAll('.nav-link').forEach(function (btn) {
      btn.addEventListener('click', function () { goTo(btn.dataset.view); });
    });
    document.getElementById('logout-btn').addEventListener('click', function () {
      EMS.auth.logout();
      EMS.ui.toast('Signed out', 'info');
    });
  }

  function init() {
    EMS.paintIcons(document.body);
    wireLogin();
    wireNav();
    if (EMS.auth.isAuthenticated()) {
      showApp();
    } else {
      showLogin();
    }
  }

  document.addEventListener('DOMContentLoaded', init);

  return { showLogin: showLogin, showApp: showApp, goTo: goTo };
})();
