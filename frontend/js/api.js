window.EMS = window.EMS || {};

EMS.api = (function () {
  function baseUrl() {
    return window.EMS_CONFIG.API_BASE_URL.replace(/\/+$/, '');
  }

  async function request(path, opts) {
    opts = opts || {};
    var method = opts.method || 'GET';
    var body = opts.body;
    var auth = opts.auth !== false;

    var headers = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (auth) {
      var token = EMS.auth.getToken();
      if (token) headers['Authorization'] = 'Bearer ' + token;
    }

    var res;
    try {
      res = await fetch(baseUrl() + path, {
        method: method,
        headers: headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });
    } catch (networkErr) {
      throw new Error(
        'Could not reach the backend at ' + baseUrl() +
        '. Make sure the Spring Boot app is running and check the backend URL on the login screen.'
      );
    }

    if (res.status === 401) {
      var wasAuthed = EMS.auth.isAuthenticated();
      EMS.auth.logout();
      throw new Error(wasAuthed ? 'Your session has expired. Please sign in again.' : 'Invalid email or password.');
    }

    if (res.status === 204) return null;

    var text = await res.text();
    var data = null;
    if (text) {
      try { data = JSON.parse(text); } catch (e) { data = text; }
    }

    if (!res.ok) {
      var message = 'Request failed (' + res.status + ')';
      if (res.status === 403 && !(typeof data === 'string' && data.trim())) {
        message = "You don't have permission to do that.";
      } else if (data) {
        if (typeof data === 'string' && data.trim()) message = data;
        else if (data && data.detail) message = data.detail;
        else if (data && data.message) message = data.message;
        else if (data && data.error) message = data.error;
      }
      var err = new Error(message);
      err.status = res.status;
      throw err;
    }

    return data;
  }

  return {
    get: function (path) { return request(path); },
    post: function (path, body) { return request(path, { method: 'POST', body: body }); },
    put: function (path, body) { return request(path, { method: 'PUT', body: body }); },
    del: function (path) { return request(path, { method: 'DELETE' }); },
    login: function (email, password) {
      return request('/auth/login', { method: 'POST', body: { email: email, password: password }, auth: false });
    },
  };
})();
