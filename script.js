(() => {
  const displayEl = document.getElementById('display');
  let expr = '';
  // Configure your deployed Google Apps Script Web App URL and secret token.
  // For security, create a local `config.js` (copy `config.example.js`) and fill the secret.
  let GAS_DEPLOYMENT_URL = 'https://script.google.com/macros/s/AKfycbyKkGHglIidtL7UVn4TpkPWM0zY82oDDw-MoTdgcwxh69Y4U3Ea53VMTAa1A4lM-HqX/exec';
  let GAS_WEBHOOK_SECRET = 'REPLACE_WITH_YOUR_SECRET';
  // If a global `CONFIG` exists (from config.js), prefer its values.
  try{
    if (window.CONFIG) {
      GAS_DEPLOYMENT_URL = window.CONFIG.GAS_DEPLOYMENT_URL || GAS_DEPLOYMENT_URL;
      GAS_WEBHOOK_SECRET = window.CONFIG.GAS_WEBHOOK_SECRET || GAS_WEBHOOK_SECRET;
    }
  }catch(e){ /* ignore in non-browser contexts */ }

  function updateDisplay(text){
    displayEl.textContent = text;
  }

  function appendValue(v){
    if (expr === '0' && v !== '.') expr = v;
    else expr += v;
    updateDisplay(expr || '0');
  }

  function clearAll(){ expr = ''; updateDisplay('0'); }

  function backspace(){
    expr = expr.slice(0,-1);
    updateDisplay(expr || '0');
  }

  function toggleSign(){
    // toggle sign of the last number in expr
    const m = expr.match(/(.*?)([-]?\d+(?:\.\d*)?)$/);
    if (!m) return;
    const prefix = m[1]||'';
    const num = m[2];
    if (num.startsWith('-')) expr = prefix + num.slice(1);
    else expr = prefix + '-' + num;
    updateDisplay(expr);
  }

  function applyPercent(){
    // convert last number to number/100
    const m = expr.match(/(.*?)(-?\d+(?:\.\d*)?)$/);
    if (!m) return;
    const prefix = m[1]||'';
    const num = parseFloat(m[2]);
    const replaced = (num/100).toString();
    expr = prefix + replaced;
    updateDisplay(expr);
  }

  function sanitize(input){
    return input.replace(/×/g,'*').replace(/÷/g,'/');
  }

  function calculate(){
    if (!expr) return;
    const safe = sanitize(expr);
    if (!/^[0-9+\-*/().\s]+$/.test(safe)){
      updateDisplay('Error');
      expr='';
      return;
    }
    try{
      // evaluate safely
      const res = Function('"use strict"; return (' + safe + ')')();
      if (typeof res === 'number' && isFinite(res)){
        const rounded = Math.round((res + Number.EPSILON) * 1e12)/1e12;
        expr = String(rounded);
        updateDisplay(expr);
        // send result to Google Apps Script (best-effort, non-blocking)
        try{ sendCalculationToGAS(safe, expr); }catch(e){ console.warn('GAS send failed', e); }
      } else {
        updateDisplay('Error'); expr='';
      }
    }catch(e){ updateDisplay('Error'); expr=''; }
  }

  function sendCalculationToGAS(expression, result){
    if (!GAS_DEPLOYMENT_URL) return;
    const payload = { token: GAS_WEBHOOK_SECRET, expression, result, meta: navigator.userAgent };
    fetch(GAS_DEPLOYMENT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })
    .then(r=>r.json())
    .then(j=>console.log('GAS response', j))
    .catch(err=>console.warn('GAS send error', err));
  }

  document.querySelectorAll('.buttons button').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const v = btn.getAttribute('data-value');
      const action = btn.getAttribute('data-action');
      if (v) appendValue(v);
      else if (action === 'clear') clearAll();
      else if (action === 'backspace') backspace();
      else if (action === 'toggle-sign') toggleSign();
      else if (action === 'percent') applyPercent();
      else if (action === 'equals') calculate();
    });
  });

  // keyboard support
  window.addEventListener('keydown', (e)=>{
    if (e.key >= '0' && e.key <= '9') { appendValue(e.key); return; }
    if (e.key === '.') { appendValue('.'); return; }
    if (e.key === 'Enter' || e.key === '='){ e.preventDefault(); calculate(); return; }
    if (e.key === 'Backspace'){ backspace(); return; }
    if (e.key === 'Escape'){ clearAll(); return; }
    if (['+','-','*','/','(',')'].includes(e.key)){ appendValue(e.key); return; }
    if (e.key === '%'){ applyPercent(); return; }
  });

})();
