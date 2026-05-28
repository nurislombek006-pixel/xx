
(function(){
  'use strict';

  const DAY = 86400000;
  const LIMIT = 3;
  const LIMIT_KEY = 'macro_daily_test_limit_v1';
  const $ = (s, r=document) => r.querySelector(s);

  let listsLoaded = false;
  let premiumCache = null;

  function cleanId(){
    try { return typeof cleanUserId === 'function' ? cleanUserId(tgUserId) : String(tgUserId || '').replace(/\D+/g,''); }
    catch(e){ return String(window.tgUserId || '').replace(/\D+/g,''); }
  }

  async function loadListsOnce(force=false){
    if(listsLoaded && !force) return;
    try{
      if(typeof loadLists === 'function') await loadLists();
      listsLoaded = true;
    }catch(e){}
  }

  function removeOldKeys(){
    try{
      localStorage.removeItem('economy_pro_signed_key_v2');
      localStorage.removeItem('economy_pro_signed_key_v1');
      localStorage.removeItem('access_code_macro_v1');
    }catch(e){}
  }

  function isPremiumFromFile(){
    const id = cleanId();
    if(!id) return false;
    try{
      if(typeof banReason === 'function' && banReason(id)) return false;
      return !!(typeof hasPremium === 'function' && hasPremium(id));
    }catch(e){ return false; }
  }

  async function getPremium(force=false){
    if(premiumCache !== null && !force) return premiumCache;
    await loadListsOnce(force);
    premiumCache = isPremiumFromFile();
    return premiumCache;
  }

  function getRecords(){
    let arr = [];
    try{ arr = JSON.parse(localStorage.getItem(LIMIT_KEY) || '[]'); }catch(e){}
    const now = Date.now();
    arr = (Array.isArray(arr) ? arr : [])
      .map(Number)
      .filter(x => Number.isFinite(x) && now - x < DAY)
      .sort((a,b)=>a-b);
    try{ localStorage.setItem(LIMIT_KEY, JSON.stringify(arr)); }catch(e){}
    return arr;
  }

  function saveRecords(arr){
    try{ localStorage.setItem(LIMIT_KEY, JSON.stringify(arr)); }catch(e){}
  }

  function pad(n){ return String(n).padStart(2,'0'); }
  function fmt(ts){
    const d = new Date(ts);
    return `${pad(d.getDate())}.${pad(d.getMonth()+1)}.${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }

  function ensureLimitNote(){
    let note = $('#usage-limit-note');
    if(note) return note;
    note = document.createElement('div');
    note.id = 'usage-limit-note';
    const anchor = $('#resume-card') || $('#start-screen .center') || $('#start-screen');
    if(anchor) anchor.insertAdjacentElement('afterend', note);
    return note;
  }

  function setBadge(isPremium){
    const badge = $('#premium-badge');
    if(!badge) return;
    badge.classList.remove('hidden');
    badge.classList.toggle('ordinary', !isPremium);
    badge.textContent = isPremium ? 'Премиум пользователь' : 'Обычный пользователь';
  }

  function renderLimit(isPremium){
    const note = ensureLimitNote();

    if(isPremium){
      note.className = 'stable-limit limit-premium';
      note.innerHTML = '';
      note.style.display = 'none';
      document.body.classList.remove('usage-locked');
      return;
    }

    const rec = getRecords();
    const left = Math.max(0, LIMIT - rec.length);
    note.style.display = '';

    if(left <= 0){
      note.className = 'stable-limit limit-lock';
      note.innerHTML = `⏳ <b>0/${LIMIT}</b><br>Лимит тестов использован. Доступ откроется: <b>${fmt((rec[0] || Date.now()) + DAY)}</b>`;
      document.body.classList.add('usage-locked');
    }else{
      note.className = 'stable-limit limit-compact';
      note.innerHTML = `👤 Лимит тестов: <b>${left}/${LIMIT}</b>`;
      document.body.classList.remove('usage-locked');
    }

    const err = $('#config-error');
    if(err && /лимит/i.test(err.textContent || '')){
      err.classList.add('hidden');
      err.textContent = '';
    }
  }

  async function renderUserState(force=false){
    removeOldKeys();
    const premium = await getPremium(force);
    setBadge(premium);
    renderLimit(premium);
    return premium;
  }

  function registerCompletedAttempt(){
    if(premiumCache) return;
    const rec = getRecords();
    rec.push(Date.now());
    saveRecords(rec);
    renderLimit(false);
  }

  function rewritePaywall(){
    const input = $('#access-code');
    if(input) input.style.display = 'none';

    const oldBtn = document.querySelector('button[onclick="activateAccessCode()"]');
    if(oldBtn){
      const a = document.createElement('a');
      a.className = 'btn btn-primary btn-full subscription-btn';
      a.href = 'https://t.me/nurislombekm';
      a.target = '_blank';
      a.textContent = 'Написать администратору';
      oldBtn.replaceWith(a);
    }

    if(!$('#subscription-activate-box')){
      const payError = $('#pay-error');
      const box = document.createElement('div');
      box.id = 'subscription-activate-box';
      box.className = 'pay-input subscription-activate-box';
      box.textContent = 'Активируйте подписку';
      if(payError) payError.insertAdjacentElement('beforebegin', box);
    }
  }

  function removeSettingsFlicker(){
    const details = $('#settings-collapse');
    if(details){
      const grid = details.querySelector('.settings-grid');
      if(grid) details.parentNode.insertBefore(grid, details);
      details.remove();
    }
    $('#simple-start-hint')?.remove();
  }

  function removeQuestionMap(){
    $('#q-map')?.remove();
  }

  function markSection(id){
    document.body.classList.toggle('inner-section-open', id !== 'start-screen');
  }

  function displaySeconds(sec){
    sec = Math.max(0, parseInt(sec,10) || 0);
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s < 10 ? '0'+s : s}`;
  }

  function getChosenSecondsFixed(){
    try{ if(window.noTime || noTime) return 0; }catch(e){}
    const raw = ($('#time-custom')?.value || '').trim();
    const custom = parseInt(raw, 10);
    if(Number.isFinite(custom) && custom > 0) return Math.min(custom, 86400);
    const sel = parseInt($('#time-select')?.value || '30', 10);
    return Number.isFinite(sel) && sel > 0 ? sel : 30;
  }

  function ensureFixedRealBar(){
    let bar = $('#real-fixed-top');
    if(bar) return bar;
    bar = document.createElement('div');
    bar.id = 'real-fixed-top';
    bar.className = 'hidden';
    bar.innerHTML = `
      <div class="real-fixed-row">
        <div>
          <div class="real-fixed-title">Реальный тест</div>
          <div id="real-fixed-time" class="real-fixed-time">30:00</div>
        </div>
        <button type="button" id="real-fixed-finish" class="btn btn-green real-fixed-finish">Завершить</button>
      </div>
      <div class="real-fixed-line"><div id="real-fixed-fill" class="real-fixed-fill"></div></div>
    `;
    document.body.appendChild(bar);
    $('#real-fixed-finish', bar).onclick = function(){
      const finish = $('#real-finish-btn');
      const back = $('#real-back-btn');
      if(finish && !finish.classList.contains('hidden')) finish.click();
      else if(back && !back.classList.contains('hidden')) back.click();
    };
    return bar;
  }

  function syncFixedRealBar(){
    const bar = ensureFixedRealBar();
    const active = !!($('#real-exam-screen') && !$('#real-exam-screen').classList.contains('hidden'));
    bar.classList.toggle('hidden', !active);
    document.body.classList.toggle('real-exam-fixed-on', active);
    if(!active) return;

    const fixedTime = $('#real-fixed-time');
    if(fixedTime) fixedTime.textContent = $('#real-timer')?.textContent || '30:00';

    const fixedFill = $('#real-fixed-fill');
    if(fixedFill) fixedFill.style.width = $('#real-line-fill')?.style?.width || '100%';

    const finish = $('#real-finish-btn');
    const back = $('#real-back-btn');
    const fixedBtn = $('#real-fixed-finish');
    if(fixedBtn){
      const done = finish && finish.classList.contains('hidden') && back && !back.classList.contains('hidden');
      fixedBtn.textContent = done ? 'В меню' : 'Завершить';
      fixedBtn.classList.toggle('btn-primary', done);
      fixedBtn.classList.toggle('btn-green', !done);
    }
  }

  function addOffer(){
    if(!$('#offer-modal')){
      const modal = document.createElement('div');
      modal.id = 'offer-modal';
      modal.className = 'offer-modal hidden';
      modal.innerHTML = `
        <div class="offer-box" role="dialog" aria-modal="true">
          <div class="offer-head">
            <div class="offer-title">📄 Оферта и правила</div>
            <button type="button" class="offer-close" onclick="window.closeOfferModal()">×</button>
          </div>
          <div class="offer-body">
            <div class="offer-card"><b>1. Назначение сайта</b>Сайт создан для подготовки к тестам по макроэкономике.</div>
            <div class="offer-card"><b>2. Запрещено</b><ul><li>читерить и обходить лимиты;</li><li>передавать доступ другим людям;</li><li>использовать автокликеры, ботов и скрипты;</li><li>входить со второго устройства для обхода защиты.</li></ul></div>
            <div class="offer-card"><b>3. Лимиты</b>Обычному пользователю доступно 3 завершённых теста за 24 часа. Премиум без лимита.</div>
            <div class="offer-card"><b>4. Блокировка</b>За обход защиты доступ может быть ограничен администратором.</div>
            <div class="offer-card"><b>5. Согласие</b>Используя сайт, пользователь соглашается с правилами.</div>
          </div>
        </div>`;
      modal.addEventListener('click', e => { if(e.target === modal) window.closeOfferModal(); });
      document.body.appendChild(modal);
    }

    const list = $('.drawer-list');
    if(list && !$('#offer-drawer-btn')){
      const btn = document.createElement('button');
      btn.id = 'offer-drawer-btn';
      btn.type = 'button';
      btn.className = 'drawer-item';
      btn.innerHTML = '📄 Оферта и правила';
      btn.onclick = window.openOfferModal;
      list.appendChild(btn);
    }
  }

  window.openOfferModal = function(){
    addOffer();
    $('#offer-modal')?.classList.remove('hidden');
    try{ closeDrawer(); }catch(e){}
  };

  window.closeOfferModal = function(){
    $('#offer-modal')?.classList.add('hidden');
  };

  window.hasAnyFullAccessNow = function(){ return premiumCache === true || isPremiumFromFile(); };
  window.getLocalCode = function(){ return ''; };
  window.saveLocalCode = function(){};
  window.clearLocalCode = removeOldKeys;
  window.verifySignedKey = async function(){ throw new Error('Активация ключом отключена.'); };
  window.activateAccessCode = async function(){ rewritePaywall(); };

  window.updatePremiumBadge = function(){ renderUserState(false); };
  window.refreshPremiumBadge = async function(){ await renderUserState(true); };

  window.getChosenSeconds = getChosenSecondsFixed;
  window.onTimeSelectChange = function(){
    const sec = getChosenSecondsFixed();
    if(sec > 0) perQuestionTime = sec;
  };

  window.startTimer = function(){
    clearInterval(timerInterval);
    const tick = () => {
      const el = $('#timer-display');
      if(el) el.innerText = displaySeconds(timeLeft);
      try{ saveActiveSession(); }catch(e){}
      if(timeLeft <= 0){
        if(typeof finishTest === 'function') finishTest();
        return;
      }
      timeLeft--;
    };
    tick();
    timerInterval = setInterval(tick, 1000);
  };

  window.checkAccess = async function(showMsg=true){
    await loadListsOnce(false);
    removeOldKeys();

    const id = cleanId();
    if(!id){
      await renderUserState(false);
      if(showMsg) showPaywall('Откройте сайт через Telegram Mini App, чтобы получить Telegram ID.');
      rewritePaywall();
      return false;
    }

    const reason = typeof banReason === 'function' ? banReason(id) : '';
    if(reason){
      premiumCache = false;
      await renderUserState(false);
      showPaywall(reason);
      rewritePaywall();
      return false;
    }

    const devReason = typeof deviceLockReason === 'function' ? deviceLockReason(id) : '';
    if(devReason){
      premiumCache = false;
      await renderUserState(false);
      if(typeof reportDeviceCheck === 'function') reportDeviceCheck('blocked_new_device', devReason);
      showPaywall(devReason);
      rewritePaywall();
      return false;
    }

    premiumCache = isPremiumFromFile();
    await renderUserState(false);

    hidePaywall();

    if(premiumCache) return true;

    if(document.body.classList.contains('usage-locked')){
      if(showMsg){
        const err = $('#config-error');
        if(err){
          err.textContent = 'Лимит на решение тестов исчерпан. Для безлимита активируйте подписку.';
          err.classList.remove('hidden');
        }
      }
      return false;
    }

    return true;
  };

  function patchOnce(){
    if(window.__lightFinalPatched) return;
    window.__lightFinalPatched = true;

    const oldShowScreen = window.showScreen;
    if(typeof oldShowScreen === 'function'){
      window.showScreen = function(id){
        const res = oldShowScreen.apply(this, arguments);
        markSection(id);
        removeSettingsFlicker();
        removeQuestionMap();
        syncFixedRealBar();
        return res;
      };
    }

    const oldRenderQuestion = window.renderQuestion;
    if(typeof oldRenderQuestion === 'function'){
      window.renderQuestion = function(){
        const res = oldRenderQuestion.apply(this, arguments);
        removeQuestionMap();
        return res;
      };
    }

    const oldStartTest = window.startTest;
    if(typeof oldStartTest === 'function'){
      window.startTest = function(){
        perQuestionTime = getChosenSecondsFixed();
        return oldStartTest.apply(this, arguments);
      };
    }

    const oldFinishTest = window.finishTest;
    if(typeof oldFinishTest === 'function'){
      window.finishTest = function(){
        const before = typeof getHistory === 'function' ? getHistory().length : 0;
        const res = oldFinishTest.apply(this, arguments);
        const after = typeof getHistory === 'function' ? getHistory().length : 0;
        if(after > before) registerCompletedAttempt();
        renderUserState(false);
        return res;
      };
    }

    const oldRenderRealExam = window.renderRealExam;
    if(typeof oldRenderRealExam === 'function'){
      window.renderRealExam = function(){
        const res = oldRenderRealExam.apply(this, arguments);
        syncFixedRealBar();
        return res;
      };
    }

    const oldFinishRealExam = window.finishRealExam;
    if(typeof oldFinishRealExam === 'function'){
      window.finishRealExam = function(){
        const before = typeof getHistory === 'function' ? getHistory().length : 0;
        const res = oldFinishRealExam.apply(this, arguments);
        const after = typeof getHistory === 'function' ? getHistory().length : 0;
        if(after > before) registerCompletedAttempt();
        renderUserState(false);
        syncFixedRealBar();
        return res;
      };
    }

    const oldStartRealExamTimer = window.startRealExamTimer;
    if(typeof oldStartRealExamTimer === 'function'){
      window.startRealExamTimer = function(){
        const res = oldStartRealExamTimer.apply(this, arguments);
        syncFixedRealBar();
        return res;
      };
    }
  }

  function boot(){
    patchOnce();
    rewritePaywall();
    removeSettingsFlicker();
    removeQuestionMap();
    addOffer();
    ensureFixedRealBar();
    renderUserState(true);
    markSection('start-screen');

    // Only a few startup syncs for Telegram WebView/cache, not permanent loops.
    setTimeout(()=>{ removeSettingsFlicker(); renderUserState(false); syncFixedRealBar(); }, 300);
    setTimeout(()=>{ removeSettingsFlicker(); renderUserState(false); syncFixedRealBar(); }, 900);
  }

  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

})();
