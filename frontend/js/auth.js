window.EMS = window.EMS || {};

EMS.auth = (function () {
  var TOKEN_KEY = 'ems_token';

  function decode(token) {
    try {
      var payload = token.split('.')[1];
      var b64 = payload.replace(/-/g, '+').replace(/_/g, '/');
      var json = decodeURIComponent(
        atob(b64)
          .split('')
          .map(function (c) { return '%' + c.charCodeAt(0).toString(16).padStart(2, '0'); })
          .join('')
      );
      return JSON.parse(json);
    } catch (e) {
      return null;
    }
  }

  function getToken() { return localStorage.getItem(TOKEN_KEY); }

  function getClaims() {
    var t = getToken();
    return t ? decode(t) : null;
  }

  function getRole() {
    var c = getClaims();
    return c ? c.role : null;
  }

  function getEmail() {
    var c = getClaims();
    return c ? c.sub : null;
  }

  function isAuthenticated() {
    var c = getClaims();
    if (!c || !c.exp) return false;
    return Date.now() < c.exp * 1000;
  }

  async function login(email, password) {
    var res = await EMS.api.login(email, password);
    localStorage.setItem(TOKEN_KEY, res.token);
  }

  function logout() {
    localStorage.removeItem(TOKEN_KEY);
    if (EMS.app) EMS.app.showLogin();
  }

  // Mirrors com.ems.employee.config.SecurityConfig exactly, so the UI only
  // shows actions a role is actually allowed to perform.
  var ALL = ['ADMIN', 'HR', 'MANAGER', 'EMPLOYEE'];
  var PERMS = {
    employees: {
      view: ALL,
      create: ['ADMIN', 'HR'],
      update: ['ADMIN', 'HR'],
      assignDept: ['ADMIN', 'HR'],
      assignManager: ['ADMIN', 'HR', 'MANAGER'],
      delete: ['ADMIN'],
    },
    departments: {
      view: ALL,
      create: ['ADMIN', 'HR'],
      update: ['ADMIN', 'HR'],
      delete: ['ADMIN'],
    },
    attendance: {
      view: ALL,
      create: ['ADMIN', 'HR', 'MANAGER'],
      update: ['ADMIN', 'HR', 'MANAGER'],
      assignEmployee: ['ADMIN', 'HR', 'MANAGER'],
      delete: ['ADMIN', 'HR'],
    },
    leaves: {
      view: ALL,
      create: ALL,
      update: ['ADMIN', 'HR', 'MANAGER'],
      assignEmployee: ['ADMIN', 'HR', 'MANAGER'],
      delete: ['ADMIN', 'HR'],
    },
  };

  function can(moduleName, action) {
    var role = getRole();
    if (!role) return false;
    var rule = PERMS[moduleName] && PERMS[moduleName][action];
    return !!rule && rule.indexOf(role) !== -1;
  }

  return { login: login, logout: logout, getToken: getToken, getRole: getRole, getEmail: getEmail, isAuthenticated: isAuthenticated, can: can };
})();
