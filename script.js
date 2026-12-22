(function(){
  'use strict';
  const prod = /^(www\.)?vitorrangel\.com\.br$/i.test(location.hostname);
  const commercial = ['home','exterior'].includes(document.body.dataset.page);
  const choiceKey='vr_measurement_consent_v1';
  const attributionKey='vr_attribution';
  const conversionKey='vr_whatsapp_click_recorded';
  const read = (storage,key) => {try {return window[storage].getItem(key);} catch(e){return null;}};
  const write = (storage,key,value) => {try {window[storage].setItem(key,value);return true;}catch(e){return false;}};
  const clear = (storage,key) => {try {window[storage].removeItem(key);}catch(e){}};
  let choice=read('localStorage',choiceKey);
  if(!['granted','denied'].includes(choice))choice=null;
  let tagLoaded=false, clickRecorded=read('sessionStorage',conversionKey)==='1';

  // Navegação móvel: disponível por teclado e fechada após escolher um link.
  const toggle=document.querySelector('.menu-toggle'),nav=document.querySelector('#main-nav');
  if(toggle && nav){
    const setOpen=(open)=>{toggle.setAttribute('aria-expanded',String(open));nav.classList.toggle('is-open',open);};
    toggle.addEventListener('click',()=>setOpen(toggle.getAttribute('aria-expanded')!=='true'));
    nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>setOpen(false)));
    document.addEventListener('keydown',e=>{if(e.key==='Escape' && toggle.getAttribute('aria-expanded')==='true'){setOpen(false);toggle.focus();}});
    document.addEventListener('click',e=>{if(toggle.getAttribute('aria-expanded')==='true' && !toggle.contains(e.target) && !nav.contains(e.target))setOpen(false);});
  }

  const panel=document.querySelector('#consent-panel');
  function updateOffset(){
    const height=panel && !panel.hidden ? panel.getBoundingClientRect().height + 10 : 0;
    document.documentElement.style.setProperty('--consent-offset',height?height+'px':'0px');
  }
  function showPanel(open){if(panel){panel.hidden=!open;updateOffset();}}
  if(panel && typeof ResizeObserver!=='undefined'){new ResizeObserver(updateOffset).observe(panel);}
  if(typeof window.addEventListener==='function')window.addEventListener('resize',updateOffset);
  document.querySelectorAll('[data-privacy-settings]').forEach(btn=>btn.addEventListener('click',()=>{
    showPanel(true);
    const first=panel?.querySelector('button');if(first)first.focus();
  }));

  function prepareAttribution(){
    // Só retém parâmetros de atribuição após escolha afirmativa.
    if(!prod || choice!=='granted')return;
    const keys=['utm_source','utm_medium','utm_campaign','utm_term','utm_content','gclid'];
    const params=new URLSearchParams(location.search);
    const found={};
    keys.forEach(k=>{if(params.get(k))found[k]=params.get(k);});
    if(Object.keys(found).length)write('sessionStorage',attributionKey,JSON.stringify(found));
    let saved={};try{saved=JSON.parse(read('sessionStorage',attributionKey)||'{}');}catch(e){}
    document.querySelectorAll('a[data-internal]').forEach(link=>{
      const url=new URL(link.href,location.origin);
      if(url.origin!==location.origin)return;
      keys.forEach(k=>{if(saved[k])url.searchParams.set(k,saved[k]);});
      link.href=url.pathname+url.search+url.hash;
    });
  }

  function loadMeasurement(){
    if(!prod || !commercial || choice!=='granted' || tagLoaded)return;
    tagLoaded=true;
    window.dataLayer=window.dataLayer||[];
    window.gtag=window.gtag||function(){window.dataLayer.push(arguments);};
    window.gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied'});
    // Mede somente interações consentidas, sem personalização de anúncios ou dados fornecidos pelo usuário.
    window.gtag('consent','update',{ad_storage:'granted',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied'});
    window.gtag('set','allow_ad_personalization_signals',false);
    window.gtag('js',new Date());
    window.gtag('config','AW-17908081101',{allow_ad_personalization_signals:false});
    const tag=document.createElement('script');tag.async=true;
    tag.src='https://www.googletagmanager.com/gtag/js?id=AW-17908081101';
    document.head.appendChild(tag);
  }
  function applyChoice(value){
    choice=value;write('localStorage',choiceKey,value);showPanel(false);
    if(value==='granted'){prepareAttribution();loadMeasurement();}
    else{
      clear('sessionStorage',attributionKey);
      if(tagLoaded){
        window.gtag('consent','update',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied'});
        // Recarrega sem a tag para interromper o código de mensuração após a revogação.
        location.reload();
      }
    }
  }
  document.querySelectorAll('[data-consent]').forEach(btn=>btn.addEventListener('click',()=>applyChoice(btn.dataset.consent)));
  if(choice==='granted'){prepareAttribution();loadMeasurement();}
  else if(!choice)showPanel(true);

  document.querySelectorAll('a[href^="https://wa.me/5511964787505"]').forEach(link=>{
    link.target='_blank';link.rel='noopener';
    link.addEventListener('click',()=>{
      // Conversão legada: primeiro clique de contato na sessão, não agendamento nem sessão realizada.
      if(!prod || !commercial || choice!=='granted' || !tagLoaded || clickRecorded)return;
      clickRecorded=true;write('sessionStorage',conversionKey,'1');
      window.gtag('event','conversion',{send_to:'AW-17908081101/ucerCLzF9d0cEM3DnttC'});
      if(document.body.dataset.page==='exterior')window.gtag('event','whatsapp_click_exterior');
    });
  });
})();
