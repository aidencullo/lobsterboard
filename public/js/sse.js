window.LB = window.LB || {};
LB.sse = (() => {
  let source = null;
  let listeners = [];

  function init() {
    connect();
  }

  function connect() {
    if (source) source.close();
    source = new EventSource('/api/sse/system');

    source.onmessage = (e) => {
      try {
        const data = JSON.parse(e.data);
        listeners.forEach(fn => fn(data));
        // Also update any rendered widgets that consume SSE
        updateWidgets(data);
      } catch (err) {}
    };

    source.onerror = () => {
      // Reconnect after 5 seconds
      setTimeout(connect, 5000);
    };
  }

  function updateWidgets(data) {
    const widgets = LB.grid.getWidgets();
    widgets.forEach(w => {
      const typeDef = LB.widgets.get(w.type);
      if (typeDef && typeDef.onData) {
        const el = document.querySelector(`[data-id="${w.id}"] .widget-body`);
        if (el) typeDef.onData(el, data, w.config || {});
      }
    });
  }

  function subscribe(fn) {
    listeners.push(fn);
    return () => { listeners = listeners.filter(l => l !== fn); };
  }

  function disconnect() {
    if (source) source.close();
    source = null;
  }

  return { init, subscribe, disconnect };
})();
