window.EMS = window.EMS || {};

EMS.dashboard = (function () {
  var roleChart = null;
  var attChart = null;

  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function statBlock(label, value, tone, icon) {
    var toneColor = { copper: '#C1652F', navy: '#1E2A44', moss: '#2F6E5B', ochre: '#B8862F' }[tone];
    return (
      '<div class="stat-block" style="border-left-color:' + toneColor + '">' +
        '<div class="flex items-center justify-between">' +
          '<span class="stat-value">' + value + '</span>' +
          '<span class="icon" style="color:' + toneColor + '" data-icon="' + icon + '"></span>' +
        '</div>' +
        '<div class="stat-label">' + label + '</div>' +
      '</div>'
    );
  }

  async function load() {
    var container = document.getElementById('stat-blocks');
    try {
      var results = await Promise.all([
        EMS.api.get('/employees'),
        EMS.api.get('/departments'),
        EMS.api.get('/attendances'),
        EMS.api.get('/leave-requests'),
      ]);
      var employees = results[0], departments = results[1], attendances = results[2], leaves = results[3];

      var today = todayStr();
      var presentToday = attendances.filter(function (a) { return a.date === today && a.status === 'PRESENT'; }).length;
      var pendingLeaves = leaves.filter(function (l) { return l.status === 'PENDING'; }).length;

      container.innerHTML =
        statBlock('Total employees', employees.length, 'navy', 'users') +
        statBlock('Departments', departments.length, 'copper', 'building') +
        statBlock('Present today', presentToday, 'moss', 'clock') +
        statBlock('Pending leave requests', pendingLeaves, 'ochre', 'calendar');
      EMS.paintIcons(container);

      // Charts are a bonus on top of the KPI numbers above — if Chart.js
      // didn't load (offline, blocked CDN, etc.) don't let that wipe out
      // the stat blocks that already rendered fine.
      try {
        if (typeof Chart === 'undefined') throw new Error('Chart.js did not load.');
        renderRoleChart(employees);
        renderAttendanceChart(attendances);
      } catch (chartErr) {
        ['chart-roles', 'chart-attendance'].forEach(function (id) {
          var canvas = document.getElementById(id);
          if (!canvas) return;
          var msg = document.createElement('p');
          msg.className = 'text-xs text-inksoft';
          msg.textContent = 'Chart unavailable: ' + chartErr.message;
          canvas.replaceWith(msg);
        });
      }
    } catch (e) {
      container.innerHTML = '<p class="text-brick text-sm col-span-full">' + EMS.ui.esc(e.message) + '</p>';
    }
  }

  function renderRoleChart(employees) {
    var counts = { ADMIN: 0, HR: 0, MANAGER: 0, EMPLOYEE: 0 };
    employees.forEach(function (e) { if (counts[e.role] !== undefined) counts[e.role]++; });
    var ctx = document.getElementById('chart-roles');
    if (roleChart) roleChart.destroy();
    roleChart = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: Object.keys(counts),
        datasets: [{
          data: Object.values(counts),
          backgroundColor: ['#C1652F', '#1E2A44', '#B8862F', '#2F6E5B'],
          borderWidth: 0,
        }],
      },
      options: {
        plugins: { legend: { position: 'bottom', labels: { font: { family: 'IBM Plex Sans' }, boxWidth: 10, padding: 14 } } },
        cutout: '65%',
      },
    });
  }

  function renderAttendanceChart(attendances) {
    var counts = { PRESENT: 0, ABSENT: 0, LATE: 0, HALF_DAY: 0 };
    attendances.forEach(function (a) { if (counts[a.status] !== undefined) counts[a.status]++; });
    var ctx = document.getElementById('chart-attendance');
    if (attChart) attChart.destroy();
    attChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: Object.keys(counts).map(function (k) { return k.replace('_', ' '); }),
        datasets: [{
          data: Object.values(counts),
          backgroundColor: ['#2F6E5B', '#9C3B2E', '#B8862F', '#1E2A44'],
          borderRadius: 5,
          maxBarThickness: 42,
        }],
      },
      options: {
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#E9ECE6' } },
          x: { grid: { display: false } },
        },
      },
    });
  }

  return { load: load };
})();
