window.LB = window.LB || {};
LB.templates = (() => {
  let templates = [];

  async function init() {
    await loadTemplates();
  }

  async function loadTemplates() {
    try {
      const res = await fetch('/api/templates');
      templates = await res.json();
    } catch (e) {
      templates = [];
    }
  }

  function open() {
    renderList();
    document.getElementById('template-modal').style.display = '';
  }

  function close() {
    document.getElementById('template-modal').style.display = 'none';
  }

  function renderList() {
    const list = document.getElementById('template-list');
    // Add built-in starter templates + saved templates
    const allTemplates = [...getBuiltinTemplates(), ...templates];

    if (allTemplates.length === 0) {
      list.innerHTML = '<p style="color:var(--text-muted);text-align:center;padding:40px">No templates yet. Export your current dashboard to create one!</p>';
      return;
    }

    list.innerHTML = allTemplates.map(t => `
      <div class="template-card" data-id="${t.id}">
        <div class="template-preview">${t.icon || '🦞'}</div>
        <div class="template-info">
          <div class="template-name">${t.name}</div>
          <div class="template-meta">${t.widgets ? t.widgets.length : 0} widgets · ${t.theme || 'default'} theme</div>
        </div>
        <div class="template-card-actions">
          <button class="btn btn-sm btn-primary" onclick="LB.templates.apply('${t.id}')">Apply</button>
          ${t.builtin ? '' : `<button class="btn btn-sm btn-danger" onclick="LB.templates.remove('${t.id}')">Delete</button>`}
        </div>
      </div>
    `).join('');
  }

  function getBuiltinTemplates() {
    return [
      {
        id: 'builtin-system',
        name: 'System Monitor',
        icon: '🖥️',
        builtin: true,
        theme: 'default',
        widgets: [
          { id: 'b1', type: 'cpu-memory', x: 0, y: 0, w: 4, h: 2, config: {} },
          { id: 'b2', type: 'disk-usage', x: 4, y: 0, w: 4, h: 2, config: {} },
          { id: 'b3', type: 'network-speed', x: 8, y: 0, w: 4, h: 2, config: {} },
          { id: 'b4', type: 'uptime', x: 0, y: 2, w: 3, h: 2, config: {} },
          { id: 'b5', type: 'clock', x: 3, y: 2, w: 3, h: 2, config: {} },
          { id: 'b6', type: 'docker', x: 6, y: 2, w: 6, h: 3, config: {} }
        ]
      },
      {
        id: 'builtin-productivity',
        name: 'Productivity',
        icon: '⏰',
        builtin: true,
        theme: 'default',
        widgets: [
          { id: 'p1', type: 'clock', x: 0, y: 0, w: 4, h: 2, config: {} },
          { id: 'p2', type: 'todo', x: 4, y: 0, w: 4, h: 4, config: {} },
          { id: 'p3', type: 'pomodoro', x: 8, y: 0, w: 4, h: 2, config: {} },
          { id: 'p4', type: 'notes', x: 0, y: 2, w: 4, h: 3, config: {} },
          { id: 'p5', type: 'countdown', x: 8, y: 2, w: 4, h: 2, config: {} }
        ]
      },
      {
        id: 'builtin-finance',
        name: 'Finance & Weather',
        icon: '💰',
        builtin: true,
        theme: 'paper',
        widgets: [
          { id: 'f1', type: 'stock-ticker', x: 0, y: 0, w: 6, h: 3, config: {} },
          { id: 'f2', type: 'crypto', x: 6, y: 0, w: 6, h: 3, config: {} },
          { id: 'f3', type: 'weather', x: 0, y: 3, w: 4, h: 3, config: {} },
          { id: 'f4', type: 'world-weather', x: 4, y: 3, w: 4, h: 3, config: {} },
          { id: 'f5', type: 'clock', x: 8, y: 3, w: 4, h: 2, config: {} }
        ]
      }
    ];
  }

  function apply(id) {
    const allTemplates = [...getBuiltinTemplates(), ...templates];
    const t = allTemplates.find(t => t.id === id);
    if (!t) return;

    // Deep clone widgets with new IDs
    const newWidgets = t.widgets.map(w => ({
      ...w,
      id: 'w-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5),
      config: { ...(w.config || {}) }
    }));

    LB.grid.setWidgets(newWidgets);
    if (t.theme) LB.app.setTheme(t.theme);
    close();
    LB.app.toast('Template applied!', 'success');
  }

  async function exportCurrent() {
    const widgets = LB.grid.getWidgets();
    const name = prompt('Template name:', 'My Template') || 'My Template';
    const template = {
      name,
      icon: '🦞',
      theme: document.documentElement.dataset.theme || 'default',
      widgets: widgets.map(w => ({ ...w }))
    };

    try {
      const res = await fetch('/api/templates', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(template)
      });
      const saved = await res.json();
      templates.push(saved);
      renderList();
      LB.app.toast('Template saved!', 'success');
    } catch (e) {
      LB.app.toast('Export failed', 'error');
    }
  }

  function importFile(event) {
    const file = event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const data = JSON.parse(e.target.result);
        if (data.widgets) {
          const template = {
            name: data.name || file.name.replace('.json', ''),
            icon: data.icon || '📦',
            theme: data.theme || 'default',
            widgets: data.widgets
          };
          const res = await fetch('/api/templates', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(template)
          });
          const saved = await res.json();
          templates.push(saved);
          renderList();
          LB.app.toast('Template imported!', 'success');
        }
      } catch (err) {
        LB.app.toast('Invalid template file', 'error');
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  }

  async function remove(id) {
    try {
      await fetch('/api/templates/' + id, { method: 'DELETE' });
      templates = templates.filter(t => t.id !== id);
      renderList();
      LB.app.toast('Template deleted', 'success');
    } catch (e) {
      LB.app.toast('Delete failed', 'error');
    }
  }

  return { init, open, close, apply, exportCurrent, importFile, remove };
})();
