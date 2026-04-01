window.LB = window.LB || {};
LB.app = (() => {
  let currentTheme = 'default';

  async function init() {
    // Init modules
    LB.grid.init();
    LB.editor.init();
    await LB.templates.init();

    // Load saved dashboard
    try {
      const res = await fetch('/api/dashboard');
      const data = await res.json();
      if (data.theme) setTheme(data.theme);
      if (data.widgets && data.widgets.length > 0) {
        LB.grid.setWidgets(data.widgets);
      }
    } catch (e) {
      console.log('No saved dashboard');
    }

    // Start SSE
    LB.sse.init();

    // Restore theme from localStorage
    const savedTheme = localStorage.getItem('lb-theme');
    if (savedTheme) setTheme(savedTheme);

    console.log('🦞 LobsterBoard initialized');
  }

  function setTheme(theme) {
    currentTheme = theme;
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('lb-theme', theme);
    const select = document.getElementById('theme-select');
    if (select) select.value = theme;
  }

  function getTheme() { return currentTheme; }

  function toast(message, type) {
    const el = document.getElementById('toast');
    el.textContent = message;
    el.className = 'toast ' + (type || '') + ' show';
    setTimeout(() => { el.classList.remove('show'); }, 3000);
  }

  // Init on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  return { init, setTheme, getTheme, toast };
})();
