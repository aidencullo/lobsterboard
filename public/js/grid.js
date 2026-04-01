window.LB = window.LB || {};
LB.grid = (() => {
  const COLS = 12;
  const ROW_HEIGHT = 80;
  const GAP = 12;
  const PADDING = 16;

  let dashboard = null; // #dashboard element
  let widgets = []; // current widget instances array
  let dragging = null; // { id, offsetX, offsetY, startX, startY, startW, startH, mode:'move'|'resize' }
  let placeholder = null; // grid placeholder element

  function init() {
    dashboard = document.getElementById('dashboard');
    // Listen for mouse events on dashboard for drag/resize
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  }

  // Create a widget card DOM element
  function createWidgetEl(widget) {
    const el = document.createElement('div');
    el.className = 'widget-card';
    el.dataset.id = widget.id;
    el.style.gridColumn = `${widget.x + 1} / span ${widget.w}`;
    el.style.gridRow = `${widget.y + 1} / span ${widget.h}`;

    const typeDef = LB.widgets.get(widget.type);

    el.innerHTML = `
      <div class="widget-header">
        <span class="widget-icon">${typeDef ? typeDef.icon : '📦'}</span>
        <span class="widget-title">${typeDef ? typeDef.name : widget.type}</span>
        <div class="widget-actions">
          <button class="widget-config-btn" title="Configure" onclick="LB.editor.openConfig('${widget.id}')">⚙️</button>
          <button class="widget-remove-btn" title="Remove" onclick="LB.editor.removeWidget('${widget.id}')">✕</button>
        </div>
      </div>
      <div class="widget-body"></div>
      <div class="resize-handle"></div>
    `;

    // Make draggable in edit mode
    el.querySelector('.widget-header').addEventListener('mousedown', (e) => {
      if (!LB.editor.isEditMode()) return;
      if (e.target.closest('button')) return;
      e.preventDefault();
      startDrag(widget.id, e, 'move');
    });

    el.querySelector('.resize-handle').addEventListener('mousedown', (e) => {
      if (!LB.editor.isEditMode()) return;
      e.preventDefault();
      e.stopPropagation();
      startDrag(widget.id, e, 'resize');
    });

    return el;
  }

  function startDrag(id, e, mode) {
    const el = dashboard.querySelector(`[data-id="${id}"]`);
    const w = widgets.find(w => w.id === id);
    if (!el || !w) return;

    el.classList.add('dragging');

    dragging = {
      id, mode,
      startMouseX: e.clientX,
      startMouseY: e.clientY,
      startX: w.x, startY: w.y,
      startW: w.w, startH: w.h
    };

    // Show placeholder
    placeholder = document.createElement('div');
    placeholder.className = 'grid-placeholder';
    placeholder.style.gridColumn = `${w.x + 1} / span ${w.w}`;
    placeholder.style.gridRow = `${w.y + 1} / span ${w.h}`;
    dashboard.appendChild(placeholder);
  }

  function onMouseMove(e) {
    if (!dragging) return;

    const rect = dashboard.getBoundingClientRect();
    const colW = (rect.width - PADDING * 2 - GAP * (COLS - 1)) / COLS;
    const rowH = ROW_HEIGHT;

    const w = widgets.find(w => w.id === dragging.id);
    const el = dashboard.querySelector(`[data-id="${dragging.id}"]`);
    if (!w || !el) return;

    if (dragging.mode === 'move') {
      const dx = e.clientX - dragging.startMouseX;
      const dy = e.clientY - dragging.startMouseY;
      const dCols = Math.round(dx / (colW + GAP));
      const dRows = Math.round(dy / (rowH + GAP));
      w.x = Math.max(0, Math.min(COLS - w.w, dragging.startX + dCols));
      w.y = Math.max(0, dragging.startY + dRows);
    } else {
      const dx = e.clientX - dragging.startMouseX;
      const dy = e.clientY - dragging.startMouseY;
      const dCols = Math.round(dx / (colW + GAP));
      const dRows = Math.round(dy / (rowH + GAP));
      w.w = Math.max(1, Math.min(COLS - w.x, dragging.startW + dCols));
      w.h = Math.max(1, dragging.startH + dRows);
    }

    el.style.gridColumn = `${w.x + 1} / span ${w.w}`;
    el.style.gridRow = `${w.y + 1} / span ${w.h}`;

    if (placeholder) {
      placeholder.style.gridColumn = `${w.x + 1} / span ${w.w}`;
      placeholder.style.gridRow = `${w.y + 1} / span ${w.h}`;
    }
  }

  function onMouseUp() {
    if (!dragging) return;
    const el = dashboard.querySelector(`[data-id="${dragging.id}"]`);
    if (el) el.classList.remove('dragging');
    if (placeholder) { placeholder.remove(); placeholder = null; }
    dragging = null;
  }

  // Render all widgets
  function render() {
    // Remove existing widget cards
    dashboard.querySelectorAll('.widget-card').forEach(el => el.remove());

    const emptyState = document.getElementById('empty-state');
    if (widgets.length === 0) {
      if (emptyState) emptyState.style.display = '';
      return;
    }
    if (emptyState) emptyState.style.display = 'none';

    widgets.forEach(w => {
      const el = createWidgetEl(w);
      dashboard.appendChild(el);
      // Render widget content
      const typeDef = LB.widgets.get(w.type);
      if (typeDef && typeDef.render) {
        typeDef.render(el.querySelector('.widget-body'), w.config || {});
      }
    });
  }

  // Add a widget
  function addWidget(type, x, y) {
    const typeDef = LB.widgets.get(type);
    if (!typeDef) return;
    const id = 'w-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5);
    // Find next free y position if not specified
    if (y === undefined) {
      y = 0;
      widgets.forEach(w => { y = Math.max(y, w.y + w.h); });
    }
    if (x === undefined) x = 0;
    const widget = {
      id,
      type,
      x: Math.min(x, COLS - typeDef.defaultW),
      y,
      w: typeDef.defaultW || 3,
      h: typeDef.defaultH || 2,
      config: {}
    };
    widgets.push(widget);
    render();
    return widget;
  }

  function removeWidget(id) {
    widgets = widgets.filter(w => w.id !== id);
    render();
  }

  function getWidgets() { return widgets; }
  function setWidgets(w) { widgets = w; render(); }
  function getWidget(id) { return widgets.find(w => w.id === id); }

  function updateWidgetConfig(id, config) {
    const w = widgets.find(w => w.id === id);
    if (w) {
      w.config = { ...w.config, ...config };
      render();
    }
  }

  return { init, render, addWidget, removeWidget, getWidgets, setWidgets, getWidget, updateWidgetConfig, COLS };
})();
