'use strict';
(() => {
  const frame=document.getElementById('preview'), status=document.getElementById('status');
  const modern=document.getElementById('new'), classic=document.getElementById('old');
  const crew=document.getElementById('crew');
  let adapter;
  function select(on){
    if(!adapter)return;
    adapter.setEnabled(on);crew.disabled=!on;
    modern.setAttribute('aria-pressed',String(on));
    classic.setAttribute('aria-pressed',String(!on));
    status.textContent=on?'New art is active on Level 1 only.':'Classic art. Same call, same clock.';
  }
  const fail=()=>{status.textContent='The new artwork could not load. Classic game only.';};
  frame.addEventListener('load',()=>{
    const doc=frame.contentDocument;
    if(!doc?.head)return fail();
    const script=doc.createElement('script');
    script.src=new URL('./look.js?v=3',location.href).href;
    script.onerror=fail;
    script.onload=async()=>{
      const candidate=frame.contentWindow.firstCallLook;
      if(!candidate||!await candidate.ready)return fail();
      adapter=candidate;adapter.setCrew(crew.value);
      modern.disabled=classic.disabled=false;
      select(true);
    };
    doc.head.append(script);
  });
  modern.onclick=()=>select(true);classic.onclick=()=>select(false);
  crew.onchange=()=>adapter?.setCrew(crew.value);
  frame.src='../index.html';
})();
