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
  var esc = function(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
  var fmt = function(p){var d=p.replace(/\D/g,'');return d.length===11?'+7 ('+d.slice(1,4)+') '+d.slice(4,7)+'-'+d.slice(7,9)+'-'+d.slice(9):p};

  // hero / name
  var ph=document.querySelector('.hero__photo'); ph.src=C.photo||'assets/photo.jpg';
  document.title=C.name+' — '+C.role.toLowerCase();
  document.querySelector('.hero h1').textContent=C.name; document.querySelector('.hero__role').textContent=C.role;
  document.querySelector('footer p').textContent=C.name; document.querySelector('footer small').textContent=C.role;
  // booking
  $('#book').href = C.booking; $('#book').target='_blank'; $('#book').rel='noopener';

  // phone / vcard / tips
  var has = !!C.phone;
  if(has){ $('#phoneLabel').textContent = fmt(C.phone); $('#tipPhone').textContent = fmt(C.phone); }
  else { $('#phoneLabel').textContent='номер скоро'; $('#tipPhone').textContent='Номер телефона скоро появится'; $('#tipPhone').classList.add('is-empty'); }
  $('#copyWord').textContent = '«'+C.tips.comment+'»';
  if(C.tips.banks && C.tips.banks.length){ var b=$('#banks'); b.hidden=false; b.textContent='Получатель: '+C.tips.recipient+'. Принимаем в банках: '+C.tips.banks.join(', ')+'.'; }

  var toast=$('#toast'), tt;
  function say(t){toast.textContent=t;toast.classList.add('is-on');clearTimeout(tt);tt=setTimeout(function(){toast.classList.remove('is-on')},2200)}
  function copy(text,msg){
    function fallback(){var t=document.createElement('textarea');t.value=text;document.body.appendChild(t);t.select();try{document.execCommand('copy')}catch(e){}t.remove();say(msg)}
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(function(){say(msg)},fallback)}else fallback();
  }
  $('#copyPhone').addEventListener('click',function(){ has?copy(C.phone,'Номер скопирован'):say('Номер пока не указан') });
  $('#copyWord').addEventListener('click',function(){ copy(C.tips.comment,'Слово скопировано') });

  $('#vcard').addEventListener('click',function(){
    if(!has){say('Номер пока не указан');return}
    var parts=C.name.split(' '), v=['BEGIN:VCARD','VERSION:3.0','N;CHARSET=UTF-8:'+parts.slice(1).join(' ')+';'+parts[0]+';;;','FN;CHARSET=UTF-8:'+C.name,'TITLE;CHARSET=UTF-8:'+C.role,'TEL;TYPE=CELL:'+C.phone];
    C.socials.forEach(function(s){ if(s.url) v.push('URL:'+s.url) });
    v.push('END:VCARD');
    var blob=new Blob([v.join('\r\n')],{type:'text/vcard;charset=utf-8'}), a=document.createElement('a');
    a.href=URL.createObjectURL(blob); a.download='Алексей-Чирков.vcf'; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function(){URL.revokeObjectURL(a.href)},4000);
  });

  // socials
  $('#links').innerHTML = C.socials.map(function(s){
    var star=s.meta?'<i class="star">*</i>':'';
    var ico='<span class="link__ico"><svg viewBox="0 0 24 24" aria-hidden="true">'+ICONS[s.id]+'</svg></span>';
    if(!s.url) return '<li><span class="link is-soon">'+ico+'<span><b>'+esc(s.label)+star+'</b><span>ссылка скоро</span></span></span></li>';
    return '<li><a class="link" href="'+esc(s.url)+'" target="_blank" rel="noopener">'+ico+'<span><b>'+esc(s.label)+star+'</b>'+(s.handle?'<span>'+esc(s.handle)+'</span>':'')+'</span>'+ARROW+'</a></li>';
  }).join('');

  if(C.tips.sberUrl){var sb=$('#sber');sb.hidden=false;sb.href=C.tips.sberUrl}
  if(C.socials.some(function(s){return s.meta})){var lg=$('#legal');lg.hidden=false;lg.textContent='* '+C.metaNote}

  // about
  var ab=$('#aboutText'); if(C.about){ab.textContent=C.about}else{ab.classList.add('is-empty');ab.textContent='Здесь будет короткий рассказ о мастере.'}

  // gallery
  var g=$('#gallery'), lb=$('#lightbox');
  if(C.works.length){
    g.innerHTML=C.works.map(function(src,i){return '<button class="work" type="button" data-i="'+i+'" aria-label="Открыть работу '+(i+1)+'"><img src="'+esc(src)+'" alt="Работа мастера '+(i+1)+'" loading="lazy"></button>'}).join('');
    g.addEventListener('click',function(e){var b=e.target.closest('.work');if(!b)return;var old=lb.querySelector('img');if(old)old.remove();var im=new Image();im.alt='Работа мастера';im.src=C.works[b.dataset.i];lb.appendChild(im);lb.showModal()});
    $('#lbClose').addEventListener('click',function(){lb.close()}); lb.addEventListener('click',function(e){if(e.target===lb)lb.close()});
  } else g.innerHTML=[1,2,3,4].map(function(){return '<div class="work is-ph"><span>Фото работ скоро</span></div>'}).join('');

  // stitch bands draw in when reached
  var st=document.querySelectorAll('.stitch');
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('is-in');io.unobserve(e.target)}})},{threshold:.6});
    st.forEach(function(s){io.observe(s)});
  }
})();
