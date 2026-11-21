// ===== MODE CUISINE : une étape par écran, écran maintenu allumé, minuteur =====

const cookChecked = {};        // ingrédients cochés pendant la cuisine (non enregistrés)
let cookTimer = null;          // { end, total, tick }
let wakeLock = null, wakeWanted = false;

function renderCook(r) {
  const steps = r.steps || [];
  const n = steps.length;
  const i = Math.min(UI.cookStep, n - 1);
  const step = steps[i] || { text: '' };
  const serv = servingsOf(r);
  const checked = cookChecked[r.id] || (cookChecked[r.id] = new Set());
  const last = i === n - 1;
  return `<div class="cook">
    <div class="bars">${steps.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div>
    <div class="cook-head">
      <span id="awake">${wakeLock ? t('awakeOn') : t('awakeOff')}</span>
      <button class="round dark" onclick="goBack('r/${esc(r.id)}')" aria-label="${t('quitCook')}">${icon('x')}</button>
    </div>
    <div class="cook-n" aria-hidden="true">${i + 1}</div>
    <p class="sr-only">${t('stepOf', { i: i + 1, n })}</p>
    <p class="cook-step" aria-live="polite">${esc(step.text)}</p>
    ${step.timerMin ? `<button class="timer" id="timer-btn" onclick="toggleTimer(${step.timerMin})">${icon('timer')}<span id="timer-txt">${timerLabel(step.timerMin)}</span></button>` : ''}
    <div class="pills">${(r.ingredients || []).map((ing, k) => {
      const f = fmtIngredient(ing, r.servings, serv);
      return `<button class="pill-c ${checked.has(k) ? 'done' : ''}" aria-pressed="${checked.has(k)}" onclick="toggleCookIng(${jsq(r.id)}, ${k})">${icon('check', 'i xs')}${esc(f.qty ? `${f.qty} ${ing.name.charAt(0).toLowerCase()}${ing.name.slice(1)}` : ing.name)}</button>`;
    }).join('')}</div>
    <div class="cook-foot">
      <button class="btn sq dark" onclick="cookMove(-1)" aria-label="${t('prev')}" ${i === 0 ? 'disabled' : ''}>${icon('back')}</button>
      <button class="btn" onclick="${last ? `finishCook(${jsq(r.id)})` : 'cookMove(1)'}">${last ? t('finish') : t('next')}</button>
    </div>
  </div>`;
}

function cookMove(d) {
  const r = recipeById(route().id); if (!r) return;
  UI.cookStep = Math.max(0, Math.min((r.steps || []).length - 1, UI.cookStep + d));
  render();
}
function toggleCookIng(id, k) {
  const s = cookChecked[id] || (cookChecked[id] = new Set());
  s.has(k) ? s.delete(k) : s.add(k);
  render();
}
function finishCook(id) {
  stopTimer();
  releaseWakeLock();
  UI.cookStep = 0;
  delete cookChecked[id];
  go('r/' + encodeURIComponent(id));
  toast(t('cookDone'));
}

// ===== Écran allumé (Screen Wake Lock) =====
async function requestWakeLock() {
  wakeWanted = true;
  if (!('wakeLock' in navigator) || wakeLock) return;
  try {
    wakeLock = await navigator.wakeLock.request('screen');
    wakeLock.addEventListener('release', () => { wakeLock = null; updateAwake(); });
  } catch (e) { wakeLock = null; }
  updateAwake();
}
function releaseWakeLock() {
  wakeWanted = false;
  if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
}
function updateAwake() { const el = $('#awake'); if (el) el.textContent = wakeLock ? t('awakeOn') : t('awakeOff'); }
// Le verrou saute quand l'appli passe en arrière-plan : on le redemande au retour
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && wakeWanted && route().name === 'cook') requestWakeLock();
});
function afterCookRender() { if (!wakeLock) requestWakeLock(); }

// ===== Minuteur =====
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
function timerLabel(min) {
  if (!cookTimer) return t('timer', { n: min });
  return mmss(Math.max(0, Math.ceil((cookTimer.end - Date.now()) / 1000)));
}
function toggleTimer(min) {
  if (cookTimer) { stopTimer(); render(); return; }
  cookTimer = { end: Date.now() + min * 60000, total: min };
  cookTimer.tick = setInterval(() => {
    const left = cookTimer.end - Date.now();
    const el = $('#timer-txt');
    if (el) el.textContent = mmss(Math.max(0, Math.ceil(left / 1000)));
    $('#timer-btn')?.classList.add('running');
    if (left <= 0) timerDone();
  }, 250);
  render();
}
function stopTimer() { if (cookTimer) { clearInterval(cookTimer.tick); cookTimer = null; } }
function timerDone() {
  stopTimer();
  toast(t('timerDone'));
  try { navigator.vibrate && navigator.vibrate([300, 150, 300, 150, 300]); } catch (e) {}
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.35, 0.7].forEach(d => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 880; g.gain.value = 0.15;
      o.connect(g); g.connect(ctx.destination);
      o.start(ctx.currentTime + d); o.stop(ctx.currentTime + d + 0.2);
    });
  } catch (e) {}
  if (route().name === 'cook') render();
}
