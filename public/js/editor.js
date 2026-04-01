window.LB = window.LB || {};
LB.editor = (() => {
  let editMode = false;
  let configWidgetId = null;

  function init() {
    // Ctrl+E toggles edit mode
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.key === 'e') {
        e.preventDefault();
        toggle();
      }
      if (e.key === 'Escape') {
        if (editMode) toggle();
        closeConfig();
        LB.templates.close();
      }
    });

    document.getElementById('edit-btn').addEventListener('click', toggle);
    document.getElementById('save-btn').addEventListener('click', save);
    document.getElementById('template-btn').addEventListener('click', () => LB.templates.open());
    document.getElementById('theme-select').addEventListener('change', (e) => {
      LB.app.setTheme(e.target.value);
    });

    // Populate sidebar widget list
    populateSidebar();

    // Widget search
    document.getElementById('widget-search').addEventListener('input', (e) => {
      filterSidebar(e.target.value);
    });
  }

  function toggle() {
    editMode = !editMode;
    document.body.classList.toggle('edit-mode', editMode);
    document.getElementById('sidebar').classList.toggle('open', editMode);
    document.getElementById('dashboard').classList.toggle('edit-mode', editMode);
    document.getElementById('save-btn').style.display = editMode ? '' : 'none';
    document.getElementById('template-btn').style.display = editMode ? '' : 'none';
    document.getElementById('theme-select').style.display = editMode ? '' : 'none';
    document.getElementById('edit-hint').style.display = editMode ? 'none' : '';
    document.getElementById('edit-btn').textContent = editMode ? '✅' : '✏️';
    LB.grid.render();
  }

  function isEditMode() { return editMode; }

  function populateSidebar() {
    const list = document.getElementById('widget-list');
    const categories = LB.widgets.getCategories();
    list.innerHTML = '';

    categories.forEach(cat => {
      const catEl = document.createElement('div');
      catEl.className = 'widget-category';
      catEl.dataset.category = cat.id;
      catEl.innerHTML = `<div class="category-title">${cat.icon} ${cat.name}</div>`;

      cat.widgets.forEach(w => {
        const item = document.createElement('div');
        item.className = 'widget-item';
        item.dataset.type = w.type;
        item.innerHTML = `<span class="widget-item-icon">${w.icon}</span><span class="widget-item-name">${w.name}</span>`;
        item.addEventListener('click', () => {
          LB.grid.addWidget(w.type);
          LB.app.toast('Added ' + w.name, 'success');
        });
        // Also support drag from sidebar
        item.draggable = true;
        item.addEventListener('dragstart', (e) => {
          e.dataTransfer.setData('widget-type', w.type);
        });
        catEl.appendChild(item);
      });

      list.appendChild(catEl);
    });

    // Dashboard accepts drops
    document.getElementById('dashboard').addEventListener('dragover', (e) => {
      if (editMode) e.preventDefault();
    });
    document.getElementById('dashboard').addEventListener('drop', (e) => {
      e.preventDefault();
      const type = e.dataTransfer.getData('widget-type');
      if (type) {
        // Calculate grid position from drop point
        const rect = document.getElementById('dashboard').getBoundingClientRect();
        const colW = (rect.width - 32 - 12 * 11) / 12;
        const x = Math.floor((e.clientX - rect.left - 16) / (colW + 12));
        const y = Math.floor((e.clientY - rect.top - 16) / (80 + 12));
        LB.grid.addWidget(type, Math.max(0, x), Math.max(0, y));
        LB.app.toast('Added widget', 'success');
      }
    });
  }

  function filterSidebar(query) {
    const q = query.toLowerCase();
    document.querySelectorAll('.widget-item').forEach(el => {
      const name = el.querySelector('.widget-item-name').textContent.toLowerCase();
      el.style.display = name.includes(q) ? '' : 'none';
    });
    document.querySelectorAll('.widget-category').forEach(el => {
      const hasVisible = el.querySelector('.widget-item:not([style*="display: none"])');
      el.style.display = hasVisible ? '' : 'none';
    });
  }

  async function save() {
    const data = {
      name: 'My Dashboard',
      theme: document.documentElement.dataset.theme || 'default',
      widgets: LB.grid.getWidgets()
    };
    try {
      await fetch('/api/dashboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      LB.app.toast('Dashboard saved!', 'success');
    } catch (e) {
      LB.app.toast('Save failed: ' + e.message, 'error');
    }
  }

  function openConfig(widgetId) {
    const w = LB.grid.getWidget(widgetId);
    if (!w) return;
    const typeDef = LB.widgets.get(w.type);
    configWidgetId = widgetId;

    document.getElementById('config-modal-title').textContent = 'Configure ' + (typeDef ? typeDef.name : w.type);
    const body = document.getElementById('config-modal-body');

    if (typeDef && typeDef.configForm) {
      body.innerHTML = typeDef.configForm(w.config || {});
    } else {
      body.innerHTML = '<p style="color:var(--text-muted)">No configuration options for this widget.</p>';
    }

    document.getElementById('config-modal').style.display = '';
  }

  function closeConfig() {
    document.getElementById('config-modal').style.display = 'none';
    configWidgetId = null;
  }

  function saveConfig() {
    if (!configWidgetId) return;
    const body = document.getElementById('config-modal-body');
    const inputs = body.querySelectorAll('[data-config]');
    const config = {};
    inputs.forEach(input => {
      if (input.type === 'checkbox') config[input.dataset.config] = input.checked;
      else if (input.type === 'number') config[input.dataset.config] = Number(input.value);
      else config[input.dataset.config] = input.value;
    });
    LB.grid.updateWidgetConfig(configWidgetId, config);
    closeConfig();
    LB.app.toast('Widget updated', 'success');
  }

  function removeWidget(id) {
    LB.grid.removeWidget(id);
    LB.app.toast('Widget removed', 'success');
  }

  return { init, toggle, isEditMode, openConfig, closeConfig, saveConfig, removeWidget };
})();
