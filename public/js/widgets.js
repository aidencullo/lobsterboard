window.LB = window.LB || {};
LB.widgets = (() => {
  const registry = {};
  const categories = [
    { id: 'system', name: 'System Monitoring', icon: '🖥️', widgets: [] },
    { id: 'ai', name: 'AI / LLM Tracking', icon: '🤖', widgets: [] },
    { id: 'time', name: 'Time & Productivity', icon: '⏰', widgets: [] },
    { id: 'finance', name: 'Finance & Weather', icon: '💰', widgets: [] },
    { id: 'home', name: 'Smart Home & Media', icon: '🏠', widgets: [] },
    { id: 'embed', name: 'Embeds & Utilities', icon: '🔗', widgets: [] },
    { id: 'openclaw', name: 'OpenClaw Integration', icon: '🦞', widgets: [] }
  ];

  // ── Helpers ──────────────────────────────────────────────────────────

  function formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  function formatUptime(seconds) {
    const d = Math.floor(seconds / 86400);
    const h = Math.floor((seconds % 86400) / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    return d + 'd ' + h + 'h ' + m + 'm ' + s + 's';
  }

  function progressBar(percent, color) {
    const c = percent >= 85 ? 'red' : percent > 60 ? 'yellow' : (color || 'green');
    return '<div class="progress-bar"><div class="progress-fill ' + c + '" style="width:' + Math.min(100, percent) + '%"></div></div>';
  }

  function progressBarColor(percent, color) {
    return '<div class="progress-bar"><div class="progress-fill ' + (color || 'blue') + '" style="width:' + Math.min(100, percent) + '%"></div></div>';
  }

  // Per-widget data stores
  const _todoData = {};
  const _notesData = {};
  const _habitData = {};
  const _colorData = {};

  function register(def) { registry[def.type] = def; }
  function get(type) { return registry[type]; }
  function getAll() { return Object.values(registry); }
  function getCategories() { return categories; }

  // ── SYSTEM MONITORING ───────────────────────────────────────────────

  // 1. cpu-memory
  register({
    type: 'cpu-memory',
    name: 'CPU / Memory',
    icon: '🖥️',
    category: 'system',
    defaultW: 4,
    defaultH: 2,
    render: function(container, config) {
      container.innerHTML =
        '<div class="stat-row">' +
          '<span class="stat-label">CPU</span>' +
          '<span class="stat-value" data-field="cpu">0%</span>' +
        '</div>' +
        '<div data-field="cpu-bar">' + progressBar(0) + '</div>' +
        '<div class="stat-row" style="margin-top:8px">' +
          '<span class="stat-label">Memory</span>' +
          '<span class="stat-value" data-field="mem">0 B / 0 B</span>' +
        '</div>' +
        '<div data-field="mem-bar">' + progressBar(0) + '</div>';
    },
    onData: function(container, data, config) {
      if (!data.cpu || !data.memory) return;
      var cpuEl = container.querySelector('[data-field="cpu"]');
      var memEl = container.querySelector('[data-field="mem"]');
      var cpuBar = container.querySelector('[data-field="cpu-bar"]');
      var memBar = container.querySelector('[data-field="mem-bar"]');
      if (cpuEl) cpuEl.textContent = data.cpu.usage.toFixed(1) + '%';
      if (cpuBar) cpuBar.innerHTML = progressBar(data.cpu.usage);
      if (memEl) memEl.textContent = formatBytes(data.memory.used) + ' / ' + formatBytes(data.memory.total);
      if (memBar) memBar.innerHTML = progressBar(data.memory.percent);
    }
  });

  // 2. disk-usage
  register({
    type: 'disk-usage',
    name: 'Disk Usage',
    icon: '💾',
    category: 'system',
    defaultW: 4,
    defaultH: 2,
    render: function(container, config) {
      container.innerHTML =
        '<div class="stat-row">' +
          '<span class="stat-label">Disk</span>' +
          '<span class="stat-value" data-field="disk">0 B / 0 B</span>' +
        '</div>' +
        '<div class="stat-row">' +
          '<span class="stat-label">Usage</span>' +
          '<span class="stat-value" data-field="disk-pct">0%</span>' +
        '</div>' +
        '<div data-field="disk-bar">' + progressBar(0) + '</div>';
    },
    onData: function(container, data, config) {
      if (!data.disk) return;
      var diskEl = container.querySelector('[data-field="disk"]');
      var pctEl = container.querySelector('[data-field="disk-pct"]');
      var barEl = container.querySelector('[data-field="disk-bar"]');
      if (diskEl) diskEl.textContent = formatBytes(data.disk.used) + ' / ' + formatBytes(data.disk.total);
      if (pctEl) pctEl.textContent = data.disk.percent.toFixed(1) + '%';
      if (barEl) barEl.innerHTML = progressBar(data.disk.percent);
    }
  });

  // 3. network-speed
  register({
    type: 'network-speed',
    name: 'Network Speed',
    icon: '🌐',
    category: 'system',
    defaultW: 4,
    defaultH: 2,
    render: function(container, config) {
      container.innerHTML =
        '<div class="stat-row">' +
          '<span class="stat-label">↓ Download</span>' +
          '<span class="stat-value" data-field="rx">0 B/s</span>' +
        '</div>' +
        '<div class="stat-row">' +
          '<span class="stat-label">↑ Upload</span>' +
          '<span class="stat-value" data-field="tx">0 B/s</span>' +
        '</div>';
    },
    onData: function(container, data, config) {
      if (!data.network) return;
      var rxEl = container.querySelector('[data-field="rx"]');
      var txEl = container.querySelector('[data-field="tx"]');
      if (rxEl) rxEl.textContent = formatBytes(data.network.rx) + '/s';
      if (txEl) txEl.textContent = formatBytes(data.network.tx) + '/s';
    }
  });

  // 4. uptime
  register({
    type: 'uptime',
    name: 'Uptime Monitor',
    icon: '⏱️',
    category: 'system',
    defaultW: 3,
    defaultH: 2,
    render: function(container, config) {
      container.innerHTML =
        '<div style="text-align:center;padding:12px 0">' +
          '<div class="stat-label">System Uptime</div>' +
          '<div class="stat-value" data-field="uptime" style="font-size:1.4em;margin-top:8px">0d 0h 0m 0s</div>' +
        '</div>';
    },
    onData: function(container, data, config) {
      if (data.uptime === undefined) return;
      var el = container.querySelector('[data-field="uptime"]');
      if (el) el.textContent = formatUptime(data.uptime);
    }
  });

  // 5. docker
  register({
    type: 'docker',
    name: 'Docker Containers',
    icon: '🐳',
    category: 'system',
    defaultW: 6,
    defaultH: 3,
    render: function(container, config) {
      var rows = [
        { name: 'nginx-proxy', status: 'running', image: 'nginx:latest' },
        { name: 'postgres-db', status: 'running', image: 'postgres:15' },
        { name: 'redis-cache', status: 'running', image: 'redis:7-alpine' },
        { name: 'app-worker', status: 'exited', image: 'myapp:2.1' },
        { name: 'monitoring', status: 'running', image: 'grafana/grafana' }
      ];
      var html = '<table style="width:100%;font-size:0.85em">' +
        '<tr style="opacity:0.6"><th style="text-align:left">Name</th><th style="text-align:left">Image</th><th style="text-align:right">Status</th></tr>';
      rows.forEach(function(r) {
        var badge = r.status === 'running'
          ? '<span class="badge green">running</span>'
          : '<span class="badge red">' + r.status + '</span>';
        html += '<tr class="list-item"><td>' + r.name + '</td><td style="opacity:0.7">' + r.image + '</td><td style="text-align:right">' + badge + '</td></tr>';
      });
      html += '</table>';
      container.innerHTML = html;
    }
  });

  // ── AI / LLM TRACKING ──────────────────────────────────────────────

  // 6. claude-usage
  register({
    type: 'claude-usage',
    name: 'Claude Usage',
    icon: '🟣',
    category: 'ai',
    defaultW: 4,
    defaultH: 3,
    render: function(container, config) {
      container.innerHTML =
        '<div class="stat-row"><span class="stat-label">API Calls Today</span><span class="stat-value">142</span></div>' +
        '<div class="stat-row"><span class="stat-label">Tokens Used</span><span class="stat-value">1.2M</span></div>' +
        '<div class="stat-row"><span class="stat-label">Cost</span><span class="stat-value">$3.45</span></div>' +
        '<div style="margin-top:8px">' +
          '<div class="stat-label" style="margin-bottom:4px">Model Breakdown</div>' +
          '<div style="display:flex;gap:4px;font-size:0.8em">' +
            '<span class="badge purple">Opus 62%</span>' +
            '<span class="badge blue">Sonnet 30%</span>' +
            '<span class="badge green">Haiku 8%</span>' +
          '</div>' +
        '</div>';
    },
    configForm: function(config) {
      return '<label>API Key<input type="text" data-config="apiKey" value="' + (config.apiKey || '') + '" placeholder="sk-ant-..." /></label>';
    }
  });

  // 7. gpt-usage
  register({
    type: 'gpt-usage',
    name: 'GPT Usage',
    icon: '🟢',
    category: 'ai',
    defaultW: 4,
    defaultH: 3,
    render: function(container, config) {
      container.innerHTML =
        '<div class="stat-row"><span class="stat-label">API Calls Today</span><span class="stat-value">89</span></div>' +
        '<div class="stat-row"><span class="stat-label">Tokens Used</span><span class="stat-value">890K</span></div>' +
        '<div class="stat-row"><span class="stat-label">Cost</span><span class="stat-value">$2.10</span></div>' +
        '<div style="margin-top:8px">' +
          '<div class="stat-label" style="margin-bottom:4px">Model Breakdown</div>' +
          '<div style="display:flex;gap:4px;font-size:0.8em">' +
            '<span class="badge green">GPT-4o 55%</span>' +
            '<span class="badge blue">GPT-4 25%</span>' +
            '<span class="badge yellow">GPT-3.5 20%</span>' +
          '</div>' +
        '</div>';
    }
  });

  // 8. gemini-usage
  register({
    type: 'gemini-usage',
    name: 'Gemini Usage',
    icon: '🔵',
    category: 'ai',
    defaultW: 4,
    defaultH: 3,
    render: function(container, config) {
      container.innerHTML =
        '<div class="stat-row"><span class="stat-label">API Calls Today</span><span class="stat-value">56</span></div>' +
        '<div class="stat-row"><span class="stat-label">Tokens Used</span><span class="stat-value">450K</span></div>' +
        '<div class="stat-row"><span class="stat-label">Cost</span><span class="stat-value">$1.20</span></div>' +
        '<div style="margin-top:8px">' +
          '<div class="stat-label" style="margin-bottom:4px">Model Breakdown</div>' +
          '<div style="display:flex;gap:4px;font-size:0.8em">' +
            '<span class="badge blue">Ultra 40%</span>' +
            '<span class="badge green">Pro 45%</span>' +
            '<span class="badge yellow">Flash 15%</span>' +
          '</div>' +
        '</div>';
    }
  });

  // 9. ai-combined
  register({
    type: 'ai-combined',
    name: 'Combined AI View',
    icon: '🤖',
    category: 'ai',
    defaultW: 6,
    defaultH: 3,
    render: function(container, config) {
      container.innerHTML =
        '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:12px;font-size:0.85em">' +
          '<div style="text-align:center">' +
            '<div style="font-size:1.4em;margin-bottom:4px">🟣</div>' +
            '<div class="stat-label">Claude</div>' +
            '<div class="stat-value">$3.45</div>' +
            '<div style="opacity:0.6">142 calls</div>' +
            '<div style="opacity:0.6">1.2M tokens</div>' +
          '</div>' +
          '<div style="text-align:center">' +
            '<div style="font-size:1.4em;margin-bottom:4px">🟢</div>' +
            '<div class="stat-label">GPT</div>' +
            '<div class="stat-value">$2.10</div>' +
            '<div style="opacity:0.6">89 calls</div>' +
            '<div style="opacity:0.6">890K tokens</div>' +
          '</div>' +
          '<div style="text-align:center">' +
            '<div style="font-size:1.4em;margin-bottom:4px">🔵</div>' +
            '<div class="stat-label">Gemini</div>' +
            '<div class="stat-value">$1.20</div>' +
            '<div style="opacity:0.6">56 calls</div>' +
            '<div style="opacity:0.6">450K tokens</div>' +
          '</div>' +
        '</div>';
    }
  });

  // 10. ai-cost
  register({
    type: 'ai-cost',
    name: 'AI Cost Tracker',
    icon: '💸',
    category: 'ai',
    defaultW: 4,
    defaultH: 3,
    render: function(container, config) {
      var budget = 100;
      var spent = 42.50;
      var pct = (spent / budget) * 100;
      container.innerHTML =
        '<div style="text-align:center;margin-bottom:8px">' +
          '<div class="stat-label">Total Spend This Month</div>' +
          '<div class="stat-value" style="font-size:1.8em">$42.50</div>' +
        '</div>' +
        '<div class="stat-row"><span class="stat-label">Daily Avg</span><span class="stat-value">$1.42</span></div>' +
        '<div class="stat-row"><span class="stat-label">Budget</span><span class="stat-value">$' + spent.toFixed(2) + ' / $' + budget + '</span></div>' +
        progressBarColor(pct, 'blue') +
        '<div style="margin-top:8px;display:flex;justify-content:space-between;font-size:0.75em;opacity:0.6">' +
          '<span>Claude $3.45</span><span>GPT $2.10</span><span>Gemini $1.20</span>' +
        '</div>';
    }
  });

  // ── TIME & PRODUCTIVITY ─────────────────────────────────────────────

  // 11. clock
  register({
    type: 'clock',
    name: 'Clock & World Clock',
    icon: '🕐',
    category: 'time',
    defaultW: 3,
    defaultH: 2,
    render: function(container, config) {
      if (container._interval) clearInterval(container._interval);
      var tz = config.timezone || '';
      function update() {
        var now = new Date();
        var opts = { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true };
        var dateOpts = { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' };
        if (tz) {
          try { opts.timeZone = tz; dateOpts.timeZone = tz; } catch(e) {}
        }
        var timeStr = now.toLocaleTimeString('en-US', opts);
        var dateStr = now.toLocaleDateString('en-US', dateOpts);
        container.innerHTML =
          '<div style="text-align:center;padding:8px 0">' +
            '<div class="stat-value" style="font-size:1.6em">' + timeStr + '</div>' +
            '<div class="stat-label" style="margin-top:4px">' + dateStr + '</div>' +
            (tz ? '<div style="opacity:0.5;font-size:0.8em;margin-top:4px">' + tz + '</div>' : '') +
          '</div>';
      }
      update();
      container._interval = setInterval(update, 1000);
    },
    configForm: function(config) {
      return '<label>Timezone<input type="text" data-config="timezone" value="' + (config.timezone || '') + '" placeholder="e.g. America/New_York" /></label>';
    }
  });

  // 12. countdown
  register({
    type: 'countdown',
    name: 'Countdown Timer',
    icon: '⏳',
    category: 'time',
    defaultW: 3,
    defaultH: 2,
    render: function(container, config) {
      if (container._interval) clearInterval(container._interval);
      var target = config.targetDate ? new Date(config.targetDate) : null;
      var label = config.label || 'Countdown';
      function update() {
        if (!target || isNaN(target.getTime())) {
          container.innerHTML = '<div style="text-align:center;padding:16px"><div class="stat-label">No target date set</div><div style="opacity:0.5;font-size:0.8em;margin-top:4px">Configure a target date</div></div>';
          return;
        }
        var now = new Date();
        var diff = target - now;
        if (diff <= 0) {
          container.innerHTML = '<div style="text-align:center;padding:16px"><div class="stat-label">' + label + '</div><div class="stat-value" style="font-size:1.4em;color:var(--accent)">Complete!</div></div>';
          return;
        }
        var days = Math.floor(diff / 86400000);
        var hours = Math.floor((diff % 86400000) / 3600000);
        var mins = Math.floor((diff % 3600000) / 60000);
        var secs = Math.floor((diff % 60000) / 1000);
        container.innerHTML =
          '<div style="text-align:center;padding:8px 0">' +
            '<div class="stat-label">' + label + '</div>' +
            '<div style="display:flex;justify-content:center;gap:12px;margin-top:8px">' +
              '<div><div class="stat-value" style="font-size:1.4em">' + days + '</div><div class="stat-label">days</div></div>' +
              '<div><div class="stat-value" style="font-size:1.4em">' + hours + '</div><div class="stat-label">hrs</div></div>' +
              '<div><div class="stat-value" style="font-size:1.4em">' + mins + '</div><div class="stat-label">min</div></div>' +
              '<div><div class="stat-value" style="font-size:1.4em">' + secs + '</div><div class="stat-label">sec</div></div>' +
            '</div>' +
          '</div>';
      }
      update();
      container._interval = setInterval(update, 1000);
    },
    configForm: function(config) {
      return '<label>Target Date<input type="text" data-config="targetDate" value="' + (config.targetDate || '') + '" placeholder="2026-12-31T00:00:00" /></label>' +
        '<label>Label<input type="text" data-config="label" value="' + (config.label || '') + '" placeholder="Countdown to..." /></label>';
    }
  });

  // 13. pomodoro
  register({
    type: 'pomodoro',
    name: 'Pomodoro Timer',
    icon: '🍅',
    category: 'time',
    defaultW: 4,
    defaultH: 2,
    render: function(container, config) {
      if (container._interval) clearInterval(container._interval);
      if (!container._pomodoroState) {
        container._pomodoroState = { remaining: 25 * 60, running: false, sessions: 0 };
      }
      var state = container._pomodoroState;

      function formatTime(s) {
        var m = Math.floor(s / 60);
        var sec = s % 60;
        return (m < 10 ? '0' : '') + m + ':' + (sec < 10 ? '0' : '') + sec;
      }

      function draw() {
        container.innerHTML =
          '<div style="text-align:center;padding:4px 0">' +
            '<div class="stat-value" style="font-size:2em;font-family:monospace">' + formatTime(state.remaining) + '</div>' +
            '<div style="margin-top:8px;display:flex;justify-content:center;gap:8px">' +
              '<button class="btn" data-action="toggle">' + (state.running ? 'Pause' : 'Start') + '</button>' +
              '<button class="btn" data-action="reset">Reset</button>' +
            '</div>' +
            '<div class="stat-label" style="margin-top:6px">Sessions: ' + state.sessions + '</div>' +
          '</div>';

        container.querySelector('[data-action="toggle"]').addEventListener('click', function() {
          state.running = !state.running;
          if (state.running) {
            container._interval = setInterval(function() {
              if (state.remaining > 0) {
                state.remaining--;
                draw();
              } else {
                state.running = false;
                state.sessions++;
                state.remaining = 25 * 60;
                clearInterval(container._interval);
                draw();
              }
            }, 1000);
          } else {
            clearInterval(container._interval);
          }
          draw();
        });

        container.querySelector('[data-action="reset"]').addEventListener('click', function() {
          state.running = false;
          state.remaining = 25 * 60;
          clearInterval(container._interval);
          draw();
        });
      }
      draw();
    }
  });

  // 14. todo
  register({
    type: 'todo',
    name: 'Todo List',
    icon: '✅',
    category: 'time',
    defaultW: 4,
    defaultH: 4,
    render: function(container, config) {
      var wid = container.dataset.widgetId || ('todo-' + Math.random().toString(36).slice(2, 8));
      container.dataset.widgetId = wid;
      if (!_todoData[wid]) {
        _todoData[wid] = config.todos || [
          { text: 'Sample task', done: false }
        ];
      }
      var todos = _todoData[wid];

      function draw() {
        var html = '<div style="display:flex;gap:4px;margin-bottom:8px">' +
          '<input type="text" data-role="todo-input" placeholder="Add a task..." style="flex:1;padding:4px 8px;border:1px solid var(--border);border-radius:4px;background:var(--bg);color:var(--fg)" />' +
          '<button class="btn" data-role="todo-add">+</button>' +
        '</div>';
        html += '<div style="overflow-y:auto;max-height:200px">';
        todos.forEach(function(t, i) {
          html += '<div class="list-item" style="display:flex;align-items:center;gap:8px;padding:4px 0">' +
            '<input type="checkbox" data-idx="' + i + '" ' + (t.done ? 'checked' : '') + ' />' +
            '<span style="flex:1;' + (t.done ? 'text-decoration:line-through;opacity:0.5' : '') + '">' + t.text + '</span>' +
            '<button data-del="' + i + '" style="background:none;border:none;color:var(--fg);cursor:pointer;opacity:0.5;font-size:0.9em">✕</button>' +
          '</div>';
        });
        html += '</div>';
        container.innerHTML = html;

        var input = container.querySelector('[data-role="todo-input"]');
        var addBtn = container.querySelector('[data-role="todo-add"]');

        function addTodo() {
          var val = input.value.trim();
          if (val) {
            todos.push({ text: val, done: false });
            draw();
          }
        }

        addBtn.addEventListener('click', addTodo);
        input.addEventListener('keydown', function(e) {
          if (e.key === 'Enter') addTodo();
        });

        container.querySelectorAll('input[type="checkbox"]').forEach(function(cb) {
          cb.addEventListener('change', function() {
            var idx = parseInt(this.dataset.idx);
            todos[idx].done = !todos[idx].done;
            draw();
          });
        });

        container.querySelectorAll('[data-del]').forEach(function(btn) {
          btn.addEventListener('click', function() {
            var idx = parseInt(this.dataset.del);
            todos.splice(idx, 1);
            draw();
          });
        });
      }
      draw();
    }
  });

  // 15. calendar
  register({
    type: 'calendar',
    name: 'Calendar',
    icon: '📅',
    category: 'time',
    defaultW: 4,
    defaultH: 3,
    render: function(container, config) {
      var now = new Date();
      var year = now.getFullYear();
      var month = now.getMonth();
      var today = now.getDate();
      var firstDay = new Date(year, month, 1).getDay();
      var daysInMonth = new Date(year, month + 1, 0).getDate();
      var monthName = now.toLocaleString('en-US', { month: 'long', year: 'numeric' });

      var html = '<div style="text-align:center;font-weight:600;margin-bottom:8px">' + monthName + '</div>';
      html += '<table style="width:100%;text-align:center;font-size:0.8em">';
      html += '<tr>';
      ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].forEach(function(d) {
        html += '<th style="padding:2px;opacity:0.6">' + d + '</th>';
      });
      html += '</tr><tr>';

      for (var i = 0; i < firstDay; i++) {
        html += '<td></td>';
      }

      for (var d = 1; d <= daysInMonth; d++) {
        var isToday = d === today;
        var style = isToday
          ? 'background:var(--accent);color:#fff;border-radius:50%;width:24px;height:24px;line-height:24px;display:inline-block'
          : 'padding:2px';
        html += '<td><span style="' + style + '">' + d + '</span></td>';
        if ((firstDay + d) % 7 === 0 && d < daysInMonth) html += '</tr><tr>';
      }

      html += '</tr></table>';
      container.innerHTML = html;
    }
  });

  // 16. notes
  register({
    type: 'notes',
    name: 'Notes',
    icon: '📝',
    category: 'time',
    defaultW: 4,
    defaultH: 3,
    render: function(container, config) {
      var wid = container.dataset.widgetId || ('notes-' + Math.random().toString(36).slice(2, 8));
      container.dataset.widgetId = wid;
      if (_notesData[wid] === undefined) {
        _notesData[wid] = config.text || '';
      }
      container.innerHTML = '<textarea style="width:100%;height:100%;min-height:120px;resize:none;border:none;background:transparent;color:var(--fg);font-family:inherit;font-size:0.9em;padding:4px;box-sizing:border-box;outline:none" placeholder="Type your notes here...">' + _notesData[wid] + '</textarea>';
      var ta = container.querySelector('textarea');
      ta.addEventListener('input', function() {
        _notesData[wid] = ta.value;
      });
    }
  });

  // ── FINANCE & WEATHER ───────────────────────────────────────────────

  // 17. stock-ticker
  register({
    type: 'stock-ticker',
    name: 'Stock Ticker',
    icon: '📈',
    category: 'finance',
    defaultW: 6,
    defaultH: 3,
    render: function(container, config) {
      var stocks = [
        { sym: 'AAPL', price: '178.72', change: '+2.3%', up: true },
        { sym: 'GOOGL', price: '141.80', change: '+1.1%', up: true },
        { sym: 'MSFT', price: '378.91', change: '-0.4%', up: false },
        { sym: 'AMZN', price: '178.25', change: '+0.8%', up: true },
        { sym: 'TSLA', price: '248.42', change: '-1.2%', up: false }
      ];
      var html = '';
      stocks.forEach(function(s) {
        var color = s.up ? 'color:#4caf50' : 'color:#f44336';
        var arrow = s.up ? '↑' : '↓';
        html += '<div class="list-item" style="display:flex;justify-content:space-between;align-items:center;padding:4px 0">' +
          '<span style="font-weight:600">' + s.sym + '</span>' +
          '<span>$' + s.price + '</span>' +
          '<span style="' + color + '">' + arrow + ' ' + s.change + '</span>' +
        '</div>';
      });
      container.innerHTML = html;
    },
    configForm: function(config) {
      return '<label>Symbols (comma separated)<input type="text" data-config="symbols" value="' + (config.symbols || 'AAPL,GOOGL,MSFT,AMZN,TSLA') + '" /></label>';
    }
  });

  // 18. crypto
  register({
    type: 'crypto',
    name: 'Crypto Prices',
    icon: '₿',
    category: 'finance',
    defaultW: 6,
    defaultH: 3,
    render: function(container, config) {
      var coins = [
        { sym: 'BTC', name: 'Bitcoin', price: '43,250', change: '+3.2%', up: true },
        { sym: 'ETH', name: 'Ethereum', price: '2,280', change: '-0.8%', up: false },
        { sym: 'SOL', name: 'Solana', price: '98.50', change: '+5.1%', up: true },
        { sym: 'ADA', name: 'Cardano', price: '0.58', change: '+1.4%', up: true }
      ];
      var html = '';
      coins.forEach(function(c) {
        var color = c.up ? 'color:#4caf50' : 'color:#f44336';
        var arrow = c.up ? '↑' : '↓';
        html += '<div class="list-item" style="display:flex;justify-content:space-between;align-items:center;padding:4px 0">' +
          '<div><span style="font-weight:600">' + c.sym + '</span> <span style="opacity:0.5;font-size:0.85em">' + c.name + '</span></div>' +
          '<span>$' + c.price + '</span>' +
          '<span style="' + color + '">' + arrow + ' ' + c.change + '</span>' +
        '</div>';
      });
      container.innerHTML = html;
    }
  });

  // 19. weather
  register({
    type: 'weather',
    name: 'Local Weather',
    icon: '🌤️',
    category: 'finance',
    defaultW: 4,
    defaultH: 3,
    render: function(container, config) {
      var city = config.city || 'San Francisco';
      var units = config.units || 'F';
      var temp = units === 'C' ? '22°C' : '72°F';
      container.innerHTML =
        '<div style="text-align:center">' +
          '<div style="font-size:2em;margin-bottom:4px">🌤️</div>' +
          '<div style="font-weight:600">' + city + '</div>' +
          '<div class="stat-value" style="font-size:1.8em;margin:4px 0">' + temp + '</div>' +
          '<div class="stat-label">Partly Cloudy</div>' +
        '</div>' +
        '<div style="display:flex;justify-content:space-around;margin-top:12px;font-size:0.85em">' +
          '<div style="text-align:center"><div class="stat-label">Humidity</div><div>45%</div></div>' +
          '<div style="text-align:center"><div class="stat-label">Wind</div><div>8 mph</div></div>' +
          '<div style="text-align:center"><div class="stat-label">UV</div><div>Moderate</div></div>' +
        '</div>';
    },
    configForm: function(config) {
      return '<label>City<input type="text" data-config="city" value="' + (config.city || '') + '" placeholder="San Francisco" /></label>' +
        '<label>Units (F/C)<input type="text" data-config="units" value="' + (config.units || 'F') + '" /></label>';
    }
  });

  // 20. world-weather
  register({
    type: 'world-weather',
    name: 'World Weather',
    icon: '🌍',
    category: 'finance',
    defaultW: 4,
    defaultH: 3,
    render: function(container, config) {
      var cities = [
        { name: 'New York', temp: '72°F', icon: '☀️', condition: 'Sunny' },
        { name: 'London', temp: '18°C', icon: '🌧️', condition: 'Rainy' },
        { name: 'Tokyo', temp: '25°C', icon: '⛅', condition: 'Cloudy' },
        { name: 'Sydney', temp: '22°C', icon: '🌤️', condition: 'Partly Cloudy' },
        { name: 'Dubai', temp: '38°C', icon: '☀️', condition: 'Hot' }
      ];
      var html = '';
      cities.forEach(function(c) {
        html += '<div class="list-item" style="display:flex;justify-content:space-between;align-items:center;padding:4px 0">' +
          '<span>' + c.icon + ' ' + c.name + '</span>' +
          '<span style="opacity:0.6;font-size:0.85em">' + c.condition + '</span>' +
          '<span class="stat-value">' + c.temp + '</span>' +
        '</div>';
      });
      container.innerHTML = html;
    }
  });

  // ── SMART HOME & MEDIA ─────────────────────────────────────────────

  // 21. climate
  register({
    type: 'climate',
    name: 'Indoor Climate',
    icon: '🌡️',
    category: 'home',
    defaultW: 3,
    defaultH: 2,
    render: function(container, config) {
      container.innerHTML =
        '<div style="display:flex;justify-content:space-around;text-align:center;padding:8px 0">' +
          '<div>' +
            '<div style="font-size:1.5em">🌡️</div>' +
            '<div class="stat-value" style="font-size:1.4em">72°F</div>' +
            '<div class="stat-label">Temperature</div>' +
          '</div>' +
          '<div>' +
            '<div style="font-size:1.5em">💧</div>' +
            '<div class="stat-value" style="font-size:1.4em">45%</div>' +
            '<div class="stat-label">Humidity</div>' +
          '</div>' +
        '</div>';
    }
  });

  // 22. camera
  register({
    type: 'camera',
    name: 'Camera Feed',
    icon: '📷',
    category: 'home',
    defaultW: 4,
    defaultH: 3,
    render: function(container, config) {
      if (config.url) {
        container.innerHTML = '<img src="' + config.url + '" style="width:100%;height:100%;object-fit:cover;border-radius:4px" alt="Camera Feed" onerror="this.outerHTML=\'<div style=\\\'text-align:center;padding:24px\\\'>Failed to load feed</div>\'" />';
      } else {
        container.innerHTML =
          '<div style="text-align:center;padding:24px">' +
            '<div style="font-size:3em;opacity:0.3">📷</div>' +
            '<div class="stat-label" style="margin-top:8px">Configure camera URL</div>' +
          '</div>';
      }
    },
    configForm: function(config) {
      return '<label>Camera URL<input type="text" data-config="url" value="' + (config.url || '') + '" placeholder="http://..." /></label>' +
        '<label>Refresh Interval (sec)<input type="text" data-config="refresh" value="' + (config.refresh || '30') + '" /></label>';
    }
  });

  // 23. power
  register({
    type: 'power',
    name: 'Power Usage',
    icon: '⚡',
    category: 'home',
    defaultW: 3,
    defaultH: 2,
    render: function(container, config) {
      container.innerHTML =
        '<div class="stat-row"><span class="stat-label">Current</span><span class="stat-value">1.2 kW</span></div>' +
        '<div class="stat-row"><span class="stat-label">Today</span><span class="stat-value">18.5 kWh</span></div>' +
        progressBarColor(62, 'yellow') +
        '<div class="stat-row" style="margin-top:4px"><span class="stat-label">Monthly</span><span class="stat-value">342 kWh</span></div>';
    }
  });

  // 24. rss
  register({
    type: 'rss',
    name: 'RSS Ticker',
    icon: '📰',
    category: 'home',
    defaultW: 6,
    defaultH: 3,
    render: function(container, config) {
      var items = [
        { title: 'New JavaScript Framework Released', source: 'Hacker News', time: '2h ago' },
        { title: 'SpaceX Successfully Lands Booster', source: 'TechCrunch', time: '3h ago' },
        { title: 'AI Model Achieves New Benchmark', source: 'ArXiv', time: '4h ago' },
        { title: 'Open Source Project Hits 100k Stars', source: 'GitHub Blog', time: '5h ago' },
        { title: 'Major Security Vulnerability Patched', source: 'Security Weekly', time: '6h ago' },
        { title: 'Cloud Provider Announces Price Cuts', source: 'The Register', time: '7h ago' }
      ];
      var html = '';
      items.forEach(function(item) {
        html += '<div class="list-item" style="padding:4px 0">' +
          '<div style="font-weight:500">' + item.title + '</div>' +
          '<div style="display:flex;justify-content:space-between;font-size:0.8em;opacity:0.6">' +
            '<span>' + item.source + '</span><span>' + item.time + '</span>' +
          '</div>' +
        '</div>';
      });
      container.innerHTML = html;
    },
    configForm: function(config) {
      return '<label>Feed URL<input type="text" data-config="feedUrl" value="' + (config.feedUrl || '') + '" placeholder="https://example.com/rss" /></label>';
    }
  });

  // 25. now-playing
  register({
    type: 'now-playing',
    name: 'Now Playing',
    icon: '🎵',
    category: 'home',
    defaultW: 4,
    defaultH: 2,
    render: function(container, config) {
      container.innerHTML =
        '<div style="display:flex;gap:12px;align-items:center">' +
          '<div style="width:50px;height:50px;background:linear-gradient(135deg,var(--accent),#ff6b6b);border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:1.4em">🎵</div>' +
          '<div style="flex:1;min-width:0">' +
            '<div style="font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">Midnight City</div>' +
            '<div style="opacity:0.6;font-size:0.9em">M83 - Hurry Up, We\'re Dreaming</div>' +
            '<div style="margin-top:6px">' + progressBarColor(65, 'blue') + '</div>' +
            '<div style="display:flex;justify-content:space-between;font-size:0.75em;opacity:0.5"><span>2:42</span><span>4:03</span></div>' +
          '</div>' +
        '</div>';
    }
  });

  // 26. unread-emails
  register({
    type: 'unread-emails',
    name: 'Unread Emails',
    icon: '📧',
    category: 'home',
    defaultW: 4,
    defaultH: 3,
    render: function(container, config) {
      var emails = [
        { from: 'Alice Chen', subject: 'Project update - Q2 review', time: '10:30 AM' },
        { from: 'Bob Smith', subject: 'Meeting rescheduled to Thursday', time: '9:15 AM' },
        { from: 'GitHub', subject: '[lobsterboard] New PR #42 opened', time: '8:45 AM' },
        { from: 'Carol Dev', subject: 'Quick question about the API', time: 'Yesterday' },
        { from: 'Newsletter', subject: 'This Week in Tech - Issue #128', time: 'Yesterday' }
      ];
      var html = '<div style="font-size:0.8em;opacity:0.6;margin-bottom:6px">' + emails.length + ' unread</div>';
      emails.forEach(function(e) {
        html += '<div class="list-item" style="padding:4px 0">' +
          '<div style="display:flex;justify-content:space-between">' +
            '<span style="font-weight:600;font-size:0.9em">' + e.from + '</span>' +
            '<span style="font-size:0.75em;opacity:0.5">' + e.time + '</span>' +
          '</div>' +
          '<div style="font-size:0.85em;opacity:0.7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + e.subject + '</div>' +
        '</div>';
      });
      container.innerHTML = html;
    }
  });

  // ── EMBEDS & UTILITIES ──────────────────────────────────────────────

  // 27. image
  register({
    type: 'image',
    name: 'Image',
    icon: '🖼️',
    category: 'embed',
    defaultW: 4,
    defaultH: 3,
    render: function(container, config) {
      if (config.url) {
        container.innerHTML = '<img src="' + config.url + '" style="width:100%;height:100%;object-fit:contain;border-radius:4px" alt="Image" onerror="this.outerHTML=\'<div style=\\\'text-align:center;padding:24px\\\'>Failed to load image</div>\'" />';
      } else {
        container.innerHTML =
          '<div style="text-align:center;padding:24px">' +
            '<div style="font-size:3em;opacity:0.3">🖼️</div>' +
            '<div class="stat-label" style="margin-top:8px">Configure image URL</div>' +
          '</div>';
      }
    },
    configForm: function(config) {
      return '<label>Image URL<input type="text" data-config="url" value="' + (config.url || '') + '" placeholder="https://example.com/image.png" /></label>';
    }
  });

  // 28. random-image
  register({
    type: 'random-image',
    name: 'Random Image',
    icon: '🎲',
    category: 'embed',
    defaultW: 4,
    defaultH: 3,
    render: function(container, config) {
      var hue1 = Math.floor(Math.random() * 360);
      var hue2 = (hue1 + 60 + Math.floor(Math.random() * 120)) % 360;
      var angle = Math.floor(Math.random() * 360);
      container.innerHTML =
        '<div style="width:100%;height:100%;min-height:120px;border-radius:4px;background:linear-gradient(' + angle + 'deg, hsl(' + hue1 + ',70%,50%), hsl(' + hue2 + ',70%,60%));display:flex;align-items:center;justify-content:center">' +
          '<div style="color:#fff;font-size:0.85em;opacity:0.7;text-shadow:0 1px 3px rgba(0,0,0,0.3)">Generated Gradient</div>' +
        '</div>';
    }
  });

  // 29. quick-links
  register({
    type: 'quick-links',
    name: 'Quick Links',
    icon: '🔗',
    category: 'embed',
    defaultW: 3,
    defaultH: 3,
    render: function(container, config) {
      var linksStr = config.links || 'GitHub|https://github.com\nStack Overflow|https://stackoverflow.com\nHacker News|https://news.ycombinator.com\nReddit|https://reddit.com\nMDN Docs|https://developer.mozilla.org';
      var links = linksStr.split('\n').filter(function(l) { return l.trim(); }).map(function(l) {
        var parts = l.split('|');
        return { name: parts[0].trim(), url: (parts[1] || '#').trim() };
      });
      var html = '';
      links.forEach(function(link) {
        html += '<div class="list-item" style="padding:4px 0">' +
          '<a href="' + link.url + '" target="_blank" rel="noopener" style="color:var(--accent);text-decoration:none;display:flex;align-items:center;gap:6px">' +
            '<span>🔗</span> ' + link.name +
          '</a>' +
        '</div>';
      });
      container.innerHTML = html;
    },
    configForm: function(config) {
      return '<label>Links (one per line, name|url)<textarea data-config="links" rows="5" style="width:100%">' + (config.links || 'GitHub|https://github.com\nStack Overflow|https://stackoverflow.com') + '</textarea></label>';
    }
  });

  // 30. iframe
  register({
    type: 'iframe',
    name: 'Iframe Embed',
    icon: '🌐',
    category: 'embed',
    defaultW: 6,
    defaultH: 4,
    render: function(container, config) {
      if (config.url) {
        container.innerHTML = '<iframe src="' + config.url + '" style="width:100%;height:100%;min-height:200px;border:none;border-radius:4px" sandbox="allow-scripts allow-same-origin"></iframe>';
      } else {
        container.innerHTML =
          '<div style="text-align:center;padding:32px">' +
            '<div style="font-size:3em;opacity:0.3">🌐</div>' +
            '<div class="stat-label" style="margin-top:8px">Configure a URL to embed</div>' +
          '</div>';
      }
    },
    configForm: function(config) {
      return '<label>URL<input type="text" data-config="url" value="' + (config.url || '') + '" placeholder="https://example.com" /></label>';
    }
  });

  // 31. release-tracker
  register({
    type: 'release-tracker',
    name: 'Release Tracker',
    icon: '🚀',
    category: 'embed',
    defaultW: 4,
    defaultH: 3,
    render: function(container, config) {
      var releases = [
        { version: 'v2.1.0', label: 'stable', date: 'Mar 28, 2026', notes: 'Performance improvements' },
        { version: 'v2.2.0-beta.3', label: 'beta', date: 'Mar 25, 2026', notes: 'New widget system' },
        { version: 'v2.2.0-beta.2', label: 'beta', date: 'Mar 20, 2026', notes: 'Bug fixes' },
        { version: 'v2.0.1', label: 'patch', date: 'Mar 15, 2026', notes: 'Security patch' },
        { version: 'v2.0.0', label: 'stable', date: 'Mar 1, 2026', notes: 'Major release' }
      ];
      var badgeColors = { stable: 'green', beta: 'yellow', patch: 'blue' };
      var html = '';
      releases.forEach(function(r) {
        html += '<div class="list-item" style="padding:4px 0">' +
          '<div style="display:flex;justify-content:space-between;align-items:center">' +
            '<span style="font-weight:600">' + r.version + '</span>' +
            '<span class="badge ' + (badgeColors[r.label] || 'blue') + '">' + r.label + '</span>' +
          '</div>' +
          '<div style="display:flex;justify-content:space-between;font-size:0.8em;opacity:0.6">' +
            '<span>' + r.notes + '</span><span>' + r.date + '</span>' +
          '</div>' +
        '</div>';
      });
      container.innerHTML = html;
    }
  });

  // 32. api-status
  register({
    type: 'api-status',
    name: 'API Status',
    icon: '🟢',
    category: 'embed',
    defaultW: 4,
    defaultH: 3,
    render: function(container, config) {
      var endpoints = [
        { method: 'GET', path: '/api/users', status: 'ok', latency: '45ms' },
        { method: 'POST', path: '/api/data', status: 'ok', latency: '120ms' },
        { method: 'GET', path: '/api/widgets', status: 'ok', latency: '32ms' },
        { method: 'PUT', path: '/api/config', status: 'ok', latency: '88ms' },
        { method: 'GET', path: '/api/health', status: 'ok', latency: '12ms' },
        { method: 'DELETE', path: '/api/cache', status: 'warn', latency: '250ms' }
      ];
      var html = '';
      endpoints.forEach(function(ep) {
        var badge = ep.status === 'ok'
          ? '<span class="badge green">✅ ' + ep.latency + '</span>'
          : '<span class="badge yellow">⚠️ ' + ep.latency + '</span>';
        html += '<div class="list-item" style="display:flex;justify-content:space-between;align-items:center;padding:3px 0">' +
          '<span><span class="badge blue" style="font-size:0.75em">' + ep.method + '</span> ' + ep.path + '</span>' +
          badge +
        '</div>';
      });
      container.innerHTML = html;
    },
    configForm: function(config) {
      return '<label>Endpoints (one per line)<textarea data-config="endpoints" rows="4" style="width:100%">' + (config.endpoints || '') + '</textarea></label>';
    }
  });

  // 33. github-stats
  register({
    type: 'github-stats',
    name: 'GitHub Stats',
    icon: '🐙',
    category: 'embed',
    defaultW: 4,
    defaultH: 3,
    render: function(container, config) {
      var repo = config.repo || 'lobsterboard/lobsterboard';
      container.innerHTML =
        '<div style="margin-bottom:8px;font-weight:600;font-size:0.9em">🐙 ' + repo + '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
          '<div class="stat-row"><span class="stat-label">⭐ Stars</span><span class="stat-value">1.2k</span></div>' +
          '<div class="stat-row"><span class="stat-label">🍴 Forks</span><span class="stat-value">340</span></div>' +
          '<div class="stat-row"><span class="stat-label">🐛 Issues</span><span class="stat-value">23</span></div>' +
          '<div class="stat-row"><span class="stat-label">🔀 PRs</span><span class="stat-value">5</span></div>' +
        '</div>' +
        '<div style="margin-top:8px">' +
          '<div class="stat-label" style="margin-bottom:4px">Recent Activity</div>' +
          '<div style="display:flex;gap:2px">';
      for (var i = 0; i < 20; i++) {
        var opacity = (0.15 + Math.random() * 0.85).toFixed(2);
        container.innerHTML = container.innerHTML; // handled below
      }
      var activityHtml = '';
      for (var j = 0; j < 20; j++) {
        var op = (0.15 + Math.random() * 0.85).toFixed(2);
        activityHtml += '<div style="width:8px;height:8px;border-radius:2px;background:var(--accent);opacity:' + op + '"></div>';
      }
      container.innerHTML =
        '<div style="margin-bottom:8px;font-weight:600;font-size:0.9em">🐙 ' + repo + '</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
          '<div class="stat-row"><span class="stat-label">⭐ Stars</span><span class="stat-value">1.2k</span></div>' +
          '<div class="stat-row"><span class="stat-label">🍴 Forks</span><span class="stat-value">340</span></div>' +
          '<div class="stat-row"><span class="stat-label">🐛 Issues</span><span class="stat-value">23</span></div>' +
          '<div class="stat-row"><span class="stat-label">🔀 PRs</span><span class="stat-value">5</span></div>' +
        '</div>' +
        '<div style="margin-top:8px">' +
          '<div class="stat-label" style="margin-bottom:4px">Recent Activity</div>' +
          '<div style="display:flex;gap:2px">' + activityHtml + '</div>' +
        '</div>';
    },
    configForm: function(config) {
      return '<label>Repository (owner/repo)<input type="text" data-config="repo" value="' + (config.repo || '') + '" placeholder="owner/repo" /></label>';
    }
  });

  // 34. header
  register({
    type: 'header',
    name: 'Header / Divider',
    icon: '📌',
    category: 'embed',
    defaultW: 12,
    defaultH: 1,
    render: function(container, config) {
      var text = config.text || 'Section Header';
      var size = config.size || 'h2';
      container.innerHTML = '<' + size + ' style="margin:0;padding:4px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + text + '</' + size + '>';
    },
    configForm: function(config) {
      return '<label>Text<input type="text" data-config="text" value="' + (config.text || '') + '" placeholder="Section Header" /></label>' +
        '<label>Size<select data-config="size"><option value="h1"' + (config.size === 'h1' ? ' selected' : '') + '>H1</option><option value="h2"' + (config.size === 'h2' || !config.size ? ' selected' : '') + '>H2</option><option value="h3"' + (config.size === 'h3' ? ' selected' : '') + '>H3</option></select></label>';
    }
  });

  // ── OPENCLAW INTEGRATION ────────────────────────────────────────────

  // 35. oc-auth
  register({
    type: 'oc-auth',
    name: 'Auth Status',
    icon: '🔐',
    category: 'openclaw',
    defaultW: 3,
    defaultH: 2,
    render: function(container, config) {
      var connected = config.token ? true : false;
      container.innerHTML =
        '<div style="text-align:center;padding:12px 0">' +
          '<div style="font-size:2em;margin-bottom:8px">' + (connected ? '🔓' : '🔒') + '</div>' +
          '<span class="badge ' + (connected ? 'green' : 'red') + '">' + (connected ? 'Connected' : 'Not Configured') + '</span>' +
          (connected ? '<div class="stat-label" style="margin-top:8px">Token: ****' + config.token.slice(-4) + '</div>' : '<div class="stat-label" style="margin-top:8px">Set token in config</div>') +
        '</div>';
    }
  });

  // 36. oc-release
  register({
    type: 'oc-release',
    name: 'Release Checker',
    icon: '📦',
    category: 'openclaw',
    defaultW: 4,
    defaultH: 2,
    render: function(container, config) {
      container.innerHTML =
        '<div class="stat-row"><span class="stat-label">Current Version</span><span class="stat-value">v1.8.2</span></div>' +
        '<div class="stat-row"><span class="stat-label">Latest Version</span><span class="stat-value">v1.9.0</span></div>' +
        '<div style="text-align:center;margin-top:8px">' +
          '<span class="badge yellow">Update Available</span>' +
        '</div>';
    }
  });

  // 37. oc-activity
  register({
    type: 'oc-activity',
    name: 'Activity List',
    icon: '📋',
    category: 'openclaw',
    defaultW: 6,
    defaultH: 3,
    render: function(container, config) {
      var activities = [
        { time: '14:32:10', action: 'User login', user: 'admin', level: 'info' },
        { time: '14:28:45', action: 'Config updated', user: 'admin', level: 'info' },
        { time: '14:15:22', action: 'Cron job executed', user: 'system', level: 'info' },
        { time: '13:55:01', action: 'API rate limit reached', user: 'api-client', level: 'warn' },
        { time: '13:42:18', action: 'Database backup completed', user: 'system', level: 'info' },
        { time: '13:30:00', action: 'Service restarted', user: 'system', level: 'warn' },
        { time: '12:58:33', action: 'New user registered', user: 'public', level: 'info' }
      ];
      var html = '';
      var badgeColor = { info: 'blue', warn: 'yellow', error: 'red' };
      activities.forEach(function(a) {
        html += '<div class="list-item" style="display:flex;align-items:center;gap:8px;padding:3px 0;font-size:0.85em">' +
          '<span style="opacity:0.5;font-family:monospace;font-size:0.85em">' + a.time + '</span>' +
          '<span class="badge ' + (badgeColor[a.level] || 'blue') + '" style="font-size:0.75em">' + a.level.toUpperCase() + '</span>' +
          '<span style="flex:1">' + a.action + '</span>' +
          '<span style="opacity:0.5">' + a.user + '</span>' +
        '</div>';
      });
      container.innerHTML = html;
    }
  });

  // 38. oc-cron
  register({
    type: 'oc-cron',
    name: 'Cron Jobs',
    icon: '⏰',
    category: 'openclaw',
    defaultW: 6,
    defaultH: 3,
    render: function(container, config) {
      var jobs = [
        { name: 'db-backup', schedule: '0 */6 * * *', status: 'running', lastRun: '12:00 PM' },
        { name: 'log-rotate', schedule: '0 0 * * *', status: 'paused', lastRun: '12:00 AM' },
        { name: 'cache-clear', schedule: '*/30 * * * *', status: 'running', lastRun: '2:00 PM' },
        { name: 'health-check', schedule: '*/5 * * * *', status: 'running', lastRun: '2:30 PM' },
        { name: 'report-gen', schedule: '0 8 * * 1', status: 'failed', lastRun: 'Mon 8:00 AM' },
        { name: 'cert-renew', schedule: '0 0 1 * *', status: 'paused', lastRun: 'Mar 1' }
      ];
      var statusColors = { running: 'green', paused: 'yellow', failed: 'red' };
      var html = '<table style="width:100%;font-size:0.85em">' +
        '<tr style="opacity:0.6"><th style="text-align:left">Name</th><th style="text-align:left">Schedule</th><th style="text-align:left">Last Run</th><th style="text-align:right">Status</th></tr>';
      jobs.forEach(function(j) {
        html += '<tr class="list-item">' +
          '<td style="font-weight:500">' + j.name + '</td>' +
          '<td style="font-family:monospace;font-size:0.85em;opacity:0.7">' + j.schedule + '</td>' +
          '<td style="opacity:0.6">' + j.lastRun + '</td>' +
          '<td style="text-align:right"><span class="badge ' + (statusColors[j.status] || 'blue') + '">' + j.status + '</span></td>' +
        '</tr>';
      });
      html += '</table>';
      container.innerHTML = html;
    }
  });

  // 39. oc-syslog
  register({
    type: 'oc-syslog',
    name: 'System Log',
    icon: '📜',
    category: 'openclaw',
    defaultW: 6,
    defaultH: 4,
    render: function(container, config) {
      var logs = [
        { time: '14:32:10.123', level: 'INFO', msg: 'Request processed successfully - /api/widgets' },
        { time: '14:32:08.456', level: 'INFO', msg: 'Database query executed in 23ms' },
        { time: '14:31:55.789', level: 'WARN', msg: 'Memory usage above 80% threshold' },
        { time: '14:31:42.012', level: 'INFO', msg: 'Cache hit ratio: 94.2%' },
        { time: '14:31:30.345', level: 'ERROR', msg: 'Connection timeout to redis-slave-2' },
        { time: '14:31:22.678', level: 'INFO', msg: 'Healthcheck passed - all services green' },
        { time: '14:31:10.901', level: 'WARN', msg: 'Slow query detected: SELECT * FROM logs (450ms)' },
        { time: '14:30:58.234', level: 'INFO', msg: 'New SSE client connected from 192.168.1.42' },
        { time: '14:30:45.567', level: 'INFO', msg: 'Static assets served - 12 files, 2.3MB' },
        { time: '14:30:30.890', level: 'ERROR', msg: 'Failed to parse webhook payload from external service' },
        { time: '14:30:18.123', level: 'INFO', msg: 'Cron job "cache-clear" completed in 1.2s' },
        { time: '14:30:05.456', level: 'INFO', msg: 'TLS certificate valid for 42 more days' }
      ];
      var levelColors = { INFO: 'blue', WARN: 'yellow', ERROR: 'red' };
      var html = '<div style="overflow-y:auto;max-height:250px;font-family:monospace;font-size:0.78em;line-height:1.6">';
      logs.forEach(function(l) {
        html += '<div style="display:flex;gap:8px;padding:1px 0">' +
          '<span style="opacity:0.5;white-space:nowrap">' + l.time + '</span>' +
          '<span class="badge ' + (levelColors[l.level] || 'blue') + '" style="font-size:0.8em;min-width:40px;text-align:center">' + l.level + '</span>' +
          '<span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + l.msg + '</span>' +
        '</div>';
      });
      html += '</div>';
      container.innerHTML = html;
    }
  });

  // 40. oc-sessions
  register({
    type: 'oc-sessions',
    name: 'Active Sessions',
    icon: '👥',
    category: 'openclaw',
    defaultW: 4,
    defaultH: 3,
    render: function(container, config) {
      var sessions = [
        { user: 'admin', ip: '192.168.1.10', active: '2 min ago', browser: 'Chrome' },
        { user: 'developer', ip: '192.168.1.25', active: '5 min ago', browser: 'Firefox' },
        { user: 'api-bot', ip: '10.0.0.50', active: '1 min ago', browser: 'API Client' },
        { user: 'guest', ip: '203.0.113.42', active: '12 min ago', browser: 'Safari' },
        { user: 'monitor', ip: '10.0.0.1', active: 'just now', browser: 'Curl' }
      ];
      var html = '<div style="font-size:0.8em;opacity:0.6;margin-bottom:6px">' + sessions.length + ' active sessions</div>';
      sessions.forEach(function(s) {
        html += '<div class="list-item" style="padding:3px 0;font-size:0.85em">' +
          '<div style="display:flex;justify-content:space-between">' +
            '<span style="font-weight:600">👤 ' + s.user + '</span>' +
            '<span style="opacity:0.5">' + s.active + '</span>' +
          '</div>' +
          '<div style="display:flex;justify-content:space-between;opacity:0.6;font-size:0.85em">' +
            '<span>' + s.ip + '</span><span>' + s.browser + '</span>' +
          '</div>' +
        '</div>';
      });
      container.innerHTML = html;
    }
  });

  // 41. oc-token
  register({
    type: 'oc-token',
    name: 'Token Gauge',
    icon: '🔑',
    category: 'openclaw',
    defaultW: 3,
    defaultH: 2,
    render: function(container, config) {
      var used = 7500;
      var total = 10000;
      var pct = (used / total) * 100;
      container.innerHTML =
        '<div style="text-align:center;padding:8px 0">' +
          '<div class="stat-label">Token Usage</div>' +
          '<div class="stat-value" style="font-size:1.3em;margin:6px 0">' + used.toLocaleString() + ' / ' + total.toLocaleString() + '</div>' +
          progressBar(pct) +
          '<div style="font-size:0.8em;opacity:0.6;margin-top:4px">' + pct.toFixed(0) + '% used</div>' +
        '</div>';
    }
  });

  // ── ADDITIONAL WIDGETS ──────────────────────────────────────────────

  // 42. world-clock
  register({
    type: 'world-clock',
    name: 'World Clock',
    icon: '🌐',
    category: 'time',
    defaultW: 4,
    defaultH: 2,
    render: function(container, config) {
      if (container._interval) clearInterval(container._interval);
      var zones = [
        { label: 'NY', tz: 'America/New_York' },
        { label: 'London', tz: 'Europe/London' },
        { label: 'Tokyo', tz: 'Asia/Tokyo' },
        { label: 'Sydney', tz: 'Australia/Sydney' }
      ];

      function update() {
        var html = '<div style="display:flex;justify-content:space-around;text-align:center;padding:4px 0">';
        zones.forEach(function(z) {
          var now = new Date();
          var timeStr = now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: z.tz });
          html += '<div>' +
            '<div class="stat-value" style="font-size:1.2em;font-family:monospace">' + timeStr + '</div>' +
            '<div class="stat-label" style="font-size:0.8em">' + z.label + '</div>' +
          '</div>';
        });
        html += '</div>';
        container.innerHTML = html;
      }
      update();
      container._interval = setInterval(update, 1000);
    }
  });

  // 43. battery
  register({
    type: 'battery',
    name: 'Battery Status',
    icon: '🔋',
    category: 'system',
    defaultW: 3,
    defaultH: 2,
    render: function(container, config) {
      var level = 78;
      var color = level >= 85 ? 'green' : level >= 40 ? 'green' : level >= 20 ? 'yellow' : 'red';
      container.innerHTML =
        '<div style="text-align:center;padding:8px 0">' +
          '<div style="font-size:1.5em;margin-bottom:4px">🔋</div>' +
          '<div class="stat-value" style="font-size:1.6em">' + level + '%</div>' +
          '<div class="stat-label" style="margin-bottom:6px">Charging</div>' +
          progressBarColor(level, color) +
          '<div style="font-size:0.8em;opacity:0.6;margin-top:4px">~2h 15m remaining</div>' +
        '</div>';
    }
  });

  // 44. speedtest
  register({
    type: 'speedtest',
    name: 'Speed Test',
    icon: '📶',
    category: 'system',
    defaultW: 4,
    defaultH: 2,
    render: function(container, config) {
      container.innerHTML =
        '<div style="display:flex;justify-content:space-around;text-align:center;padding:8px 0">' +
          '<div>' +
            '<div class="stat-label">↓ Download</div>' +
            '<div class="stat-value" style="font-size:1.3em">250 <span style="font-size:0.6em;opacity:0.6">Mbps</span></div>' +
          '</div>' +
          '<div>' +
            '<div class="stat-label">↑ Upload</div>' +
            '<div class="stat-value" style="font-size:1.3em">50 <span style="font-size:0.6em;opacity:0.6">Mbps</span></div>' +
          '</div>' +
          '<div>' +
            '<div class="stat-label">Ping</div>' +
            '<div class="stat-value" style="font-size:1.3em">12 <span style="font-size:0.6em;opacity:0.6">ms</span></div>' +
          '</div>' +
        '</div>';
    }
  });

  // 45. system-info
  register({
    type: 'system-info',
    name: 'System Info',
    icon: 'ℹ️',
    category: 'system',
    defaultW: 4,
    defaultH: 3,
    render: function(container, config) {
      var info = [
        { label: 'OS', value: 'Ubuntu 22.04 LTS' },
        { label: 'Hostname', value: 'lobster-srv-01' },
        { label: 'Kernel', value: '5.15.0-91-generic' },
        { label: 'Architecture', value: 'x86_64' },
        { label: 'CPU', value: 'AMD Ryzen 9 5900X (12 cores)' },
        { label: 'RAM', value: '64 GB DDR4' },
        { label: 'GPU', value: 'NVIDIA RTX 3080' }
      ];
      var html = '';
      info.forEach(function(i) {
        html += '<div class="stat-row" style="padding:2px 0"><span class="stat-label">' + i.label + '</span><span class="stat-value" style="font-size:0.9em">' + i.value + '</span></div>';
      });
      container.innerHTML = html;
    }
  });

  // 46. color-picker
  register({
    type: 'color-picker',
    name: 'Color Picker',
    icon: '🎨',
    category: 'embed',
    defaultW: 3,
    defaultH: 2,
    render: function(container, config) {
      var wid = container.dataset.widgetId || ('color-' + Math.random().toString(36).slice(2, 8));
      container.dataset.widgetId = wid;
      var presets = [
        '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7',
        '#DDA0DD', '#98D8C8', '#F7DC6F', '#BB8FCE', '#85C1E9',
        '#F1948A', '#82E0AA', '#F0B27A', '#AED6F1', '#D7BDE2'
      ];
      if (!_colorData[wid]) {
        _colorData[wid] = 0;
      }
      var idx = _colorData[wid];
      var color = presets[idx % presets.length];

      container.innerHTML =
        '<div data-role="color-display" style="text-align:center;padding:8px 0;cursor:pointer">' +
          '<div style="width:80px;height:80px;border-radius:12px;background:' + color + ';margin:0 auto;box-shadow:0 2px 8px ' + color + '66"></div>' +
          '<div class="stat-value" style="margin-top:8px;font-family:monospace">' + color + '</div>' +
          '<div class="stat-label" style="margin-top:2px">Click to cycle</div>' +
        '</div>';

      container.querySelector('[data-role="color-display"]').addEventListener('click', function() {
        _colorData[wid] = (_colorData[wid] + 1) % presets.length;
        var def = registry['color-picker'];
        def.render(container, config);
      });
    }
  });

  // 47. quote
  register({
    type: 'quote',
    name: 'Daily Quote',
    icon: '💬',
    category: 'embed',
    defaultW: 4,
    defaultH: 2,
    render: function(container, config) {
      var quotes = [
        { text: 'The only way to do great work is to love what you do.', author: 'Steve Jobs' },
        { text: 'Innovation distinguishes between a leader and a follower.', author: 'Steve Jobs' },
        { text: 'Stay hungry, stay foolish.', author: 'Steve Jobs' },
        { text: 'The best time to plant a tree was 20 years ago. The second best time is now.', author: 'Chinese Proverb' },
        { text: 'It does not matter how slowly you go as long as you do not stop.', author: 'Confucius' },
        { text: 'Everything you can imagine is real.', author: 'Pablo Picasso' },
        { text: 'Simplicity is the ultimate sophistication.', author: 'Leonardo da Vinci' },
        { text: 'The future belongs to those who believe in the beauty of their dreams.', author: 'Eleanor Roosevelt' },
        { text: 'In the middle of difficulty lies opportunity.', author: 'Albert Einstein' },
        { text: 'Life is what happens when you are busy making other plans.', author: 'John Lennon' },
        { text: 'The only impossible journey is the one you never begin.', author: 'Tony Robbins' },
        { text: 'Success is not final, failure is not fatal: it is the courage to continue that counts.', author: 'Winston Churchill' },
        { text: 'Believe you can and you are halfway there.', author: 'Theodore Roosevelt' },
        { text: 'The mind is everything. What you think you become.', author: 'Buddha' },
        { text: 'An unexamined life is not worth living.', author: 'Socrates' },
        { text: 'Turn your wounds into wisdom.', author: 'Oprah Winfrey' },
        { text: 'The only limit to our realization of tomorrow is our doubts of today.', author: 'Franklin D. Roosevelt' },
        { text: 'Do what you can, with what you have, where you are.', author: 'Theodore Roosevelt' },
        { text: 'Not all those who wander are lost.', author: 'J.R.R. Tolkien' },
        { text: 'What we think, we become.', author: 'Margaret Thatcher' },
        { text: 'Imagination is more important than knowledge.', author: 'Albert Einstein' },
        { text: 'The journey of a thousand miles begins with one step.', author: 'Lao Tzu' },
        { text: 'That which does not kill us makes us stronger.', author: 'Friedrich Nietzsche' },
        { text: 'Be yourself; everyone else is already taken.', author: 'Oscar Wilde' }
      ];
      var idx = Math.floor(Math.random() * quotes.length);
      var q = quotes[idx];
      container.innerHTML =
        '<div style="text-align:center;padding:12px 8px">' +
          '<div style="font-style:italic;font-size:1em;line-height:1.4">"' + q.text + '"</div>' +
          '<div style="margin-top:8px;opacity:0.6;font-size:0.85em">— ' + q.author + '</div>' +
        '</div>';
    }
  });

  // 48. habit-tracker
  register({
    type: 'habit-tracker',
    name: 'Habit Tracker',
    icon: '📊',
    category: 'time',
    defaultW: 4,
    defaultH: 3,
    render: function(container, config) {
      var wid = container.dataset.widgetId || ('habit-' + Math.random().toString(36).slice(2, 8));
      container.dataset.widgetId = wid;
      var habits = config.habits || ['Exercise', 'Read', 'Meditate', 'Code'];
      if (!_habitData[wid]) {
        _habitData[wid] = {};
        habits.forEach(function(h) { _habitData[wid][h] = [false, false, false, false, false, false, false]; });
      }
      var data = _habitData[wid];
      var days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

      function draw() {
        var html = '<table style="width:100%;font-size:0.8em;text-align:center">';
        html += '<tr><th style="text-align:left"></th>';
        days.forEach(function(d) { html += '<th style="padding:2px 4px">' + d + '</th>'; });
        html += '</tr>';
        habits.forEach(function(h) {
          if (!data[h]) data[h] = [false, false, false, false, false, false, false];
          html += '<tr><td style="text-align:left;font-weight:500;padding:2px 0">' + h + '</td>';
          for (var d = 0; d < 7; d++) {
            var checked = data[h][d];
            html += '<td><input type="checkbox" data-habit="' + h + '" data-day="' + d + '" ' + (checked ? 'checked' : '') + ' style="cursor:pointer" /></td>';
          }
          html += '</tr>';
        });
        html += '</table>';
        container.innerHTML = html;

        container.querySelectorAll('input[type="checkbox"]').forEach(function(cb) {
          cb.addEventListener('change', function() {
            var habit = this.dataset.habit;
            var day = parseInt(this.dataset.day);
            data[habit][day] = this.checked;
          });
        });
      }
      draw();
    }
  });

  // 49. bookmarks
  register({
    type: 'bookmarks',
    name: 'Bookmarks',
    icon: '⭐',
    category: 'embed',
    defaultW: 4,
    defaultH: 3,
    render: function(container, config) {
      var bmStr = config.bookmarks || 'GitHub|https://github.com\nYouTube|https://youtube.com\nTwitter|https://twitter.com\nReddit|https://reddit.com\nWikipedia|https://wikipedia.org';
      var bookmarks = bmStr.split('\n').filter(function(l) { return l.trim(); }).map(function(l) {
        var parts = l.split('|');
        return { name: parts[0].trim(), url: (parts[1] || '#').trim() };
      });
      var html = '';
      bookmarks.forEach(function(bm) {
        var domain = '';
        try { domain = new URL(bm.url).hostname; } catch(e) { domain = bm.url; }
        html += '<div class="list-item" style="padding:4px 0">' +
          '<a href="' + bm.url + '" target="_blank" rel="noopener" style="color:var(--fg);text-decoration:none;display:flex;align-items:center;gap:8px">' +
            '<span>⭐</span>' +
            '<div style="flex:1">' +
              '<div style="font-weight:500">' + bm.name + '</div>' +
              '<div style="font-size:0.75em;opacity:0.5">' + domain + '</div>' +
            '</div>' +
          '</a>' +
        '</div>';
      });
      container.innerHTML = html;
    },
    configForm: function(config) {
      return '<label>Bookmarks (one per line, name|url)<textarea data-config="bookmarks" rows="5" style="width:100%">' + (config.bookmarks || 'GitHub|https://github.com\nYouTube|https://youtube.com') + '</textarea></label>';
    }
  });

  // 50. markdown
  register({
    type: 'markdown',
    name: 'Markdown Note',
    icon: '📄',
    category: 'embed',
    defaultW: 4,
    defaultH: 3,
    render: function(container, config) {
      var src = config.content || '# Hello World\n\nThis is a **markdown** widget with *italic* support.\n\n## Features\n\n- Bold text\n- Italic text\n- Headers\n- Lists\n\nEdit the content in widget config.';
      var html = src
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/^### (.+)$/gm, '<h3>$1</h3>')
        .replace(/^## (.+)$/gm, '<h2 style="margin:8px 0 4px">$1</h2>')
        .replace(/^# (.+)$/gm, '<h1 style="margin:8px 0 4px">$1</h1>')
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\*(.+?)\*/g, '<em>$1</em>')
        .replace(/^- (.+)$/gm, '<div style="padding-left:12px">• $1</div>')
        .replace(/\n\n/g, '<br/><br/>')
        .replace(/\n/g, '<br/>');
      container.innerHTML = '<div style="font-size:0.9em;line-height:1.5;padding:4px">' + html + '</div>';
    },
    configForm: function(config) {
      return '<label>Markdown Content<textarea data-config="content" rows="8" style="width:100%">' + (config.content || '# Hello\n\n**Bold** and *italic* text.\n\n- List item 1\n- List item 2') + '</textarea></label>';
    }
  });

  // ── Populate category widget arrays ─────────────────────────────────

  Object.values(registry).forEach(function(def) {
    var cat = categories.find(function(c) { return c.id === def.category; });
    if (cat) cat.widgets.push(def.type);
  });

  return { register: register, get: get, getAll: getAll, getCategories: getCategories, _todoData: _todoData, _notesData: _notesData, _habitData: _habitData, _colorData: _colorData };
})();
