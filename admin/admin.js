(function(){
  var API='api.php', $=function(s){return document.querySelector(s)}, csrf='', cfg=null, busy=0;
  var esc=function(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
  function status(t,k){var s=$('#status');s.hidden=!t;s.textContent=t||'';s.className='msg '+(k||'wait')}
  function call(action,opt){
    opt=opt||{}; var h={'X-CSRF':csrf}; if(opt.json){h['Content-Type']='application/json'}
    return fetch(API+'?a='+action,{method:opt.method||'POST',headers:h,credentials:'same-origin',body:opt.json?JSON.stringify(opt.json):opt.form}).then(function(r){
      return r.json().catch(function(){return {error:'Сервер ответил не так, как ожидалось ('+r.status+')'}}).then(function(j){if(!r.ok||j.error){var e=new Error(j.error||('Ошибка '+r.status));e.status=r.status;throw e}return j})
    });
  }
  function show(which){$('#auth').hidden=which!=='auth';$('#editor').hidden=which!=='editor';$('#bar').hidden=which!=='editor'}
  function authErr(t){var e=$('#authErr');e.hidden=!t;e.textContent=t||''}

  function boot(){
    fetch(API+'?a=me',{credentials:'same-origin'}).then(function(r){return r.json()}).then(function(m){
      csrf=m.csrf;
      if(m.state==='ok'){ show('editor'); load() }
      else if(m.state==='setup'){ show('auth'); mode='setup'; $('#authTitle').textContent='Первый вход'; $('#authHint').textContent='Введите код установки и придумайте пароль (от 10 символов).'; $('#codeRow').hidden=false; $('#pwLabel').textContent='Новый пароль'; $('#pw').autocomplete='new-password'; $('#enter').textContent='Создать пароль' }
      else if(m.state==='login'){ show('auth'); mode='login'; $('#authTitle').textContent='Вход'; $('#authHint').textContent='Введите пароль мастера.'; $('#codeRow').hidden=true; $('#enter').textContent='Войти' }
      else { show('auth'); $('#authTitle').textContent='Админка не настроена'; $('#authHint').textContent='Не найден файл data/auth.json. Загрузите папку data из архива.'; $('.card').hidden=true }
    }).catch(function(){show('auth');$('#authTitle').textContent='Нет связи с сервером';$('#authHint').textContent='Админка работает только на хостинге с PHP.';$('.card').hidden=true});
  }
  var mode='login';
  $('#enter').addEventListener('click',function(){
    authErr('');
    var body=mode==='setup'?{code:$('#code').value,password:$('#pw').value}:{password:$('#pw').value};
    call(mode,{json:body}).then(function(r){csrf=r.csrf;$('#pw').value='';$('#code').value='';show('editor');load()}).catch(function(e){authErr(e.message)});
  });
  $('#pw').addEventListener('keydown',function(e){if(e.key==='Enter')$('#enter').click()});
  $('#logout').addEventListener('click',function(){call('logout').then(function(){location.reload()},function(){location.reload()})});

  function load(){
    call('cfg',{method:'GET'}).then(function(c){cfg=c;fill();$('#loadMsg').hidden=true;$('#form').hidden=false}).catch(function(e){if(e.status===401)boot();else $('#loadMsg').textContent='Не удалось загрузить данные: '+e.message});
  }
  function fill(){
    $('#name').value=cfg.name||'';$('#role').value=cfg.role||'';$('#phone').value=cfg.phone||'';$('#booking').value=cfg.booking||'';
    $('#about').value=cfg.about||'';$('#metaNote').value=cfg.metaNote||'';
    var t=cfg.tips||{};$('#sberUrl').value=t.sberUrl||'';$('#sbpUrl').value=t.sbpUrl||'';$('#tipWord').value=t.comment||'';
    var p=cfg.place||{};$('#plName').value=p.name||'';$('#plAddr').value=p.address||'';$('#plUrl').value=p.url||'';$('#plOrg').value=p.orgId||'';$('#plLl').value=p.ll||'';
    $('#photoPrev').src='../'+(cfg.photo||'assets/photo.jpg')+'?'+Date.now();
    $('#socials').innerHTML=cfg.socials.map(function(s,i){return '<div class="soc"><b>'+esc(s.label)+'</b>'+
      '<label>Ссылка</label><input type="url" data-i="'+i+'" data-k="url" value="'+esc(s.url)+'">'+
      '<label>Подпись под названием</label><input type="text" data-i="'+i+'" data-k="handle" value="'+esc(s.handle)+'">'+
      '<label class="check"><input type="checkbox" data-i="'+i+'" data-k="meta"'+(s.meta?' checked':'')+'> Звёздочка и сноска (запрещённая в РФ сеть)</label></div>'}).join('');
    renderWorks();renderFaq();
  }
  $('#socials').addEventListener('input',function(e){var d=e.target.dataset;if(d.i==null)return;cfg.socials[+d.i][d.k]=e.target.type==='checkbox'?e.target.checked:e.target.value});

  function renderWorks(){
    $('#works').innerHTML=(cfg.works||[]).map(function(p,i){return '<div class="work"><img src="../'+esc(p)+'" alt="Работа '+(i+1)+'"><div class="row">'+
      '<button class="btn ghost small" type="button" data-w="left" data-i="'+i+'"'+(i===0?' disabled':'')+'>←</button>'+
      '<button class="btn ghost small" type="button" data-w="right" data-i="'+i+'"'+(i===cfg.works.length-1?' disabled':'')+'>→</button>'+
      '<button class="btn ghost small" type="button" data-w="del" data-i="'+i+'">Удалить</button></div></div>'}).join('')||'<p class="hint">Пока нет фото.</p>';
  }
  $('#works').addEventListener('click',function(e){var b=e.target.closest('button[data-w]');if(!b)return;var i=+b.dataset.i,w=cfg.works;
    if(b.dataset.w==='del')w.splice(i,1);else{var j=b.dataset.w==='left'?i-1:i+1,t=w[i];w[i]=w[j];w[j]=t}renderWorks()});

  // FAQ
  function renderFaq(){
    $('#faq').innerHTML=(cfg.faq||[]).map(function(f,i){return '<div class="soc"><label>Вопрос</label><input type="text" data-f="'+i+'" data-k="q" value="'+esc(f.q)+'">'+
      '<label>Ответ</label><textarea style="min-height:90px" data-f="'+i+'" data-k="a">'+esc(f.a)+'</textarea>'+
      '<div class="row" style="margin-top:8px"><button class="btn ghost small" type="button" data-fa="up" data-i="'+i+'"'+(i===0?' disabled':'')+'>↑</button>'+
      '<button class="btn ghost small" type="button" data-fa="down" data-i="'+i+'"'+(i===cfg.faq.length-1?' disabled':'')+'>↓</button>'+
      '<button class="btn ghost small" type="button" data-fa="del" data-i="'+i+'">Удалить</button></div></div>'}).join('')||'<p class="hint">Вопросов пока нет.</p>';
  }
  $('#faq').addEventListener('input',function(e){var d=e.target.dataset;if(d.f==null)return;cfg.faq[+d.f][d.k]=e.target.value});
  $('#faq').addEventListener('click',function(e){var b=e.target.closest('button[data-fa]');if(!b)return;var i=+b.dataset.i,f=cfg.faq;
    if(b.dataset.fa==='del')f.splice(i,1);else{var j=b.dataset.fa==='up'?i-1:i+1,t=f[i];f[i]=f[j];f[j]=t}renderFaq()});
  $('#faqAdd').addEventListener('click',function(){cfg.faq.push({q:'',a:''});renderFaq()});

  // картинки: сжимаем на телефоне (быстрее грузить), сервер ещё раз проверяет и перекодирует
  function shrink(file,mw,mh){return createImageBitmap(file,{imageOrientation:'from-image'}).then(function(bm){
    var k=Math.min(1,mw/bm.width,mh/bm.height),c=document.createElement('canvas');c.width=Math.round(bm.width*k);c.height=Math.round(bm.height*k);
    c.getContext('2d').drawImage(bm,0,0,c.width,c.height);return new Promise(function(res){c.toBlob(res,'image/jpeg',.85)})})}
  function upload(file,kind){return shrink(file,kind==='photo'?1100:1400,kind==='photo'?1650:1800).then(function(blob){var f=new FormData();f.append('file',blob,'p.jpg');f.append('kind',kind);return call('upload',{form:f})})}
  $('#worksFile').addEventListener('change',function(e){
    var files=[].slice.call(e.target.files);status('Загружаю фото…','wait');
    files.reduce(function(p,f){return p.then(function(){return upload(f,'work').then(function(r){cfg.works.push(r.path)})})},Promise.resolve())
      .then(function(){status('Фото загружены. Нажмите «Сохранить».','ok');renderWorks();e.target.value=''},function(err){status(err.message,'err')});
  });
  $('#photoFile').addEventListener('change',function(e){var f=e.target.files[0];if(!f)return;status('Загружаю фото…','wait');
    upload(f,'photo').then(function(r){cfg.photo=r.path;$('#photoPrev').src='../'+r.path;status('Фото загружено. Нажмите «Сохранить».','ok')},function(err){status(err.message,'err')})});

  function collect(){
    cfg.name=$('#name').value;cfg.role=$('#role').value;cfg.phone=$('#phone').value;cfg.booking=$('#booking').value;cfg.about=$('#about').value;cfg.metaNote=$('#metaNote').value;
    cfg.tips=cfg.tips||{};cfg.tips.sberUrl=$('#sberUrl').value;cfg.tips.sbpUrl=$('#sbpUrl').value;cfg.tips.comment=$('#tipWord').value;
    cfg.place={name:$('#plName').value,address:$('#plAddr').value,url:$('#plUrl').value,orgId:$('#plOrg').value,ll:$('#plLl').value};
  }
  $('#save').addEventListener('click',function(){
    collect();var b=$('#save');b.disabled=true;status('Сохраняю…','wait');
    call('save',{json:cfg}).then(function(r){cfg=r.cfg;fill();status('Готово! Изменения уже на сайте.','ok')}).catch(function(e){if(e.status===401){status('Сессия закончилась. Войдите заново.','err');boot()}else status('Не удалось сохранить: '+e.message,'err')}).then(function(){b.disabled=false});
  });
  $('#pwChange').addEventListener('click',function(){
    call('password',{json:{old:$('#pwOld').value,new:$('#pwNew').value}}).then(function(){$('#pwOld').value=$('#pwNew').value='';status('Пароль изменён.','ok')}).catch(function(e){status(e.message,'err')});
  });
  boot();
})();
