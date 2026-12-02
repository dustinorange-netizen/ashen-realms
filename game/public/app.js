const status = document.getElementById('status');
(async () => {
  try {
    const response = await fetch('/api/health',{cache:'no-store'});
    const result = await response.json();
    status.textContent = response.ok && result.database === 'ready' ? 'Local server and database ready.' : 'Local database unavailable.';
  } catch { status.textContent = 'Cannot reach local server.'; }
})();
