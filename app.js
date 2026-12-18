(function(){
  var C = window.CARD, $ = function(s){return document.querySelector(s)};
  var ICONS = {
    instagram:'<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r=".6"/>',
    threads:'<path d="M17.5 8.5C16.6 5.7 14.7 4 12 4c-4.3 0-7 3.3-7 8s2.7 8 7 8c3.2 0 5.4-1.6 5.4-4 0-2.3-2-3.5-5-3.5-2 0-3.2.9-3.2 2.2s1.2 2.2 2.8 2.2c2.5 0 3.9-1.9 3.9-5.1"/>',
    telegram:'<path d="M21 3 3 10.5l6.5 2.5L12 20l2.5-5.5L21 3z"/><path d="M9.5 13 21 3"/>',
    max:'<path d="M12 3c5 0 9 3.6 9 8.3s-4 8.3-9 8.3c-1 0-2-.1-2.8-.4L5 21l.8-3.6C4 16 3 13.8 3 11.3 3 6.6 7 3 12 3z"/><path d="M8.5 14V9l3.5 4 3.5-4v5"/>',
    vk:'<path d="M3.5 8 7 16l3.5-8"/><path d="M14.5 8v8M20.5 8l-4.7 4 4.7 4"/>'
  };
  var ARROW = '<svg class="link__go" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
  var esc = function(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
  var safeUrl = function(u){return /^https?:\/\//i.test(u||'')?u:''};
  var fmt = function(p){var d=(p||'').replace(/\D/g,'');return d.length===11?'+7 ('+d.slice(1,4)+') '+d.slice(4,7)+'-'+d.slice(7,9)+'-'+d.slice(9):p};

  // ---------- hero: фиксированная высота и плавный параллакс ----------
  var hero=$('.hero'), ph=$('.hero__photo');
  ph.src=C.photo||'assets/photo.jpg';
  var vw=window.innerWidth;
  function setH(){hero.style.setProperty('--hero-h',Math.max(window.innerHeight,560)+'px')}
  setH();
  // высоту пересчитываем только при смене ширины (поворот экрана), а не когда в мобильном браузере прячется адресная строка
  window.addEventListener('resize',function(){if(window.innerWidth!==vw){vw=window.innerWidth;setH()}});
  var ticking=false, reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function frame(){ticking=false;var y=window.pageYOffset;if(y<0)y=0;if(y<hero.offsetHeight*1.1)ph.style.transform='translate3d(0,'+(y*.2).toFixed(1)+'px,0)'}
  if(!reduce) window.addEventListener('scroll',function(){if(!ticking){ticking=true;requestAnimationFrame(frame)}},{passive:true});

  document.title=C.name+' — '+C.role.toLowerCase();
  $('.hero h1').textContent=C.name; $('.hero__role').textContent=C.role;
  $('footer p').textContent=C.name; $('footer small').textContent=C.role;

  // ---------- общие помощники ----------
  var toast=$('#toast'), tt;
  function say(t){toast.textContent=t;toast.classList.add('is-on');clearTimeout(tt);tt=setTimeout(function(){toast.classList.remove('is-on')},3200)}
  function copy(text){
    return new Promise(function(res){
      function fb(){var t=document.createElement('textarea');t.value=text;t.setAttribute('readonly','');t.style.cssText='position:fixed;opacity:0';document.body.appendChild(t);t.select();try{document.execCommand('copy')}catch(e){}t.remove();res()}
      if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(res,fb)}else fb();
    });
  }
  var has=!!C.phone, word=(C.tips&&C.tips.comment)||'Чаевые';

  // ---------- запись: окно поверх сайта ----------
  var book=$('#book'), url=safeUrl(C.booking);
  book.href=url||'#'; book.target='_blank'; book.rel='noopener';
  var sheet=$('#sheet'), frameEl=$('#sheetFrame'), bar=$('#sheetBar'), skel=$('#sheetSkel'), fb=$('#sheetFallback'), loaded=false, started=false, slowT, barT;
  fb.href=url||'#';
  function barTo(p,ms){bar.firstElementChild.style.transition='transform '+ms+'ms cubic-bezier(.16,1,.3,1)';bar.firstElementChild.style.transform='scaleX('+p+')'}
  function startLoad(){
    if(started) return; started=true;
    bar.classList.add('is-on'); barTo(.08,0); requestAnimationFrame(function(){requestAnimationFrame(function(){barTo(.88,9000)})});
    slowT=setTimeout(function(){fb.hidden=false;skel.querySelector('p').textContent='Загрузка идёт дольше обычного…'},12000);
    frameEl.addEventListener('load',function(){
      loaded=true; clearTimeout(slowT); barTo(1,260);
      setTimeout(function(){skel.classList.add('is-off');bar.classList.remove('is-on')},320);
    });
    frameEl.src=url;
  }
  function openSheet(){ if(!url||!sheet.showModal) return false; sheet.showModal(); document.documentElement.classList.add('lock'); startLoad(); try{history.pushState({sheet:1},'')}catch(e){} return true }
  function closeSheet(fromPop){ if(sheet.open) sheet.close(); document.documentElement.classList.remove('lock'); if(!fromPop&&history.state&&history.state.sheet) history.back() }
  book.addEventListener('click',function(e){ if(openSheet()) e.preventDefault() });
  $('#sheetClose').addEventListener('click',function(){closeSheet()});
  sheet.addEventListener('cancel',function(e){e.preventDefault();closeSheet()});
  window.addEventListener('popstate',function(){ if(sheet.open) closeSheet(true) });

  // ---------- контакт ----------
  if(has){ $('#phoneLabel').textContent=fmt(C.phone) } else $('#phoneLabel').textContent='номер скоро';
  $('#vcard').addEventListener('click',function(){
    if(!has){say('Номер пока не указан');return}
    var parts=C.name.split(' '), v=['BEGIN:VCARD','VERSION:3.0','N;CHARSET=UTF-8:'+parts.slice(1).join(' ')+';'+parts[0]+';;;','FN;CHARSET=UTF-8:'+C.name,'TITLE;CHARSET=UTF-8:'+C.role,'TEL;TYPE=CELL:'+C.phone];
    C.socials.forEach(function(s){ if(s.url) v.push('URL:'+s.url) });
    v.push('END:VCARD');
    var blob=new Blob([v.join('\r\n')],{type:'text/vcard;charset=utf-8'}), a=document.createElement('a');
    a.href=URL.createObjectURL(blob); a.download='Алексей-Чирков.vcf'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){URL.revokeObjectURL(a.href)},4000);
  });

  // ---------- соцсети ----------
  $('#links').innerHTML = C.socials.map(function(s){
    var star=s.meta?'<i class="star">*</i>':'';
    var ico='<span class="link__ico"><svg viewBox="0 0 24 24" aria-hidden="true">'+ICONS[s.id]+'</svg></span>', u=safeUrl(s.url);
    if(!u) return '<li><span class="link is-soon">'+ico+'<span><b>'+esc(s.label)+star+'</b><span>ссылка скоро</span></span></span></li>';
    return '<li><a class="link" href="'+esc(u)+'" target="_blank" rel="noopener">'+ico+'<span><b>'+esc(s.label)+star+'</b>'+(s.handle?'<span>'+esc(s.handle)+'</span>':'')+'</span>'+ARROW+'</a></li>';
  }).join('');
  if(C.socials.some(function(s){return s.meta})&&C.metaNote){var lg=$('#legal');lg.hidden=false;lg.textContent='* '+C.metaNote}

  // ---------- обо мне ----------
  var ab=$('#aboutText'); if(C.about){ab.textContent=C.about}else{ab.classList.add('is-empty');ab.textContent='Здесь будет короткий рассказ о мастере.'}

  // ---------- работы ----------
  var g=$('#gallery'), lb=$('#lightbox');
  if(C.works.length){
    g.innerHTML=C.works.map(function(src,i){return '<button class="work" type="button" data-i="'+i+'" aria-label="Открыть работу '+(i+1)+'"><img src="'+esc(src)+'" alt="Работа мастера '+(i+1)+'" loading="lazy"></button>'}).join('');
    g.addEventListener('click',function(e){var b=e.target.closest('.work');if(!b)return;var old=lb.querySelector('img');if(old)old.remove();var im=new Image();im.alt='Работа мастера';im.src=C.works[b.dataset.i];lb.appendChild(im);lb.showModal()});
    $('#lbClose').addEventListener('click',function(){lb.close()}); lb.addEventListener('click',function(e){if(e.target===lb)lb.close()});
  } else g.innerHTML=[1,2,3,4].map(function(){return '<div class="work is-ph"><span>Фото работ скоро</span></div>'}).join('');

  // ---------- FAQ ----------
  var fl=$('#faqList');
  if(C.faq&&C.faq.length){ fl.innerHTML=C.faq.map(function(f){return '<details class="q"><summary>'+esc(f.q)+'</summary><p>'+esc(f.a)+'</p></details>'}).join('');
    fl.addEventListener('toggle',function(e){ if(e.target.open) fl.querySelectorAll('details[open]').forEach(function(d){if(d!==e.target)d.open=false}) },true);
  } else $('#faq').hidden=true;

  // ---------- карта ----------

  // карта на телефоне: одним пальцем страница прокручивается, карта двигается двумя
  function lockMap(h){
    var lock=document.createElement('div'),hint=document.createElement('div'),t1,t2;
    lock.className='place__lock';hint.className='place__hint';
    hint.textContent='Двигайте карту двумя пальцами';
    h.appendChild(lock);h.appendChild(hint);
    function say(txt){hint.textContent=txt;hint.classList.add('on');clearTimeout(t1);t1=setTimeout(function(){hint.classList.remove('on')},1800)}
    function relock(){lock.style.pointerEvents='';h.classList.remove('is-live')}
    lock.addEventListener('touchstart',function(e){
      if(e.touches.length>=2){
        lock.style.pointerEvents='none';h.classList.add('is-live');
        say('Карта включена: коснитесь её и двигайте');
        clearTimeout(t2);t2=setTimeout(relock,8000);
      } else say('Двигайте карту двумя пальцами');
    },{passive:true});
    document.addEventListener('touchstart',function(e){if(!h.contains(e.target)&&h.classList.contains('is-live')){clearTimeout(t2);relock()}},{passive:true});
  }
  var P=C.place, pb=$('#placeBox');
  if(P&&P.address){
    var mapSrc=P.orgId?'https://yandex.ru/map-widget/v1/?mode=search&oid='+encodeURIComponent(P.orgId)+'&ol=biz&z=16'+(P.ll?'&ll='+encodeURIComponent(P.ll):''):'';
    pb.innerHTML=(mapSrc?'<div class="place__map"><iframe title="Карта: '+esc(P.name)+'" data-src="'+esc(mapSrc)+'" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe></div>':'')+
      '<p class="place__addr"><b>'+esc(P.name)+'</b><br>'+esc(P.address)+'</p>'+
      (safeUrl(P.url)?'<a class="btn btn--ink btn--wide" href="'+esc(P.url)+'" target="_blank" rel="noopener">Открыть в Яндекс Картах</a>':'');
    var holder=pb.querySelector('.place__map');
    if(holder){
      var src=holder.querySelector('iframe').dataset.src, title=holder.querySelector('iframe').title;
      holder.innerHTML='<button class="place__ph" type="button" aria-label="Показать карту"><small>Карта загрузится с сервиса Яндекс Карты</small></button>';
      var loaded=false;
      function loadMap(){if(loaded)return;loaded=true;['https://yandex.ru','https://maps.yastatic.net','https://core-renderer-tiles.maps.yandex.net'].forEach(function(h){var l=document.createElement('link');l.rel='preconnect';l.href=h;document.head.appendChild(l)});holder.innerHTML='<iframe title="'+esc(title)+'" src="'+esc(src)+'" referrerpolicy="no-referrer-when-downgrade"></iframe>';
        if(window.matchMedia&&matchMedia('(pointer:coarse)').matches) lockMap(holder)}
      holder.firstChild.addEventListener('click',loadMap);
      if('IntersectionObserver' in window){
        var mo=new IntersectionObserver(function(en){if(en[0].isIntersecting){mo.disconnect();loadMap()}},{rootMargin:'2200px 0px'});
        mo.observe(holder);
      } else loadMap();
    }
  } else $('#place').hidden=true;

  // ---------- чаевые ----------
  document.querySelector('.tipword').textContent=word;
  var T=C.tips||{}, pl=$('#paylist'), methods=[];
  if(safeUrl(T.sbpUrl)) methods.push({cls:'btn--red',label:'Оплатить через СБП',sub:'выберите свой банк',href:T.sbpUrl});
  if(safeUrl(T.sberUrl)) methods.push({cls:methods.length?'btn--ink':'btn--red',label:'Сбербанк',sub:'откроется перевод',href:T.sberUrl});
  pl.innerHTML=methods.map(function(m,i){return '<a class="btn '+m.cls+' btn--wide pay" data-i="'+i+'" href="'+esc(m.href)+'" target="_blank" rel="noopener">'+esc(m.label)+'<small>'+esc(m.sub)+'</small></a>'}).join('')+
    '<button class="btn btn--ink btn--wide pay" id="payOther" type="button">'+(methods.length?'Другой банк':'Перевести по номеру')+'<small>'+(has?esc(fmt(C.phone)):'номер скоро')+', номер скопируется</small></button>';
  pl.addEventListener('click',function(e){
    var a=e.target.closest('a.pay');
    if(a){ copy(word).then(function(){say('Слово «'+word+'» скопировано. Вставьте его в сообщение к переводу.')}) ; return } // переход по ссылке идёт своим ходом
    if(e.target.closest('#payOther')){
      if(!has){say('Номер пока не указан');return}
      copy(C.phone).then(function(){
        var n=$('#tipNote');n.hidden=false;
        n.innerHTML='Номер <b>'+esc(fmt(C.phone))+'</b> скопирован. Переведите по номеру телефона в приложении своего банка, а в сообщении напишите слово <button class="chip" id="copyWord" type="button">«'+esc(word)+'»</button>';
        say('Номер скопирован. Теперь слово «'+word+'» нужно вставить в сообщение к переводу.');
      });
    }
  });
  $('#tipNote').addEventListener('click',function(e){if(e.target.closest('#copyWord'))copy(word).then(function(){say('Слово «'+word+'» скопировано')})});

  // ---------- нитка узора рисуется при появлении ----------
  var st=document.querySelectorAll('.stitch');
  st.forEach(function(el,i){ if(i%2) el.classList.add('r') });
  if(!('IntersectionObserver' in window)) st.forEach(function(s){s.classList.add('static')});
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('is-in');io.unobserve(e.target)}})},{threshold:.6});
    st.forEach(function(s){io.observe(s)});
  }
})();
