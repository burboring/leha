(function(){
  var OWNER='burboring', REPO='leha', FALLBACK_BRANCH='claude/serene-turing-wnvpq2';
  var $=function(s){return document.querySelector(s)};
  var token=localStorage.getItem('gh_token')||'', branch=FALLBACK_BRANCH, sha='', cfg=null;
  var newFiles={}, removed=[], newPhoto=null;   // newFiles: путь -> {b64,url}

  function api(path,opt){
    opt=opt||{};
    return fetch('https://api.github.com'+path,{method:opt.method||'GET',body:opt.body,headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+token,'X-GitHub-Api-Version':'2022-11-28'}}).then(function(r){
      if(r.status===204) return null;
      return r.json().then(function(j){ if(!r.ok){var e=new Error(j.message||('HTTP '+r.status));e.status=r.status;throw e} return j });
    });
  }
  var dec=function(b){return decodeURIComponent(escape(atob(b.replace(/\n/g,''))))};
  var enc=function(s){return btoa(unescape(encodeURIComponent(s)))};
  var esc=function(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})};
  function status(t,k){var s=$('#status');s.hidden=!t;s.textContent=t||'';s.className='msg '+(k||'wait')}

  function show(logged){$('#login').hidden=logged;$('#editor').hidden=!logged;$('#bar').hidden=!logged}

  function start(){
    if(!token){show(false);return}
    show(true);
    api('/repos/'+OWNER+'/'+REPO+'/pages').then(function(p){ if(p&&p.source&&p.source.branch) branch=p.source.branch },function(){})
    .then(function(){return api('/repos/'+OWNER+'/'+REPO+'/contents/config.js?ref='+encodeURIComponent(branch))})
    .then(function(f){
      sha=f.sha; var t=dec(f.content).replace(/^[^{]*/,'').replace(/;\s*$/,''); cfg=JSON.parse(t);
      fill(); $('#loadMsg').hidden=true; $('#form').hidden=false;
    }).catch(function(e){
      if(e.status===401||e.status===403||e.status===404){ localStorage.removeItem('gh_token'); token=''; show(false); loginErr('Ключ не подошёл или у него нет доступа к репозиторию. Проверьте, что выбран репозиторий leha и право Contents: Read and write.') }
      else $('#loadMsg').textContent='Не удалось загрузить данные: '+e.message;
    });
  }
  function loginErr(t){var e=$('#loginErr');e.hidden=!t;e.textContent=t||''}

  function fill(){
    $('#name').value=cfg.name||''; $('#role').value=cfg.role||''; $('#phone').value=cfg.phone||''; $('#booking').value=cfg.booking||'';
    $('#about').value=cfg.about||''; $('#metaNote').value=cfg.metaNote||'';
    $('#sberUrl').value=cfg.tips.sberUrl||''; $('#sbpUrl').value=cfg.tips.sbpUrl||'';
    var pl=cfg.place||{};$('#plName').value=pl.name||'';$('#plAddr').value=pl.address||'';$('#plUrl').value=pl.url||'';$('#plOrg').value=pl.orgId||'';$('#plLl').value=pl.ll||'';
    cfg.faq=cfg.faq||[]; $('#tipWord').value=cfg.tips.comment||''; $('#banks').value=(cfg.tips.banks||[]).join(', ');
    $('#photoPrev').src=newPhoto?newPhoto.url:'../'+(cfg.photo||'assets/photo.jpg');
    $('#socials').innerHTML=cfg.socials.map(function(s,i){
      return '<div class="soc"><b>'+esc(s.label)+'</b>'+
       '<label>Ссылка</label><input type="url" data-i="'+i+'" data-k="url" value="'+esc(s.url)+'">'+
       '<label>Подпись под названием</label><input type="text" data-i="'+i+'" data-k="handle" value="'+esc(s.handle)+'">'+
       '<label class="check"><input type="checkbox" data-i="'+i+'" data-k="meta"'+(s.meta?' checked':'')+'> Звёздочка и сноска (запрещённая в РФ сеть)</label></div>';
    }).join('');
    renderWorks(); renderFaq();
  }
  function renderWorks(){
    $('#works').innerHTML=(cfg.works||[]).map(function(p,i){
      var src=newFiles[p]?newFiles[p].url:'../'+p;
      return '<div class="work"><img src="'+src+'" alt="Работа '+(i+1)+'"><div class="row">'+
        '<button class="btn ghost small" type="button" data-w="left" data-i="'+i+'"'+(i===0?' disabled':'')+'>←</button>'+
        '<button class="btn ghost small" type="button" data-w="right" data-i="'+i+'"'+(i===cfg.works.length-1?' disabled':'')+'>→</button>'+
        '<button class="btn ghost small" type="button" data-w="del" data-i="'+i+'">Удалить</button></div></div>';
    }).join('') || '<p class="hint">Пока нет фото.</p>';
  }
  $('#works').addEventListener('click',function(e){
    var b=e.target.closest('button[data-w]'); if(!b) return; var i=+b.dataset.i, w=cfg.works;
    if(b.dataset.w==='del'){ var p=w.splice(i,1)[0]; if(newFiles[p]) delete newFiles[p]; else removed.push(p) }
    else { var j=b.dataset.w==='left'?i-1:i+1; var t=w[i];w[i]=w[j];w[j]=t }
    renderWorks();
  });
  $('#socials').addEventListener('input',function(e){var d=e.target.dataset; if(d.i==null) return; cfg.socials[+d.i][d.k]=e.target.type==='checkbox'?e.target.checked:e.target.value});

  // FAQ
  function renderFaq(){
    $('#faq').innerHTML=(cfg.faq||[]).map(function(f,i){return '<div class="soc"><label>Вопрос</label><input type="text" data-f="'+i+'" data-k="q" value="'+esc(f.q)+'">'+
      '<label>Ответ</label><textarea style="min-height:90px" data-f="'+i+'" data-k="a">'+esc(f.a)+'</textarea>'+
      '<div class="row" style="margin-top:8px"><button class="btn ghost small" type="button" data-fa="up" data-i="'+i+'"'+(i===0?' disabled':'')+'>↑</button>'+
      '<button class="btn ghost small" type="button" data-fa="down" data-i="'+i+'"'+(i===cfg.faq.length-1?' disabled':'')+'>↓</button>'+
      '<button class="btn ghost small" type="button" data-fa="del" data-i="'+i+'">Удалить</button></div></div>'}).join('')||'<p class="hint">Вопросов пока нет, раздел на сайте скрыт.</p>';
  }
  $('#faq').addEventListener('input',function(e){var d=e.target.dataset;if(d.f==null)return;cfg.faq[+d.f][d.k]=e.target.value});
  $('#faq').addEventListener('click',function(e){var b=e.target.closest('button[data-fa]');if(!b)return;var i=+b.dataset.i,f=cfg.faq;
    if(b.dataset.fa==='del')f.splice(i,1);else{var j=b.dataset.fa==='up'?i-1:i+1,t=f[i];f[i]=f[j];f[j]=t}renderFaq()});
  $('#faqAdd').addEventListener('click',function(){cfg.faq.push({q:'',a:''});renderFaq()});

  // images
  function compress(file,maxW,maxH){
    return createImageBitmap(file,{imageOrientation:'from-image'}).then(function(bm){
      var k=Math.min(1,maxW/bm.width,maxH/bm.height), c=document.createElement('canvas');
      c.width=Math.round(bm.width*k); c.height=Math.round(bm.height*k); c.getContext('2d').drawImage(bm,0,0,c.width,c.height);
      var url=c.toDataURL('image/jpeg',.82); return {url:url,b64:url.split(',')[1]};
    });
  }
  $('#worksFile').addEventListener('change',function(e){
    var files=[].slice.call(e.target.files); status('Сжимаю фото…','wait');
    files.reduce(function(p,f,n){return p.then(function(){return compress(f,1400,1800).then(function(r){
      var path='assets/works/'+Date.now()+'-'+n+'.jpg'; newFiles[path]=r; cfg.works.push(path);
    })})},Promise.resolve()).then(function(){status('');renderWorks();e.target.value=''},function(){status('Не удалось прочитать фото','err')});
  });
  $('#photoFile').addEventListener('change',function(e){
    var f=e.target.files[0]; if(!f) return;
    compress(f,1100,1650).then(function(r){newPhoto=r;$('#photoPrev').src=r.url});
  });

  // save
  function collect(){
    cfg.name=$('#name').value.trim(); cfg.role=$('#role').value.trim(); cfg.phone=$('#phone').value.replace(/[^\d+]/g,''); cfg.booking=$('#booking').value.trim();
    cfg.about=$('#about').value.trim(); cfg.metaNote=$('#metaNote').value.trim();
    cfg.tips.sberUrl=$('#sberUrl').value.trim(); cfg.tips.sbpUrl=$('#sbpUrl').value.trim();
    cfg.place={name:$('#plName').value.trim(),address:$('#plAddr').value.trim(),url:$('#plUrl').value.trim(),orgId:$('#plOrg').value.trim(),ll:$('#plLl').value.trim()};
    cfg.faq=(cfg.faq||[]).filter(function(f){return f.q&&f.q.trim()&&f.a&&f.a.trim()}); cfg.tips.comment=$('#tipWord').value.trim()||'Чаевые';
    cfg.tips.banks=$('#banks').value.split(',').map(function(s){return s.trim()}).filter(Boolean);
  }
  function put(path,b64,msg,fileSha){
    var body={message:msg,content:b64,branch:branch}; if(fileSha) body.sha=fileSha;
    return api('/repos/'+OWNER+'/'+REPO+'/contents/'+path,{method:'PUT',body:JSON.stringify(body)});
  }
  // один коммит на всё сохранение, чтобы сайт пересобирался один раз
  function commitAll(files,dels,msg){
    var base='/repos/'+OWNER+'/'+REPO, ref='/git/ref/heads/'+branch, headSha, treeSha, blobs={};
    var post=function(u,b,m){return api(base+u,{method:m||'POST',body:JSON.stringify(b)})};
    return api(base+ref).then(function(r){headSha=r.object.sha;return api(base+'/git/commits/'+headSha)})
    .then(function(c){treeSha=c.tree.sha;
      return files.reduce(function(p,f){return p.then(function(){return post('/git/blobs',{content:f.b64,encoding:'base64'}).then(function(b){blobs[f.path]=b.sha})})},Promise.resolve())})
    .then(function(){
      var tree=files.map(function(f){return {path:f.path,mode:'100644',type:'blob',sha:blobs[f.path]}})
        .concat(dels.map(function(d){return {path:d,mode:'100644',type:'blob',sha:null}}));
      return post('/git/trees',{base_tree:treeSha,tree:tree})})
    .then(function(t){return post('/git/commits',{message:msg,tree:t.sha,parents:[headSha]})})
    .then(function(c){return post('/git/refs/heads/'+branch,{sha:c.sha},'PATCH')})
    .then(function(){return blobs});
  }
  function save(){
    collect();
    if(cfg.phone && !/^\+?\d{10,15}$/.test(cfg.phone)){status('Проверьте телефон: нужно 10–15 цифр, например +79001234567','err');return}
    var btn=$('#save'); btn.disabled=true; status('Сохраняю…','wait');
    var files=[];
    Object.keys(newFiles).forEach(function(p){files.push({path:p,b64:newFiles[p].b64})});
    if(newPhoto){ var pp='assets/photo-'+Date.now()+'.jpg'; files.push({path:pp,b64:newPhoto.b64}); cfg.photo=pp }
    var json='// Файл редактируется админкой (/admin/). Можно править и руками, но оставляйте формат JSON.\nwindow.CARD = '+JSON.stringify(cfg,null,2)+';\n';
    files.push({path:'config.js',b64:enc(json)});
    commitAll(files,removed.slice(),'Админка: обновлены данные визитки').then(function(blobs){
      sha=blobs['config.js']; newFiles={}; newPhoto=null; removed=[];
      status('Готово! Сайт обновится через 1–2 минуты.','ok'); fill()
    }).catch(function(e){
      status(e.status===409||e.status===422?'Данные на сайте успели измениться. Обновите страницу и повторите правку.':'Не удалось сохранить: '+e.message,'err');
    }).then(function(){btn.disabled=false});
  }
  $('#save').addEventListener('click',save);
  $('#enter').addEventListener('click',function(){var t=$('#tok').value.trim(); if(!t){loginErr('Вставьте ключ');return} token=t; localStorage.setItem('gh_token',t); loginErr(''); start()});
  $('#logout').addEventListener('click',function(){localStorage.removeItem('gh_token');token='';location.reload()});
  start();
})();
