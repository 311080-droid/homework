(() => {
  const displayEl = document.getElementById('display');
  let expr = '';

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
      } else {
        updateDisplay('Error'); expr='';
      }
    }catch(e){ updateDisplay('Error'); expr=''; }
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
