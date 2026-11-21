// ===== DÉMARRAGE (chargé en dernier) =====
applyTranslations();
$('#demo-bar').classList.toggle('hidden', !DEMO);
Backend.start(render);

addEventListener('hashchange', () => { window.__navCount++; closeSheet(); render(); });

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

// Test de non-régression : ?demo&smoke (mode démo uniquement, voir tests/smoke.js)
if (DEMO && new URLSearchParams(location.search).has('smoke')) {
  setTimeout(() => { const s = document.createElement('script'); s.src = 'tests/smoke.js?' + Date.now(); document.body.appendChild(s); }, 400);
}
