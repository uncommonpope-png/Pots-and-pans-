/* Pots and Pans Catering Bible — app logic. Reads window.BIBLE (content.js).
   Save layer: localStorage cache + debounced POST to the Cloudflare Worker/D1 API.
   Visitor key lives on her phone; resume via ?v=<visitor_id>. */
(function(){
'use strict';
var API='https://pots-pans-bible-api.uncommonpope.workers.dev';
var B=window.BIBLE;
var $=function(s){return document.querySelector(s)};
var $$=function(s){return Array.prototype.slice.call(document.querySelectorAll(s))};
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
var toastTimer=null;
function toast(msg){var t=$('#toast');t.textContent=msg;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(function(){t.classList.remove('show')},2200)}
function setSaveState(msg){var el=$('#save-state');if(el)el.textContent=msg}
/* brief pulse on the control just tapped, so a tap is seen as well as felt */
function pulse(el){if(!el)return;el.classList.remove('just-picked');void el.offsetWidth;el.classList.add('just-picked');setTimeout(function(){el.classList.remove('just-picked')},650)}

/* ---------- live preview data (derived from the pick names in content.js) ---------- */
var PALETTE_COLORS={
  'Bubblegum Pink & Black':{bg:'#ff5da2',ink:'#ffffff',accent:'#111111',soft:'#ffd6ea'},
  'Gold & Cream Southern':{bg:'#f5b301',ink:'#3a2a00',accent:'#7a5b00',soft:'#fff3d6'},
  'Teal & Copper Diner':{bg:'#2a9d8f',ink:'#ffffff',accent:'#b87333',soft:'#cdeee6'},
  'Royal Purple & Gold':{bg:'#7b2fbe',ink:'#ffffff',accent:'#f5b301',soft:'#e6d6ff'},
  'Neon Nights':{bg:'#1a0033',ink:'#ffffff',accent:'#c9a7ff',soft:'#2a0a4a'},
  'Fresh Garden Green':{bg:'#2e7d4f',ink:'#ffffff',accent:'#f5b301',soft:'#d8f0dd'},
  'Kente Royalty':{bg:'#b8860b',ink:'#111111',accent:'#c0392b',soft:'#ffe9a8'}
};
var FONT_FAMILIES={
  'Fancy Script':"'Snell Roundhand','Brush Script MT','Segoe Script',cursive",
  'Bubblegum Bold':"'Arial Rounded MT Bold','Trebuchet MS',sans-serif",
  'Classic Serif':"Georgia,'Times New Roman',serif",
  'Retro Diner':"Impact,'Arial Black',sans-serif",
  'Handwritten Marker':"'Comic Sans MS','Segoe Print','Bradley Hand',cursive",
  'Modern Clean':"system-ui,'Helvetica Neue',Arial,sans-serif"
};
var FONT_WEIGHTS={'Bubblegum Bold':'900','Retro Diner':'900','Modern Clean':'400'};
function paletteOf(name){return PALETTE_COLORS[name]||{bg:'#ff5da2',ink:'#ffffff',accent:'#111111',soft:'#ffd6ea'}}
function fontOf(name){return FONT_FAMILIES[name]||'inherit'}

/* ---------- visitor id ---------- */
var params=new URLSearchParams(location.search);
var visitor=params.get('v')||localStorage.getItem('ppb_visitor');
if(!visitor){visitor=(crypto.randomUUID?crypto.randomUUID():'v-'+Date.now()+'-'+Math.floor(Math.random()*1e9));}
localStorage.setItem('ppb_visitor',visitor);

/* ---------- state ---------- */
var answers={};      /* key -> string (plain text) or JSON string for complex picks */
var menuItems=[];    /* {id,name,price,desc,photo,photoUrl} */
var photos=[];       /* {id,kind:'photo'|'menu',caption,menu_item_id,data_url,localOnly} */
var journalEntries=[]; /* {id,date,text,mood} */
var calendarEvents=[]; /* {id,date,kind,title} */
var timers={};       /* debounce timers per key */

function loadLocal(){
  try{
    var c=JSON.parse(localStorage.getItem('ppb_cache')||'{}');
    answers=c.answers||{}; menuItems=c.menu||[]; journalEntries=c.journal||[]; calendarEvents=c.calendar||[]; photos=c.photos||[];
  }catch(e){}
}
function persistLocal(){
  try{localStorage.setItem('ppb_cache',JSON.stringify({answers:answers,menu:menuItems,journal:journalEntries,calendar:calendarEvents,photos:photos}))}catch(e){}
}
function loadFromServer(){
  setSaveState('Loading your saved answers…');
  return fetch(API+'/api/answers?visitor_id='+encodeURIComponent(visitor)).then(function(r){return r.json()}).then(function(d){
    if(d&&d.answers){
      d.answers.forEach(function(a){
        if(a.answer_type==='menu'&&a.question_key==='portia_menu_items'){try{menuItems=JSON.parse(a.answer_text)}catch(e){}}
        else if(a.answer_type==='journal'&&a.question_key==='portia_journal_entries'){try{journalEntries=JSON.parse(a.answer_text)}catch(e){}}
        else if(a.answer_type==='calendar'&&a.question_key==='portia_calendar_events'){try{calendarEvents=JSON.parse(a.answer_text)}catch(e){}}
        else answers[a.question_key]=a.answer_text;
      });
      persistLocal();
    }
    setSaveState('Saved on this phone ✓');
    return fetch(API+'/api/photos?visitor_id='+encodeURIComponent(visitor)).then(function(r){return r.json()}).then(function(d){
      if(d&&d.photos){
        /* keep photos that only live on this phone (an upload that failed) — the server list never has them */
        var keepLocal=photos.filter(function(p){return p.localOnly && !d.photos.some(function(s){return s.id===p.id})});
        photos=d.photos.concat(keepLocal);
        persistLocal(); if(currentLayer==='photos') renderPhotos(); renderMenuEditor(); renderRead();
      }
    }).catch(function(){});
  }).catch(function(){setSaveState('Saved on this phone ✓ (offline — will sync when back online)')});
}
function postAnswer(key,value,type){
  setSaveState('Saving…');
  fetch(API+'/api/answers',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({visitor_id:visitor,question_key:key,answer_text:value,answer_type:type||'text'})})
    .then(function(r){return r.json()}).then(function(d){
      if(d&&d.ok){setSaveState('Saved ✓ '+new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}))}
      else setSaveState('Saved on this phone ✓ (will sync later)');
    }).catch(function(){setSaveState('Saved on this phone ✓ (will sync later)')});
}
function save(key,value,type){
  answers[key]=value; persistLocal(); updateProgress(); renderRead(); renderPreview();
  clearTimeout(timers[key]);
  timers[key]=setTimeout(function(){postAnswer(key,value,type)},800);
}
function saveComplex(key,obj,type){
  var v=JSON.stringify(obj);
  answers[key]=v; persistLocal(); renderRead(); renderPreview();
  clearTimeout(timers[key]);
  timers[key]=setTimeout(function(){postAnswer(key,v,type||'pick')},800);
}
function getVal(key){return answers[key]||''}
function getObj(key){try{return JSON.parse(answers[key]||'null')}catch(e){return null}}
/* Display a saved answer as clean text: chip answers are stored as JSON arrays like ["Waffle Sunday"] */
function displayVal(v){
  if(v==null) return '';
  var t=String(v).trim();
  if(t.charAt(0)==='['){
    try{var arr=JSON.parse(t); if(Array.isArray(arr)) return arr.join(', ')}catch(e){}
  }
  return String(v);
}

/* ---------- "Your website, live" preview — updates instantly with every pick ---------- */
function previewData(){
  var pal=paletteOf(getVal('portia_palette_pick'));
  var font=getVal('portia_font_pick')||'';
  var mix=getObj('portia_logo_mix')||{};
  var logoPick=getVal('portia_logo_pick');
  var logoName=logoPick||'PORSHA\u2019S POTS AND PANS';
  var logoMark='🍲';
  if(mix.symbol){logoMark={'Crown':'👑','Heart':'♥','Star':'⭐','Music':'🎵','Flower':'🌸','Magic Pot':'🫕'}[mix.symbol]||'🍲'}
  var tagline=getVal('portia_tagline_pick')||'Memphis soul food, made with love';
  var sitePick=getVal('portia_sample_site_pick');
  var siteName='';
  if(sitePick){
    var m=/No\.(\d+)/.exec(sitePick);
    if(m&&B.sampleSites[parseInt(m[1],10)-1]){var s=B.sampleSites[parseInt(m[1],10)-1];siteName='No. '+s.n+' — '+s.name}
    else siteName=sitePick;
  }
  var dishes=getObj('portia_dish_pick')||[];
  var truck=getVal('portia_truck_pick');
  var sign=getVal('portia_sign_pick');
  var plate=getVal('portia_plate_pick');
  var special=getVal('portia_wheel_special');
  var dessert=getVal('portia_dessert_wheel');
  /* truck/sign picks are names; the sheets show the looks — neon/street looks live on sheet 2 */
  var truckImg=/Neon|Graffiti|Music/i.test(truck||'')?'assets/truck-sheet-2.webp':'assets/truck-sheet-1.webp';
  var signImg=/Neon|Lightbox|Marquee|Blade/i.test(sign||'')?'assets/sign-sheet-2.webp':'assets/sign-sheet-1.webp';
  var pickedAny=!!(getVal('portia_palette_pick')||font||logoPick||tagline!=='Memphis soul food, made with love'||sitePick||dishes.length||truck||sign||plate||mix.symbol||special||dessert);
  return {pal:pal,font:font,logoName:logoName,logoMark:logoMark,tagline:tagline,siteName:siteName,dishes:dishes,truck:truck,sign:sign,plate:plate,special:special,dessert:dessert,truckImg:truckImg,signImg:signImg,pickedAny:pickedAny,mix:mix};
}
function previewHTML(d){
  var fontStyle=d.font?('font-family:'+fontOf(d.font)+';font-weight:'+(FONT_WEIGHTS[d.font]||'700')+';'):'';
  var dishList='';
  if(d.dishes.length){
    dishList='<h4>On the menu</h4><ul class="pv-menu">'+d.dishes.map(function(name){
      var price='';B.picks.dishes.options.forEach(function(o){if(o.name===name)price=o.price});
      return '<li>'+esc(name)+(price?' — <strong>'+esc(price)+'</strong>':'')+'</li>';
    }).join('')+'</ul>';
  }else{
    dishList='<h4>On the menu</h4><ul class="pv-menu"><li>Oxtail Plate — <strong>$19</strong></li><li>Chicken &amp; Waffles — <strong>$14</strong></li><li>Banana Pudding — <strong>$5</strong></li></ul><p class="pv-hint">Pick your dishes below and watch this menu change.</p>';
  }
  var mixLine='';
  if(d.mix&&d.mix.symbol){
    mixLine='<p>Your mixed logo: <strong style="color:'+colorHex(d.mix.color||'Bubblegum Pink')+';'+(d.mix.font?('font-family:'+fontOf(d.mix.font)+';'):'')+'">'+esc(d.mix.symbol)+' '+(d.mix.color||'')+' '+(d.mix.font||'')+'</strong></p>';
  }
  return '<div class="pv-site">'+
    '<div class="pv-head" style="background:'+d.pal.bg+';color:'+d.pal.ink+'">'+
      '<div class="pv-logo" style="'+fontStyle+'">'+d.logoMark+' '+esc(d.logoName)+'</div>'+
      '<div class="pv-tag" style="'+fontStyle+'">'+esc(d.tagline)+'</div></div>'+
    '<div class="pv-body" style="'+fontStyle+'">'+
      (d.siteName?'<p><strong>Website style:</strong> '+esc(d.siteName)+'</p>':'')+
      dishList+
      '<div class="pv-imgs"><figure><img src="'+d.truckImg+'" alt="Truck wrap" loading="lazy"><figcaption>'+(d.truck?esc(d.truck):'Truck wrap — pick one below')+'</figcaption></figure>'+
      '<figure><img src="'+d.signImg+'" alt="Storefront sign" loading="lazy"><figcaption>'+(d.sign?esc(d.sign):'Storefront sign — pick one below')+'</figcaption></figure></div>'+
      (d.plate?'<p><strong>Served:</strong> '+esc(d.plate)+'</p>':'')+
      (d.special?'<p>🎡 <strong>This week\u2019s special:</strong> '+esc(d.special)+'</p>':'')+
      (d.dessert?'<p>🍰 <strong>Dessert special:</strong> '+esc(d.dessert)+'</p>':'')+
      mixLine+
    '</div></div>';
}
function renderPreview(){
  var d=previewData();
  var full=$('#live-preview-full');
  if(full){
    full.innerHTML='<h3>🌐 Your website, LIVE — watch it change as you pick!</h3>'+previewHTML(d)+
      (d.pickedAny?'<p class="pv-hint">That is your site being built, right there. Keep picking below — every tap changes it.</p>'
        :'<p class="pv-hint">Nothing picked yet — this is your site in its starting colours. Pick a colour, a font, a truck wrap or a dish below and watch this change.</p>')+
      '<p><a class="btn" href="my-website.html?v='+encodeURIComponent(visitor)+'" style="display:inline-block;text-decoration:none;padding:10px 20px">🌐 See my full website — built from my picks →</a></p>';
  }
  var mini=$('#home-preview');
  if(mini){
    var fontStyle=d.font?('font-family:'+fontOf(d.font)+';font-weight:'+(FONT_WEIGHTS[d.font]||'700')+';'):'';
    mini.innerHTML='<div class="pv-mini"><div class="pv-mini-head" style="background:'+d.pal.bg+';color:'+d.pal.ink+';'+fontStyle+'">'+d.logoMark+' '+esc(d.logoName)+'</div>'+
      '<div class="pv-mini-body" style="'+fontStyle+'">'+esc(d.tagline)+
      '<br><span style="font-size:16px;color:#555">Font: '+(d.font||'not picked yet')+' · Colours: '+(getVal('portia_palette_pick')||'not picked yet')+(d.siteName?' · Site: '+esc(d.siteName):'')+'</span>'+
      '<br><a class="btn" href="#picks" style="display:inline-block;text-decoration:none;padding:8px 16px;margin-top:8px">Build my website — pick colours, fonts &amp; more →</a> '+
      '<a href="my-website.html?v='+encodeURIComponent(visitor)+'" style="font-size:17px">See my full website →</a></div></div>';
  }
}
/* game summaries that used to save a result without ever showing it on screen */
function mixerPreviewHTML(){
  var g=B.games.play.find(function(x){return x.kind==='logo-mixer'}); if(!g) return '';
  var cur=getObj(g.key)||{};
  if(!cur.symbol&&!cur.color&&!cur.font) return 'Mix a symbol, a colour and a font — your mixed logo shows up right here, and on your live website preview.';
  var mark={'Crown':'👑','Heart':'♥','Star':'⭐','Music':'🎵','Flower':'🌸','Magic Pot':'🫕'}[cur.symbol]||'🍲';
  return 'Your mixed logo: <strong style="color:'+colorHex(cur.color||'Bubblegum Pink')+';'+(cur.font?('font-family:'+fontOf(cur.font)+';'):'')+'">'+mark+' '+(cur.symbol||'')+' '+(cur.color||'')+' '+(cur.font||'')+'</strong> — see it on your live preview in Picks!';
}
function plateSummaryHTML(){
  var g=B.games.play.find(function(x){return x.kind==='plate-builder'}); if(!g) return '';
  var cur=getObj(g.key)||{};
  var parts=[];
  g.data.groups.forEach(function(gr){if(cur[gr.name])parts.push(cur[gr.name])});
  if(!parts.length) return 'Pick one from each group and your dream plate appears right here.';
  return 'Your dream plate: <strong>'+esc(parts.join(' + '))+'</strong> 🍽️';
}
function designerSummaryHTML(){
  var g=B.games.play.find(function(x){return x.kind==='designer'}); if(!g) return '';
  var cur=getObj(g.key)||{};
  var parts=[];
  ['wrap','sign','window','music'].forEach(function(f){if(cur[f])parts.push(cur[f])});
  if(!parts.length) return 'Pick one of each and your dream truck appears right here.';
  return 'Your dream truck: <strong>'+esc(parts.join(' · '))+'</strong> 🚚';
}
function priceSummaryHTML(){
  var g=B.games.play.find(function(x){return x.kind==='price-it'}); if(!g) return '';
  var cur=getObj(g.key)||{};
  var parts=[];
  g.data.dishes.forEach(function(dish){if(cur[dish.name])parts.push(dish.name+' '+cur[dish.name])});
  if(!parts.length) return 'Tap a price for each dish — your menu prices show up right here.';
  return 'Your prices: <strong>'+esc(parts.join(' · '))+'</strong>';
}
function updateGameSummaries(base){
  var el;
  el=document.getElementById('mixer-preview-portia_logo_mix'); if(el&&base==='portia_logo_mix') el.innerHTML=mixerPreviewHTML();
  el=document.getElementById('plate-summary-portia_plate_builder'); if(el&&base==='portia_plate_builder') el.innerHTML=plateSummaryHTML();
  el=document.getElementById('designer-summary-portia_truck_design'); if(el&&base==='portia_truck_design') el.innerHTML=designerSummaryHTML();
  el=document.getElementById('price-summary-portia_price_the_plate'); if(el&&base==='portia_price_the_plate') el.innerHTML=priceSummaryHTML();
}
/* Share one item (Web Share API, clipboard fallback, "Copied!" feedback) */
function shareText(text){
  function copied(){toast('Copied! \u2713')}
  if(navigator.share){
    navigator.share({text:text}).catch(function(){
      if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(copied).catch(function(){toast('Copy didn\u2019t work \u2014 long-press to copy')})}
      else toast('Sharing isn\u2019t available here');
    });
  }else if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(copied).catch(function(){toast('Copy didn\u2019t work \u2014 long-press to copy')});
  }else toast('Sharing isn\u2019t available here');
}
document.addEventListener('click',function(e){
  var s=e.target.closest('[data-share-text]');
  if(s) shareText(s.getAttribute('data-share-text'));
});

/* ---------- progress tracker ---------- */
function chapterAnswered(ch){
  var n=0; ch.questions.forEach(function(q){
    var v=getVal(q.key);
    if(v && v.trim()!=='') n++;
  }); return n;
}
function updateProgress(){
  var total=0, done=0;
  B.chapters.forEach(function(ch){total+=ch.questions.length; done+=chapterAnswered(ch)});
  var pct=total?Math.round(done/total*100):0;
  $('#progress-text').textContent=done+' of '+total+' questions answered · '+pct+'%';
  $('#progress-fill').style.width=pct+'%';
  var pill=$('#progress-pill'); if(pill) pill.textContent='My progress: '+pct+'%';
  var mp=$('#menu-pct'); if(mp) mp.textContent=pct+'%';
  updateHomeProgress();
  var dots=$('#chapters-dots'); dots.innerHTML='';
  B.chapters.forEach(function(ch){
    var a=chapterAnswered(ch);
    var d=document.createElement('span');
    d.className='dot'+(a===ch.questions.length?' done':'');
    d.textContent='Ch '+ch.n+' · '+a+'/'+ch.questions.length+(a===ch.questions.length?' ✓':'');
    dots.appendChild(d);
  });
}

/* ---------- menu panel + progress hide/show ---------- */
function closeMenu(){
  var p=$('#menu-panel'), b=$('#menu-backdrop');
  if(p) p.classList.remove('open');
  if(b) b.classList.remove('open');
  var btn=$('#menu-open'); if(btn) btn.setAttribute('aria-expanded','false');
}
function openMenu(){
  var p=$('#menu-panel'), b=$('#menu-backdrop');
  if(p) p.classList.add('open');
  if(b) b.classList.add('open');
  var btn=$('#menu-open'); if(btn) btn.setAttribute('aria-expanded','true');
}
document.addEventListener('click',function(e){
  if(e.target.closest('#menu-open')){openMenu();return}
  if(e.target.closest('#menu-close')||e.target.closest('#menu-backdrop')){closeMenu();return}
  if(e.target.closest('#progress-hide')){
    var pr=$('#progress'), pill=$('#progress-pill');
    if(pr) pr.classList.add('hidden');
    if(pill) pill.classList.add('show');
    return;
  }
  if(e.target.closest('#progress-pill')){
    var pr2=$('#progress'), pill2=$('#progress-pill');
    if(pr2) pr2.classList.remove('hidden');
    if(pill2) pill2.classList.remove('show');
    return;
  }
});
/* ---------- ONE delegated nav handler for every layer link ----------
   Menu links, bottom nav, shortcut cards, hero buttons, home-progress links and
   chapter jump links all go through here: close the menu, then drive showLayer
   directly instead of depending on the hash actually changing. A tap on the
   layer you are already on still does something visible (scroll to top + flash). */
document.addEventListener('click',function(e){
  var a=e.target.closest('a[href^="#"]');
  if(!a) return;
  var href=a.getAttribute('href');
  if(!href||href==='#') return;
  if(a.closest('#zoom')) return;
  var target=layerFromHash(href);
  var sc=a.getAttribute('data-scroll');
  if(sc) pendingScroll=sc;
  e.preventDefault();
  closeMenu();
  if(href===(location.hash||'')){
    showLayer(target);
    if(!sc) flashLayer(target);
    return;
  }
  location.hash=href; /* hashchange fires showLayer */
});
function flashLayer(id){
  var el=document.querySelector('.layer[data-layer="'+id+'"]');
  if(!el) return;
  el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
  setTimeout(function(){el.classList.remove('flash')},950);
}
document.addEventListener('keydown',function(e){if(e.key==='Escape')closeMenu()});

/* ---------- layered navigation (hash routing) ---------- */
var LAYERS={
  home:{render:function(){safeRender(renderHero,'renderHero');safeRender(renderWorld,'renderWorld');safeRender(renderHome,'renderHome')}},
  questions:{render:function(){safeRender(renderChapters,'renderChapters')}},
  logos:{render:function(){safeRender(renderLogos,'renderLogos')}},
  sites:{render:function(){safeRender(renderSites,'renderSites')}},
  picks:{render:function(){safeRender(renderPicks,'renderPicks')}},
  photos:{render:function(){safeRender(renderPhotos,'renderPhotos')}},
  playtime:{render:function(){safeRender(renderGames,'renderGames')}},
  merch:{render:function(){safeRender(renderMerch,'renderMerch')}},
  shop:{render:function(){safeRender(renderShop,'renderShop')}},
  journal:{render:function(){safeRender(renderJournal,'renderJournal')}},
  planner:{render:function(){safeRender(renderPlanner,'renderPlanner')}},
  affirmations:{render:function(){safeRender(renderAffirmations,'renderAffirmations')}},
  read:{render:function(){safeRender(renderRead,'renderRead')},always:true}
};
var renderedLayers={};
var currentLayer='home';
var pendingScroll=null;
function layerFromHash(h){
  var hash=(h==null?location.hash||'#home':h).replace('#','');
  if(/^ch[1-9]$/.test(hash)){pendingScroll=hash; return 'questions'}
  return LAYERS[hash]?hash:'home';
}
function applyPendingScroll(){
  if(!pendingScroll) return;
  var id=pendingScroll; pendingScroll=null;
  var el=document.getElementById(id);
  if(!el) return;
  /* Instant jump: smooth scrolling a 60,000px page takes seconds and, worse,
     lazy images loading above the target move it mid-scroll, so a single
     scrollIntoView lands thousands of pixels short. Re-apply while the layout
     settles, and stop the moment the user scrolls herself. */
  el.scrollIntoView({behavior:'instant',block:'start'});
  var attempts=0, lastY=window.scrollY;
  var iv=setInterval(function(){
    attempts++;
    var el2=document.getElementById(id);
    if(!el2||attempts>4){clearInterval(iv);return}
    if(Math.abs(window.scrollY-lastY)>60){clearInterval(iv);return}
    var top=el2.getBoundingClientRect().top;
    if(Math.abs(top-230)>40) el2.scrollIntoView({behavior:'instant',block:'start'});
    lastY=window.scrollY;
  },500);
}
function showLayer(id){
  if(!LAYERS[id]) id='home';
  currentLayer=id;
  $$('.layer').forEach(function(el){el.classList.toggle('active', el.getAttribute('data-layer')===id)});
  $$('.bottomnav a').forEach(function(x){x.classList.toggle('on', x.getAttribute('data-layer')===id)});
  if(!renderedLayers[id]||LAYERS[id].always){LAYERS[id].render(); renderedLayers[id]=true}
  safeRender(updateProgress,'updateProgress');
  if(pendingScroll){applyPendingScroll()}
  else window.scrollTo({top:0,behavior:'instant'});
}
window.addEventListener('hashchange',function(){showLayer(layerFromHash())});

/* ---------- zoom overlay ---------- */
function zoomReset(){
  var im=$('#zoom-img');
  im.style.transform='scale(1)'; im.style.transformOrigin='50% 50%';
}
function openZoom(src,cap){
  zoomReset();
  var z=$('#zoom'); $('#zoom-img').src=src; $('#zoom-cap').textContent=cap||'';
  var btns=$('#zoom-btns'); if(btns) btns.innerHTML='';
  z.classList.add('open');
}
/* Per-logo zoom: the 4 logos on a sheet sit in a 2x2 grid; scale the sheet ~2.1x
   centred on the tapped logo's quadrant (top-left, top-right, bottom-left, bottom-right). */
var ZOOM_ORIGINS=['25% 25%','75% 25%','25% 75%','75% 75%'];
function openLogoZoom(sheet, idx){
  var s=null;
  B.logoSheets.forEach(function(x){if(x.sheet===sheet) s=x});
  if(!s||!s.logos[idx]) return;
  var src='assets/logo-sheet-'+sheet+'.webp';
  var im=$('#zoom-img');
  im.src=src;
  im.style.transform='scale(2.1)';
  im.style.transformOrigin=ZOOM_ORIGINS[idx]||'50% 50%';
  $('#zoom-cap').textContent='Sheet '+sheet+' \u2014 '+s.logos[idx];
  var btns=$('#zoom-btns'); btns.innerHTML='';
  var whole=document.createElement('button');
  whole.type='button'; whole.textContent='Whole sheet';
  whole.addEventListener('click',function(){zoomReset(); $('#zoom-cap').textContent='Sheet '+sheet+' \u2014 whole sheet'});
  btns.appendChild(whole);
  /* picking a logo here feeds the live website preview (Picks + Home) */
  var useIt=document.createElement('button');
  useIt.type='button'; useIt.textContent='♥ Use the '+s.logos[idx]+' logo on my website';
  useIt.addEventListener('click',function(){
    save('portia_logo_pick', s.logos[idx], 'pick');
    toast('Your logo: '+s.logos[idx]+' ✓ — see it in your live preview!');
  });
  btns.appendChild(useIt);
  s.logos.forEach(function(name,i){
    var b=document.createElement('button');
    b.type='button'; b.textContent='Zoom in on the '+name+' logo';
    b.addEventListener('click',function(){
      im.style.transform='scale(2.1)'; im.style.transformOrigin=ZOOM_ORIGINS[i];
      $('#zoom-cap').textContent='Sheet '+sheet+' \u2014 '+name;
    });
    btns.appendChild(b);
  });
  $('#zoom').classList.add('open');
}
document.addEventListener('click',function(e){
  var lb=e.target.closest('[data-logo-sheet]');
  if(lb) openLogoZoom(parseInt(lb.getAttribute('data-logo-sheet'),10), parseInt(lb.getAttribute('data-logo-idx'),10));
});
$('#zoom-close').addEventListener('click',function(){$('#zoom').classList.remove('open'); zoomReset()});
$('#zoom').addEventListener('click',function(e){if(e.target.id==='zoom')$('#zoom').classList.remove('open')});
function imgBtn(src,cap,label){
  return '<button type="button" data-zoom="'+esc(src)+'" data-cap="'+esc(cap||'')+'"><img src="'+esc(src)+'" alt="'+esc(label||cap||'')+'" loading="lazy"><span>'+esc(label||cap||'')+'</span></button>';
}
document.addEventListener('click',function(e){
  var b=e.target.closest('[data-zoom]');
  if(b) openZoom(b.getAttribute('data-zoom'), b.getAttribute('data-cap'));
});

/* ---------- hero ---------- */
function renderHero(){
  var h=B.hero;
  $('#hero').innerHTML=
    '<p>'+esc(h.eyebrow)+'</p>'+
    '<h1>Porsha&rsquo;s Pots and Pans Catering</h1>'+
    '<p class="genie">'+esc(h.genieLine)+'</p>'+
    '<p>'+esc(h.intro)+'</p>'+
    '<img src="'+esc(h.image)+'" alt="Betty Plush plushie cooking mac and cheese in a pot labelled Porsha\u2019s Pots and Pans, with fried chicken and greens in the pan" loading="lazy">'+
    '<p><em>Your genie, Lakeema Hendricks \u2014 she is the one asking you all of this, with love.</em></p>'+
    '<img src="assets/genie.webp" alt="Lakeema Hendricks as your genie" loading="lazy">'+
    '<img src="assets/genie-pot.webp" alt="Lakeema the genie popping out of Porsha\u2019s best pot" loading="lazy" style="margin-top:10px">'+
    '<p><span class="badge">PLT 222</span><span class="badge">BETTY PLUSH</span><span class="badge">SOUL COLLECTION AGENCY</span></p>'+
    '<p><a class="btn" href="#questions" style="display:inline-block;text-decoration:none;padding:10px 20px">Start my Soul Log →</a> '+
    '<a class="btn dark" href="#read" style="display:inline-block;text-decoration:none;padding:10px 20px">📖 Read my Soul Log so far</a></p>'+
    '<div class="card gold"><a href="#sites" style="display:block;text-decoration:none;color:#111;font-size:24px">See the '+B.sampleSites.length+' sample websites \u2014 pick the one you love →</a><p style="color:#111">Whole different looks for Porsha\u2019s home on the internet, each with a full menu and prices.</p></div>';
}

/* ---------- home layer: progress summary + shortcut cards ---------- */
function updateHomeProgress(){
  var el=$('#home-progress'); if(!el) return;
  var total=0,done=0;
  B.chapters.forEach(function(ch){total+=ch.questions.length; done+=chapterAnswered(ch)});
  var pct=total?Math.round(done/total*100):0;
  el.innerHTML='<div class="card gold home-progress"><p><strong>You have answered '+done+' of '+total+' questions \u00b7 '+pct+'%</strong></p><p>Every answer saves on this phone as you type \u2014 leave and come back, it is still here.</p><p><a class="btn" href="#questions" style="display:inline-block;text-decoration:none;padding:10px 20px">Keep answering →</a> <a class="btn dark" href="#read" style="display:inline-block;text-decoration:none;padding:10px 20px">📖 Read my Soul Log so far</a></p></div>';
}
function renderHome(){
  var el=$('#home-shortcuts'); if(!el) return;
  var cards=[
    {layer:'questions',icon:'\u2753',title:'Questions \u2014 all 9 chapters',blurb:'Your story, your food, your money, your truck, your wishes.'},
    {layer:'logos',icon:'🎨',title:(B.logoSheets.length*4)+' Logos',blurb:'Every logo idea with your name on it \u2014 tap to zoom in close.'},
    {layer:'sites',icon:'🌐',title:'Sample Websites',blurb:B.sampleSites.length+' whole websites to pick from \u2014 find the one you love.'},
    {layer:'picks',icon:'👉',title:'Picks \u2014 This or That',blurb:'Fonts, colours, truck wrap, dishes, taglines.'},
    {layer:'photos',icon:'📸',title:'My Photos & Menu',blurb:'Upload pictures of your food, your truck, your dishes — and see them on your website.'},
    {layer:'playtime',icon:'🎮',title:'Playtime',blurb:(B.games.play.length+B.games.arcade.length)+' games \u2014 spin the wheel, play, and have fun.'},
    {layer:'merch',icon:'👕',title:'Merch',blurb:'T-shirts and merch with your logos on them.'},
    {layer:'shop',icon:'🛍️',title:'Shop',blurb:'Your merch shop \u2014 what would you buy first?'},
    {layer:'journal',icon:'📓',title:'Journal',blurb:'Write what is on your heart.'},
    {layer:'planner',icon:'📅',title:'Planner',blurb:'Your calendar \u2014 dates, truck days, big events.'},
    {layer:'affirmations',icon:'✨',title:'Affirmations',blurb:'Words to speak over your brand.'},
    {layer:'read',icon:'📖',title:'Read my Soul Log so far',blurb:'Everything you answered and picked, all in one place.'}
  ];
  el.innerHTML='<h2>Jump anywhere in your Soul Log</h2>'+cards.map(function(c){
    return '<a class="shortcut-card" href="#'+c.layer+'"><span class="shortcut-icon">'+c.icon+'</span><span><strong>'+esc(c.title)+'</strong><small>'+esc(c.blurb)+'</small></span><span class="shortcut-arrow">→</span></a>';
  }).join('');
  updateHomeProgress();
  renderPreview();
}

/* ---------- showcases + blend grids ---------- */
function renderWorld(){
  var html='<h2 id="world-h">Porsha&rsquo;s World, Bigger Than Ever</h2>';
  B.showcases.forEach(function(sc){
    html+='<div class="card"><h3>'+esc(sc.title)+'</h3><div class="grid4">'+
      sc.images.map(function(im){return '<img src="'+esc(im)+'" alt="" loading="lazy">'}).join('')+'</div></div>';
  });
  $('#world').innerHTML=html;
  var bg='';
  B.blendGrids.forEach(function(g,i){
    bg+='<div class="card"><h3>A blend of Porsha&rsquo;s world and the Betty Plush world '+(i+1)+'</h3><div class="grid4">'+
      g.images.map(function(im){return '<img src="'+esc(im)+'" alt="" loading="lazy">'}).join('')+'</div></div>';
  });
  $('#blend').innerHTML=bg;
}

/* ---------- chapters ---------- */
function renderChapters(){
  var html='';
  B.chapters.forEach(function(ch){
    html+='<section class="card" id="'+esc(ch.id)+'"><h2>Chapter '+ch.n+' — '+esc(ch.title)+'</h2>';
    if(ch.banner) html+='<img src="'+esc(ch.banner)+'" alt="" loading="lazy">';
    if(ch.extra) html+='<img src="'+esc(ch.extra)+'" alt="" loading="lazy" style="margin-top:10px">';
    html+='<div class="lakeema"><strong>LAKEEMA SAYS</strong><br>'+esc(ch.genieSays||'Take your time, Porsha. There are no wrong answers in here — only yours. Answer a few, leave, come back — everything you write stays right here on your phone.')+'</div>';
    html+='<div class="speak"><strong>SPEAK IT, PORSHA</strong><br>'+esc(ch.speakIt)+'</div>';
    ch.questions.forEach(function(q){
      var v=getVal(q.key);
      var chipsObj=null;
      if(q.chips){
        try{chipsObj=JSON.parse(v||'null')}catch(e){chipsObj=null}
      }
      var answered = q.chips ? (chipsObj&&chipsObj.length>0) : (v&&v.trim()!=='');
      html+='<div class="q'+(answered?' answered':'')+'" data-qkey="'+esc(q.key)+'">'+
        '<label><strong>'+esc(q.text)+'</strong></label>';
      if(q.chips){
        html+='<div class="chips">'+q.chips.map(function(c){
          var on=chipsObj&&chipsObj.indexOf(c)>=0;
          return '<button type="button" class="chip'+(on?' on':'')+'" data-chip="'+esc(c)+'" data-qkey="'+esc(q.key)+'">'+esc(c)+'</button>';
        }).join('')+'</div>';
      } else {
        html+='<textarea data-qkey="'+esc(q.key)+'" placeholder="Type your answer here, Porsha…">'+esc(v)+'</textarea>';
      }
      html+='</div>';
    });
    if(ch.id==='ch2'){
      html+='<img src="assets/scene-menu-board.webp" alt="Porsha\u2019s menu board" loading="lazy">';
      if(B.dishGallery&&B.dishGallery.length){
        html+='<div class="card"><h3>Dish photos \u2014 tap one to look close</h3><div class="grid">'+
          B.dishGallery.map(function(d){return imgBtn(d.image, d.name+(d.price?' \u2014 '+d.price:''), d.name+(d.price?' \u2014 '+d.price:''))}).join('')+'</div></div>';
      }
      html+='<div class="card pink"><h3>Build your menu, dish by dish</h3><div id="menu-editor"></div>'+
        '<input id="menu-name" placeholder="Dish name" style="width:100%;padding:10px;border:2px solid #111;border-radius:12px;margin:6px 0">'+
        '<input id="menu-price" placeholder="Price (like $14)" style="width:100%;padding:10px;border:2px solid #111;border-radius:12px;margin:6px 0">'+
        '<input id="menu-desc" placeholder="What makes it yours? (optional)" style="width:100%;padding:10px;border:2px solid #111;border-radius:12px;margin:6px 0">'+
        '<button type="button" class="btn" id="menu-add">+ Add this dish to my menu</button></div>';
    }
    if(ch.id==='ch6'){
      html+='<div class="card gold"><h3>Logo Gallery — inside Chapter 6</h3><p>'+(B.logoSheets.length*4)+' logo ideas, all with Porsha&rsquo;s name on them. Tap any sheet to zoom in and look close.</p><div id="logo-gallery-ch6"></div></div>';
    }
    html+='</section>';
  });
  $('#chapters').innerHTML=html;
  var ch6=$('#logo-gallery-ch6');
  if(ch6) ch6.innerHTML=logoGalleryHTML(B.logoSheets.slice(0,6))+'<p><a class="btn" href="#logos" style="display:inline-block;text-decoration:none;padding:10px 20px">See all '+(B.logoSheets.length*4)+' logos →</a></p>';
  renderMenuEditor();
}
function renderMenuEditor(){
  var box=$('#menu-editor'); if(!box) return;
  if(!menuItems.length){box.innerHTML='<p>No dishes on your menu yet — add your first one below.</p>';return}
  box.innerHTML=menuItems.map(function(m){
    var ph='';
    if(m.photoUrl) ph='<img src="'+esc(m.photoUrl)+'" alt="'+esc(m.name)+'" loading="lazy" style="max-width:220px;margin-bottom:8px">';
    else if(m.photo) ph='<img src="'+API+'/api/photo/'+encodeURIComponent(m.photo)+'" alt="'+esc(m.name)+'" loading="lazy" style="max-width:220px;margin-bottom:8px">';
    return '<div class="menu-item">'+ph+'<strong>'+esc(m.name)+'</strong> — '+esc(m.price)+
      (m.desc?'<br>'+esc(m.desc):'')+
      '<br><label class="btn" style="display:inline-block;padding:6px 14px;font-size:17px;margin-top:6px">📸 '+(ph?'Change photo':'Add a photo')+'<input type="file" data-menu-photo-input="'+esc(m.id)+'" accept="image/*" style="display:none"></label>'+
      ' <button type="button" class="btn dark" data-menu-del="'+m.id+'" style="padding:4px 12px;font-size:16px">Remove</button></div>';
  }).join('');
}
document.addEventListener('input',function(e){
  var t=e.target;
  if(t.matches('textarea[data-qkey]')){
    setSaveState('Saving…');
    save(t.getAttribute('data-qkey'), t.value, 'text');
    var q=t.closest('.q'); if(q) q.classList.toggle('answered', t.value.trim()!=='');
    var ss=$('#save-state');
    if(ss){ss.classList.remove('flash');void ss.offsetWidth;ss.classList.add('flash')}
  }
});
document.addEventListener('click',function(e){
  var c=e.target.closest('.chip[data-qkey]');
  if(c){
    var key=c.getAttribute('data-qkey'); var val=c.getAttribute('data-chip');
    var cur=[]; try{cur=JSON.parse(getVal(key)||'[]')}catch(err){cur=[]}
    var i=cur.indexOf(val);
    if(i>=0){cur.splice(i,1);c.classList.remove('on');toast('Removed: '+val)}
    else {cur.push(val);c.classList.add('on');toast('Picked: '+val+' ✓')}
    pulse(c);
    save(key, JSON.stringify(cur), 'pick');
    var q=c.closest('.q'); if(q) q.classList.toggle('answered', cur.length>0);
    return;
  }
  if(e.target.id==='menu-add'){
    var name=$('#menu-name').value.trim(), price=$('#menu-price').value.trim(), desc=$('#menu-desc').value.trim();
    if(!name){toast('Give your dish a name first');return}
    menuItems.push({id:'m'+Date.now(),name:name,price:price||'',desc:desc});
    $('#menu-name').value='';$('#menu-price').value='';$('#menu-desc').value='';
    renderMenuEditor(); renderRead();
    postAnswer('portia_menu_items',JSON.stringify(menuItems),'menu');
    persistLocal(); toast('Dish added to your menu ✓'); return;
  }
  var del=e.target.closest('[data-menu-del]');
  if(del){
    menuItems=menuItems.filter(function(m){return m.id!==del.getAttribute('data-menu-del')});
    renderMenuEditor(); renderRead();
    postAnswer('portia_menu_items',JSON.stringify(menuItems),'menu');
    persistLocal(); return;
  }
});

/* ---------- My Photos & Menu: upload her own pictures ----------
   Photos save to the Cloudflare Worker/D1 (compressed to ~700px JPEG first),
   so Pope and Ms GCP can see them too — not just on her phone. */
function photoURL(p){
  if(!p) return '';
  if(p.data_url) return p.data_url;
  return API+'/api/photo/'+encodeURIComponent(p.id);
}
function compressPhoto(file, cb){
  var reader=new FileReader();
  reader.onerror=function(){cb(null)};
  reader.onload=function(){
    var img=new Image();
    img.onerror=function(){cb(null)};
    img.onload=function(){
      var max=700, w=img.width, h=img.height;
      if(w>max||h>max){var s=Math.min(max/w,max/h); w=Math.round(w*s); h=Math.round(h*s)}
      var cv=document.createElement('canvas'); cv.width=w; cv.height=h;
      var ctx=cv.getContext('2d'); ctx.drawImage(img,0,0,w,h);
      try{cb(cv.toDataURL('image/jpeg',0.6))}catch(e){cb(null)}
    };
    img.src=reader.result;
  };
  reader.readAsDataURL(file);
}
function uploadPhoto(file, kind, caption, menuItemId, done){
  if(!file){toast('Pick a photo first'); if(done)done(null); return}
  setSaveState('Uploading photo…');
  compressPhoto(file,function(dataUrl){
    if(!dataUrl){toast('That photo did not work — try another one'); setSaveState('Saved on this phone ✓'); if(done)done(null); return}
    fetch(API+'/api/photos',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({visitor_id:visitor,kind:kind,caption:caption||'',data_url:dataUrl,menu_item_id:menuItemId||''})})
      .then(function(r){return r.json()}).then(function(d){
        if(d&&d.ok){
          var p={id:d.id,kind:kind,caption:caption||'',menu_item_id:menuItemId||'',data_url:dataUrl};
          photos.push(p); persistLocal();
          setSaveState('Photo saved ✓ '+new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}));
          toast('Photo saved ✓ — it is on your website too!');
          if(done)done(p);
          renderPhotos(); renderMenuEditor(); renderRead(); renderPreview();
        }else{
          photos.push({id:'local-'+Date.now(),kind:kind,caption:caption||'',menu_item_id:menuItemId||'',data_url:dataUrl,localOnly:true});
          persistLocal(); setSaveState('Saved on this phone ✓ (will sync later)');
          toast('Photo saved on this phone ✓ — it will sync when back online');
          if(done)done(null);
          renderPhotos(); renderMenuEditor(); renderRead();
        }
      }).catch(function(){
        photos.push({id:'local-'+Date.now(),kind:kind,caption:caption||'',menu_item_id:menuItemId||'',data_url:dataUrl,localOnly:true});
        persistLocal(); setSaveState('Saved on this phone ✓ (will sync later)');
        toast('Photo saved on this phone ✓ — it will sync when back online');
        if(done)done(null);
        renderPhotos(); renderMenuEditor(); renderRead();
      });
  });
}
function renderPhotos(){
  var el=$('#photos'); if(!el) return;
  var myPhotos=photos.filter(function(p){return p.kind==='photo'});
  var html='<h2>📸 My Photos &amp; Menu</h2>'+
    '<img src="assets/scene-menu-board.webp" alt="Porsha\u2019s menu board" loading="lazy">'+
    '<p>Your pictures of the food you cook, your truck, your dishes — upload them here and they show up on your website too. Pick a colour in Picks, upload a dish here, and watch your website change.</p>'+
    '<div class="card pink"><h3>Upload a photo</h3>'+
    '<p><input type="file" id="photo-file" accept="image/*" style="width:100%;padding:10px;border:2px solid #111;border-radius:12px;background:#fff"></p>'+
    '<p><input id="photo-caption" placeholder="What is in this photo? (like: My oxtail plate)" style="width:100%;padding:10px;border:2px solid #111;border-radius:12px"></p>'+
    '<p><button type="button" class="btn" id="photo-upload">📸 Upload this photo</button> <span id="photo-status"></span></p>'+
    '<p class="pv-hint">Photos save with Lakeema too — not just on this phone — so Pope and Ms GCP can see them.</p></div>';
  html+='<h3>My photos ('+myPhotos.length+')</h3>';
  if(!myPhotos.length) html+='<p>No photos yet — upload your first one above. A plate of your best dish is a perfect start.</p>';
  else{
    html+='<div class="photo-grid">'+myPhotos.map(function(p){
      return '<div class="photo-card"><img src="'+photoURL(p)+'" alt="'+esc(p.caption||'My photo')+'" loading="lazy">'+
        '<p>'+esc(p.caption||'My photo')+(p.localOnly?' <em>(on this phone — syncing…)</em>':'')+'</p>'+
        '<button type="button" class="btn dark" data-photo-del="'+esc(p.id)+'" style="padding:4px 12px;font-size:16px">Remove</button></div>';
    }).join('')+'</div>';
  }
  html+='<h3>My menu dishes</h3>';
  if(!menuItems.length) html+='<p>No dishes on your menu yet — <a href="#questions" data-scroll="ch2">build your menu in Chapter 2</a>, then come back and add a photo to each dish.</p>';
  else{
    html+=menuItems.map(function(m){
      var ph='';
      if(m.photoUrl) ph='<img src="'+esc(m.photoUrl)+'" alt="'+esc(m.name)+'" loading="lazy" style="max-width:220px;margin-bottom:8px">';
      else if(m.photo) ph='<img src="'+API+'/api/photo/'+encodeURIComponent(m.photo)+'" alt="'+esc(m.name)+'" loading="lazy" style="max-width:220px;margin-bottom:8px">';
      return '<div class="menu-item">'+ph+'<strong>'+esc(m.name)+'</strong> — '+esc(m.price)+(m.desc?'<br>'+esc(m.desc):'')+
        '<br><label class="btn" style="display:inline-block;padding:6px 14px;font-size:17px;margin-top:6px">📸 '+(ph?'Change photo':'Add a photo')+'<input type="file" data-menu-photo-input="'+esc(m.id)+'" accept="image/*" style="display:none"></label>'+
        ' <button type="button" class="btn dark" data-menu-del="'+m.id+'" style="padding:4px 12px;font-size:16px">Remove dish</button></div>';
    }).join('');
  }
  html+='<div class="card gold"><h3>🌐 See your website being built</h3><p>Every pick you make and every photo you upload builds your real website — colours, font, logo, dishes, truck, sign. Open it and watch it change as you pick.</p><p><a class="btn" href="my-website.html?v='+encodeURIComponent(visitor)+'" style="display:inline-block;text-decoration:none;padding:10px 20px">🌐 Open my website →</a></p></div>';
  el.innerHTML=html;
}
document.addEventListener('change',function(e){
  var t=e.target;
  if(t && t.matches && t.matches('[data-menu-photo-input]')){
    var id=t.getAttribute('data-menu-photo-input');
    var file=t.files && t.files[0];
    if(!file) return;
    var item=null; menuItems.forEach(function(m){if(m.id===id) item=m});
    if(!item) return;
    toast('Uploading photo…');
    uploadPhoto(file,'menu',item.name,id,function(p){
      if(p){ item.photo=p.id; item.photoUrl=photoURL(p); postAnswer('portia_menu_items',JSON.stringify(menuItems),'menu'); persistLocal(); renderMenuEditor(); renderRead(); }
    });
  }
});
document.addEventListener('click',function(e){
  if(e.target && e.target.id==='photo-upload'){
    var f=$('#photo-file'); var file=f && f.files && f.files[0];
    var cap=($('#photo-caption')||{}).value || '';
    if(!file){toast('Pick a photo first'); return}
    var st=$('#photo-status'); if(st) st.textContent='Uploading…';
    uploadPhoto(file,'photo',cap.trim(),'',function(p){
      if(st) st.textContent=p?'Saved ✓':'Saved on this phone ✓';
      if(f) f.value=''; var c=$('#photo-caption'); if(c) c.value='';
    });
    return;
  }
  var del=e.target.closest && e.target.closest('[data-photo-del]');
  if(del){
    var id=del.getAttribute('data-photo-del');
    photos=photos.filter(function(p){return p.id!==id});
    menuItems.forEach(function(m){if(m.photo===id){delete m.photo; delete m.photoUrl}});
    persistLocal();
    fetch(API+'/api/photos?id='+encodeURIComponent(id)+'&visitor_id='+encodeURIComponent(visitor),{method:'DELETE'}).catch(function(){});
    postAnswer('portia_menu_items',JSON.stringify(menuItems),'menu');
    renderPhotos(); renderMenuEditor(); renderRead(); toast('Photo removed');
    return;
  }
});

/* ---------- logos ---------- */
var logoShown=6;
function logoGalleryHTML(sheets){
  var list=sheets||B.logoSheets;
  var total=B.logoSheets.length;
  return list.map(function(s){
    return '<div class="card"><h3>Sheet '+s.sheet+' of '+total+'</h3><div class="sheet">'+
      s.logos.map(function(name,i){
        var src='assets/logo-sheet-'+s.sheet+'.webp';
        return '<button type="button" data-logo-sheet="'+s.sheet+'" data-logo-idx="'+i+'" data-cap="Sheet '+s.sheet+' \u2014 '+esc(name)+'"><img src="'+esc(src)+'" alt="'+esc(name)+'" loading="lazy"><span>'+esc(name)+'</span></button>';
      }).join('')+'</div>'+
      '<p><button type="button" class="btn share-btn" data-share-text="I love logo sheet '+s.sheet+' ('+esc(s.logos.join(', '))+') for Porsha\u2019s Pots and Pans Catering!">↗ Share this logo sheet</button></p></div>';
  }).join('');
}
function renderLogos(){
  var totalLogos=B.logoSheets.length*4;
  var shown=B.logoSheets.slice(0,logoShown);
  var html='<h2>Full Logo Gallery \u2014 '+totalLogos+' logos</h2><p>Every sheet is tappable \u2014 tap a logo to zoom right in on that one logo, close up. Pick your favourites in Chapter 6.</p><div id="logo-gallery-list">'+logoGalleryHTML(shown)+'</div>';
  if(logoShown<B.logoSheets.length) html+='<p style="text-align:center"><button type="button" class="btn" id="logos-more">Show more sheets ('+logoShown+' of '+B.logoSheets.length+' shown) ↓</button></p>';
  else html+='<p style="text-align:center">That\u2019s all '+B.logoSheets.length+' sheets \u2014 '+totalLogos+' logos! 🎉</p>';
  $('#logos').innerHTML=html;
  var ch6=$('#logo-gallery-ch6');
  if(ch6) ch6.innerHTML=logoGalleryHTML(B.logoSheets.slice(0,6))+'<p><a class="btn" href="#logos" style="display:inline-block;text-decoration:none;padding:10px 20px">See all '+totalLogos+' logos →</a></p>';
  var more=$('#logos-more');
  if(more) more.addEventListener('click',function(){
    var from=logoShown;
    logoShown=Math.min(B.logoSheets.length,logoShown+6);
    var list=$('#logo-gallery-list');
    if(list) list.insertAdjacentHTML('beforeend', logoGalleryHTML(B.logoSheets.slice(from,logoShown)));
    if(logoShown>=B.logoSheets.length){more.parentElement.innerHTML='<p style="text-align:center">That\u2019s all '+B.logoSheets.length+' sheets \u2014 '+totalLogos+' logos! 🎉</p>'}
    else more.textContent='Show more sheets ('+logoShown+' of '+B.logoSheets.length+' shown) ↓';
  });
}

/* ---------- sample websites ---------- */
function renderSites(){
  var html='<h2>Porsha&rsquo;s Home on the Internet — '+B.sampleSites.length+' sample websites</h2><p>Each one is a whole different feel, with a full sample menu and starter prices. Pick the one you love — or a mix.</p>';
  B.sampleSites.forEach(function(s){
    html+='<div class="card"><h3>No. '+s.n+' — '+esc(s.name)+'</h3>';
    if(s.image) html+='<img class="site-img" src="'+esc(s.image)+'" alt="'+esc(s.name)+'" loading="lazy">';
    html+='<p><em>'+esc(s.tag)+'</em></p>';
    (s.menu||[]).forEach(function(sec){
      html+='<h4>'+esc(sec.section)+'</h4>';
      html+=sec.items.map(function(it){return '<p>• '+esc(it.name)+' — <strong>'+esc(it.price)+'</strong></p>'}).join('');
    });
    if(s.note) html+='<p><em>'+esc(s.note)+'</em></p>';
    html+='<p><button type="button" class="btn share-btn" data-share-text="I love the '+esc(s.name)+' sample website (No. '+s.n+') for Porsha\u2019s Pots and Pans Catering!">↗ Share this website</button></p>';
    html+='</div>';
  });
  var pk=B.picks.sampleSite;
  html+='<div class="card gold"><h3>Which website do you pick?</h3><div class="chips">'+
    pk.options.map(function(o){
      var on=getVal(pk.key)===o;
      return '<button type="button" class="chip'+(on?' on':'')+'" data-pick="'+esc(pk.key)+'" data-val="'+esc(o)+'">'+esc(o)+'</button>';
    }).join('')+'</div></div>';
  $('#sites').innerHTML=html;
}

/* ---------- This or That picks ---------- */
function pickGroupHTML(title, sub, cfg, isMulti, extraHTML, shareItems){
  var cur = isMulti ? (getObj(cfg.key)||[]) : getVal(cfg.key);
  var isFontGroup = cfg.key===(B.picks.fonts&&B.picks.fonts.key);
  var isPaletteGroup = cfg.key===(B.picks.palettes&&B.picks.palettes.key);
  var html='<div class="card"><h3>'+esc(title)+'</h3>'+(sub?'<p>'+esc(sub)+'</p>':'')+(extraHTML||'')+'<div class="chips">';
  cfg.options.forEach(function(o){
    var label = (typeof o==='object') ? o.name+' — '+o.price : o;
    var val = (typeof o==='object') ? o.name : o;
    var on = isMulti ? (cur.indexOf(val)>=0) : (cur===val);
    var chipStyle='', chipLabel=esc(label);
    if(isFontGroup) chipStyle=' style="font-family:'+fontOf(val)+';font-weight:'+(FONT_WEIGHTS[val]||'700')+'"';
    if(isPaletteGroup){var pc=paletteOf(val);chipLabel='<span class="swatch" style="background:'+pc.bg+'"></span>'+esc(label)}
    html+='<button type="button" class="chip'+(on?' on':'')+'" data-pick="'+esc(cfg.key)+'" data-val="'+esc(val)+'" data-multi="'+(isMulti?'1':'0')+'"'+chipStyle+'>'+chipLabel+'</button>';
    if(shareItems) html+='<button type="button" class="btn share-btn" data-share-text="I love the '+esc(val)+(typeof o==='object'?' ('+esc(o.price)+')':'')+' from Porsha\u2019s Pots and Pans Catering!">↗ Share</button>';
  });
  html+='</div></div>';
  return html;
}
function renderPicks(){
  var P=B.picks;
  var html='<h2>This or That — Porsha Picks</h2><img src="assets/scene-picks.webp" alt="Porsha picking her favourites" loading="lazy"><p>Tap what you like. You can pick more than one where it says so. Everything you pick saves.</p><div id="live-preview-full"></div>';
  html+=pickGroupHTML('Pick your font','The lettering for your logo, your menu, your truck.',P.fonts,false);
  html+=pickGroupHTML('Pick your colours','Your brand colours — everywhere.',P.palettes,false);
  html+=pickGroupHTML('Pick your truck wrap','How the truck looks rolling down the street.',P.trucks,false,
    '<div class="grid">'+imgBtn('assets/truck-sheet-1.webp','Truck wrap sheet 1','Truck wrap sheet 1')+imgBtn('assets/truck-sheet-2.webp','Truck wrap sheet 2','Truck wrap sheet 2')+'</div>');
  html+=pickGroupHTML('Pick your storefront sign','The sign over the door.',P.signs,false,
    '<div class="grid">'+imgBtn('assets/sign-sheet-1.webp','Storefront sign sheet 1','Storefront sign sheet 1')+imgBtn('assets/sign-sheet-2.webp','Storefront sign sheet 2','Storefront sign sheet 2')+'</div>');
  html+=pickGroupHTML('Pick your plate style','How the food looks when it goes out.',P.plates,false);
  html+=pickGroupHTML('Pick your dishes','Tap every dish that belongs on a Porsha menu. (Pick as many as you like.)',P.dishes,true,'',true);
  html+=pickGroupHTML('Pick your tagline','The words under your name.',P.taglines,false);
  html+=pickGroupHTML('Pick your heritage touches','The pieces of your culture and your people that live in the brand. (Pick as many as you like.)',P.heritage,true);
  html+='<div class="card purple"><h3>More brand ideas</h3><p>Tap the ones you want to try one day:</p><div class="chips">'+
    P.brandIdeas.map(function(b){
      var cur=getObj('portia_brand_ideas')||[];
      var on=cur.indexOf(b)>=0;
      return '<button type="button" class="chip'+(on?' on':'')+'" data-pick="portia_brand_ideas" data-val="'+esc(b)+'" data-multi="1">'+esc(b)+'</button>';
    }).join('')+'</div></div>';
  $('#picks').innerHTML=html;
  renderPreview();
}
document.addEventListener('click',function(e){
  var p=e.target.closest('[data-pick]');
  if(!p) return;
  var key=p.getAttribute('data-pick'), val=p.getAttribute('data-val'), multi=p.getAttribute('data-multi')==='1';
  pulse(p);
  if(multi){
    var cur=getObj(key)||[];
    var i=cur.indexOf(val);
    if(i>=0){cur.splice(i,1);p.classList.remove('on');toast('Removed: '+val)}
    else{cur.push(val);p.classList.add('on');toast('Picked: '+val+' ✓')}
    saveComplex(key,cur,'pick');
  }else{
    var siblings=p.parentElement.querySelectorAll('[data-pick="'+key+'"]');
    siblings.forEach(function(s){s.classList.remove('on')});
    p.classList.add('on');
    toast('Picked: '+val+' ✓');
    save(key,val,'pick');
  }
});

/* ---------- Playtime: 14 play games ---------- */
function gameShell(g, inner){
  return '<div class="game" id="game-'+esc(g.key)+'"><h3>'+esc(g.name)+'</h3>'+inner+'</div>';
}
function chipRow(key, options, cur, multi){
  return '<div class="chips">'+options.map(function(o){
    var on = multi ? (cur&&cur.indexOf(o)>=0) : (cur===o);
    return '<button type="button" class="chip'+(on?' on':'')+'" data-gpick="'+esc(key)+'" data-val="'+esc(o)+'" data-multi="'+(multi?'1':'0')+'">'+esc(o)+'</button>';
  }).join('')+'</div>';
}
function quizResultHtml(g){
  var d=g.data, counts={}, i, qk, v, style;
  for(i=0;i<d.questions.length;i++){
    qk=g.key+'_q'+(i+1); v=getVal(qk);
    if(!v) return 'Answer all four questions to see your truck style.';
    style=null;
    d.questions[i].options.forEach(function(o){if(o.text===v) style=o.style});
    if(!style) return '';
    counts[style]=(counts[style]||0)+1;
  }
  var best=null, bestN=0;
  d.styles.forEach(function(s){if((counts[s]||0)>bestN){bestN=counts[s];best=s}});
  if(!best) return '';
  return 'Your truck style: <strong>'+esc(best)+'</strong><br>'+esc(d.results[best]||'');
}
function moodResultHtml(g){
  var d=g.data, m=getVal(g.key);
  if(!m||!d.replies||!d.replies[m]) return '';
  var r=d.replies[m];
  return 'Lakeema says: <strong>'+esc(r.reply)+'</strong><br>Speak this one today: <em>'+esc(r.speakIt)+'</em>';
}
function updateMoodResult(){
  var g=B.games.play.find(function(x){return x.kind==='mood-picker'}); if(!g) return;
  var el=document.getElementById('mood-result-'+g.key); if(!el) return;
  el.innerHTML=moodResultHtml(g);
}
function updateQuizResult(){
  var g=B.games.play.find(function(x){return x.kind==='quiz'}); if(!g) return;
  var el=document.getElementById('quiz-result-'+g.key); if(!el) return;
  el.innerHTML=quizResultHtml(g);
  var d=g.data, counts={}, done=true, i, qk, v, style;
  for(i=0;i<d.questions.length;i++){
    qk=g.key+'_q'+(i+1); v=getVal(qk);
    if(!v){done=false;break}
    style=null;
    d.questions[i].options.forEach(function(o){if(o.text===v) style=o.style});
    if(style) counts[style]=(counts[style]||0)+1;
  }
  if(done){
    var best=null, bestN=0;
    d.styles.forEach(function(s){if((counts[s]||0)>bestN){bestN=counts[s];best=s}});
    if(best) save(g.key,best,'game');
  }
}
function renderGames(){
  var html='<h2>Playtime — '+(B.games.play.length+B.games.arcade.length)+' games</h2><p>Play, pick, and have fun while you fill it out. Every game result saves as one of your picks.</p>';
  B.games.play.forEach(function(g){
    var d=g.data, inner='';
    if(g.kind==='plate-builder'){
      var cur=getObj(g.key)||{};
      inner='<p>Pick one from each group to build your dream plate:</p>';
      d.groups.forEach(function(gr){
        inner+='<h4>'+esc(gr.name)+'</h4>'+chipRow(g.key+'::'+gr.name, gr.items, cur[gr.name]||'', false);
      });
      inner+='<p id="plate-summary-'+g.key+'">'+plateSummaryHTML()+'</p>';
    }
    else if(g.kind==='wheel'){
      inner='<div class="wheel" id="wheel-'+g.key+'"></div><p style="text-align:center"><button type="button" class="btn gold" id="spin-'+g.key+'">🎡 Spin the Specials Wheel</button></p><p id="wheel-result-'+g.key+'" style="text-align:center;font-size:24px">'+(getVal(g.key)?'Your special: <strong>'+esc(getVal(g.key))+'</strong>':'')+'</p>';
    }
    else if(g.kind==='mood-picker'){
      inner='<p>How are you feeling today, Porsha?</p>'+chipRow(g.key, d.moods, getVal(g.key), false)+'<p id="mood-result-'+g.key+'" style="font-size:22px">'+moodResultHtml(g)+'</p>';
    }
    else if(g.kind==='logo-mixer'){
      var cur2=getObj(g.key)||{};
      inner='<p>Mix a logo: pick a symbol, a colour, and a font.</p><h4>Symbol</h4>'+chipRow(g.key+'::symbol', d.symbols, cur2.symbol||'', false)+
        '<h4>Colour</h4>'+chipRow(g.key+'::color', d.colors, cur2.color||'', false)+
        '<h4>Font</h4>'+chipRow(g.key+'::font', d.fonts, cur2.font||'', false)+
        '<p id="mixer-preview-'+g.key+'">'+mixerPreviewHTML()+'</p>';
    }
    else if(g.kind==='flip-cards'){
      var claimed=getObj(g.key)||[];
      inner='<p>Tap a card to flip it. Tap the ♥ to claim it for your menu.</p><div class="flip-grid">'+
        d.cards.map(function(c,i){
          var on=claimed.indexOf(c)>=0;
          return '<div class="flip-card" data-flip="'+i+'" data-card="'+esc(c)+'">?</div>';
        }).join('')+'</div><p>Claimed: '+(claimed.length?claimed.map(esc).join(', '):'none yet')+'</p>';
    }
    else if(g.kind==='quiz'){
      inner='<p>Pick one answer for each question — your truck style appears when all four are answered:</p>';
      d.questions.forEach(function(qq,i){
        var qk=g.key+'_q'+(i+1);
        inner+='<div class="q"><label><strong>'+esc(qq.q)+'</strong></label>'+chipRow(qk, qq.options.map(function(o){return o.text}), getVal(qk)||'', false)+'</div>';
      });
      inner+='<p id="quiz-result-'+g.key+'" style="font-size:22px">'+quizResultHtml(g)+'</p>';
    }
    else if(g.kind==='memory'){
      inner='<p>Find the 6 matching pairs. Fewest flips wins!</p><div class="mem-grid" id="mem-'+g.key+'"></div><p id="mem-status-'+g.key+'">'+(function(){var w=getObj(g.key);return w&&w.won?esc(w.line||('Best so far: '+w.flips+' flips ✓')):'Flips: 0'})()+'</p><p><button type="button" class="btn" id="mem-reset-'+g.key+'">Shuffle &amp; play again</button></p>';
    }
    else if(g.kind==='scratch'){
      var sc=getObj(g.key)||{};
      inner='<p>Tap a ticket to scratch it off and reveal your blessing. Tap the ♥ to keep one.</p>'+
        d.blessings.map(function(b,i){
          var open=sc.revealed&&sc.revealed.indexOf(i)>=0, kept=sc.kept===i;
          return '<div class="ticket'+(open?' open':'')+'" data-ticket="'+i+'">'+(open?esc(b):'✨ Scratch me — golden ticket '+(i+1))+(open?' <button type="button" class="btn" data-keep-blessing="'+i+'">'+(kept?'♥ Kept!':'♡ Keep this one')+'</button>':'')+'</div>';
        }).join('');
    }
    else if(g.kind==='would-you-rather'){
      var wyr=getObj(g.key)||{};
      inner='<p>Pick one from each pair:</p>';
      d.rounds.forEach(function(r,i){
        inner+='<div class="q"><strong>Round '+(i+1)+'</strong><div class="chips">'+
          '<button type="button" class="chip'+(wyr[i]==='a'?' on':'')+'" data-wyr="'+i+'" data-side="a">'+esc(r.a)+'</button>'+
          '<button type="button" class="chip'+(wyr[i]==='b'?' on':'')+'" data-wyr="'+i+'" data-side="b">'+esc(r.b)+'</button></div></div>';
      });
    }
    else if(g.kind==='designer'){
      var cur3=getObj(g.key)||{};
      inner='<p>Design your dream truck — pick one of each:</p>'+
        '<h4>Wrap</h4>'+chipRow(g.key+'::wrap', d.wraps, cur3.wrap||'', false)+
        '<h4>Sign</h4>'+chipRow(g.key+'::sign', d.signs, cur3.sign||'', false)+
        '<h4>Serving window</h4>'+chipRow(g.key+'::window', d.windows, cur3.window||'', false)+
        '<h4>Music</h4>'+chipRow(g.key+'::music', d.music, cur3.music||'', false)+
        '<p id="designer-summary-'+g.key+'">'+designerSummaryHTML()+'</p>';
    }
    else if(g.kind==='price-it'){
      var cur4=getObj(g.key)||{};
      inner='<p>What would YOU charge? Tap a price for each dish:</p>';
      d.dishes.forEach(function(dish){
        inner+='<h4>'+esc(dish.name)+'</h4>'+chipRow(g.key+'::'+dish.name, dish.options, cur4[dish.name]||'', false);
      });
      inner+='<p id="price-summary-'+g.key+'">'+priceSummaryHTML()+'</p>';
    }
    else if(g.kind==='fortune'){
      inner='<p>Shake the magic pot and see what it says:</p><p style="text-align:center"><button type="button" class="btn gold" id="shake-'+g.key+'" style="font-size:44px;padding:10px 26px">🫕 Shake!</button></p><p id="fortune-result-'+g.key+'" style="text-align:center;font-size:24px">'+(getVal(g.key)?'Your fortune: <strong>'+esc(getVal(g.key))+'</strong>':'')+'</p>';
    }
    else if(g.kind==='playlist'){
      var pl=getObj(g.key)||[];
      inner='<p>Tap every vibe that belongs on Porsha&rsquo;s kitchen playlist:</p>'+chipRow(g.key, d.vibes, pl, true);
    }
    else if(g.kind==='coloring'){
      var col=getObj(g.key)||{};
      inner='<p>Tap a colour, then tap a part of the pot to paint it:</p>'+
        '<div class="chips" id="paint-palette-'+g.key+'">'+d.colors.map(function(c){
          return '<button type="button" class="chip" data-paint-color="'+esc(c)+'"><span class="swatch" style="background:'+colorHex(c)+'"></span>'+esc(c)+'</button>';
        }).join('')+'</div>'+
        '<svg class="pot-svg" viewBox="0 0 300 220" id="pot-svg-'+g.key+'">'+
        '<ellipse cx="150" cy="200" rx="110" ry="12" fill="#111" opacity="0.15"/>'+
        '<g data-part="lid"><path d="M70 70 Q150 20 230 70 L230 82 Q150 55 70 82 Z" fill="'+(col.lid?colorHex(col.lid):'#ccc')+'" stroke="#111" stroke-width="4"/><circle cx="150" cy="42" r="12" fill="'+(col.lid?colorHex(col.lid):'#ccc')+'" stroke="#111" stroke-width="4"/></g>'+
        '<g data-part="pot body"><path d="M60 80 L240 80 L225 185 Q150 200 75 185 Z" fill="'+(col['pot body']?colorHex(col['pot body']):'#ffd6ea')+'" stroke="#111" stroke-width="4"/></g>'+
        '<g data-part="heart"><path d="M150 165 C120 140 105 118 122 105 C134 96 150 106 150 118 C150 106 166 96 178 105 C195 118 180 140 150 165 Z" fill="'+(col.heart?colorHex(col.heart):'#ff5da2')+'" stroke="#111" stroke-width="4"/></g>'+
        '<text x="150" y="150" text-anchor="middle" font-size="15" font-weight="800" fill="#111">PORSHA</text></svg>'+
        '<p id="paint-status-'+g.key+'">'+(col['pot body']||col.lid||col.heart?'Your painted pot saves as you go.':'')+'</p>';
    }
    html+=gameShell(g, inner);
  });
  /* arcade games */
  B.games.arcade.forEach(function(g){
    var d=g.data, inner='';
    if(g.kind==='catch'){
      inner='<p>Slide the pot left and right (drag or move your finger) and catch the falling dishes. 30 seconds!</p>'+
        '<div id="catch-field"><div id="catch-pot">🍲</div></div>'+
        '<p class="score">Score: <span id="catch-score">0</span> · Time: <span id="catch-time">30</span>s</p>'+
        '<p><button type="button" class="btn" id="catch-start">▶ Start Catch the Flavor</button></p>'+
        '<p id="catch-best">'+(function(){var b=getObj(g.key);return b&&b.score!=null?('Your best: '+b.score+' dishes caught ✓'):'No score yet — play!';}())+'</p>';
    }
    else if(g.kind==='whack'){
      inner='<p>Dishes pop out of the pots every 780ms. Tap them fast! 30 seconds.</p><div class="whack-grid" id="whack-grid">'+
        Array.from({length:9},function(_,i){return '<div class="whack-pot" data-whack="'+i+'">🍲</div>'}).join('')+'</div>'+
        '<p class="score">Score: <span id="whack-score">0</span> · Time: <span id="whack-time">30</span>s</p>'+
        '<p><button type="button" class="btn" id="whack-start">▶ Start Whack-a-Dish</button></p>'+
        '<p id="whack-best">'+(function(){var b=getObj(g.key);return b&&b.score!=null?('Your best: '+b.score+' dishes whacked ✓'):'No score yet — play!';}())+'</p>';
    }
    else if(g.kind==='stack'){
      inner='<p>Tap DROP when the sliding layer is lined up. Stack 8 layers for the championship plate — if a layer sticks out more than 20, it topples!</p>'+
        '<div id="stack-field"></div>'+
        '<p class="score">Layers: <span id="stack-layers">0</span> / 8</p>'+
        '<p><button type="button" class="btn" id="stack-start">▶ Start Stack Attack</button> <button type="button" class="btn gold" id="stack-drop">⬇ DROP</button></p>'+
        '<p id="stack-best">'+(function(){var b=getObj(g.key);return b&&b.layers!=null?('Your best stack: '+b.layers+' layers'+(b.layers>=8?' — CHAMPIONSHIP PLATE! 🏆':'')):'No stack yet — play!';}())+'</p>';
    }
    else if(g.kind==='bubble-pop'){
      inner='<p>Pop the brand bubbles before they float away! 30 seconds.</p><div id="bubble-field"></div>'+
        '<p class="score">Popped: <span id="bubble-score">0</span> · Time: <span id="bubble-time">30</span>s</p>'+
        '<p><button type="button" class="btn" id="bubble-start">▶ Start Bubble Pop Rush</button></p>'+
        '<p id="bubble-best">'+(function(){var b=getObj(g.key);return b&&b.score!=null?('Your best: '+b.score+' bubbles popped ✓'):'No score yet — play!';}())+'</p>';
    }
    html+=gameShell(g, inner);
  });
  $('#playtime').innerHTML=html;
  initMemory(); initArcade(); updateQuizResult();
}
function colorHex(name){
  var map={'Bubblegum Pink':'#ff5da2','Kente Gold':'#f5b301','Royal Purple':'#7b2fbe','Heritage Green':'#2e7d4f','Midnight Black':'#111111','Cream':'#fff3d6','Memphis Teal':'#2a9d8f','Sunset Orange':'#ff7a2f'};
  return map[name]||'#ff5da2';
}
/* game pick chips: single + composite keys */
document.addEventListener('click',function(e){
  var p=e.target.closest('[data-gpick]');
  if(p){
    var key=p.getAttribute('data-gpick'), val=p.getAttribute('data-val'), multi=p.getAttribute('data-multi')==='1';
    pulse(p);
    if(key.indexOf('::')>=0){
      var parts=key.split('::'), base=parts[0], field=parts[1];
      var cur=getObj(base)||{};
      if(multi){
        cur[field]=cur[field]||[];
        var i=cur[field].indexOf(val);
        if(i>=0){cur[field].splice(i,1);p.classList.remove('on');toast('Removed: '+val)}else{cur[field].push(val);p.classList.add('on');toast('Picked: '+val+' ✓')}
      }else{
        var sib=p.parentElement.querySelectorAll('[data-gpick="'+key+'"]');
        sib.forEach(function(s){s.classList.remove('on')});
        p.classList.add('on'); cur[field]=val;
        toast('Picked: '+val+' ✓');
      }
      saveComplex(base,cur,'game');
      updateGameSummaries(base);
      return;
    }
    if(multi){
      var arr=getObj(key)||[];
      var j=arr.indexOf(val);
      if(j>=0){arr.splice(j,1);p.classList.remove('on');toast('Removed: '+val)}else{arr.push(val);p.classList.add('on');toast('Picked: '+val+' ✓')}
      saveComplex(key,arr,'game');
    }else{
      var sib2=p.parentElement.querySelectorAll('[data-gpick="'+key+'"]');
      sib2.forEach(function(s){s.classList.remove('on')});
      p.classList.add('on');
      toast('Picked: '+val+' ✓');
      save(key,val,'game');
      if(key.indexOf('portia_truck_quiz_q')===0) updateQuizResult();
      if(key==='portia_mood_today') updateMoodResult();
    }
    return;
  }
  var w=e.target.closest('[data-wyr]');
  if(w){
    var gi='portia_would_you_rather';
    var cur3=getObj(gi)||{};
    cur3[w.getAttribute('data-wyr')]=w.getAttribute('data-side');
    w.parentElement.querySelectorAll('.chip').forEach(function(s){s.classList.remove('on')});
    w.classList.add('on');
    saveComplex(gi,cur3,'game');
    return;
  }
  var f=e.target.closest('[data-flip]');
  if(f){
    var card=f.getAttribute('data-card');
    if(f.classList.contains('open')){
      var claimed=getObj('portia_surprise_picks')||[];
      var ci=claimed.indexOf(card);
      if(ci>=0){claimed.splice(ci,1); toast('Took it off your list')}
      else{claimed.push(card); toast('♥ Claimed for your menu!')}
      saveComplex('portia_surprise_picks',claimed,'game');
      f.innerHTML=esc(card)+(claimed.indexOf(card)>=0?' ♥':'')+'<br><small>tap again to un-claim</small>';
      return;
    }
    f.classList.add('open');
    f.innerHTML=esc(card)+'<br><small>tap again to ♥ claim it</small>';
    return;
  }
  var t=e.target.closest('[data-ticket]');
  if(t && !e.target.closest('[data-keep-blessing]')){
    var idx=parseInt(t.getAttribute('data-ticket'),10);
    var sc=getObj('portia_scratch_blessing')||{};
    sc.revealed=sc.revealed||[];
    if(sc.revealed.indexOf(idx)<0){sc.revealed.push(idx); saveComplex('portia_scratch_blessing',sc,'game')}
    var blessings=B.games.play.find(function(g){return g.kind==='scratch'}).data.blessings;
    t.classList.add('open');
    t.innerHTML=esc(blessings[idx])+' <button type="button" class="btn" data-keep-blessing="'+idx+'">'+(sc.kept===idx?'♥ Kept!':'♡ Keep this one')+'</button>';
    return;
  }
  var kb=e.target.closest('[data-keep-blessing]');
  if(kb){
    var ki=parseInt(kb.getAttribute('data-keep-blessing'),10);
    var sc2=getObj('portia_scratch_blessing')||{};
    sc2.kept=ki; saveComplex('portia_scratch_blessing',sc2,'game');
    kb.textContent='♥ Kept!'; toast('Blessing kept ♥');
    return;
  }
  if(e.target.id && e.target.id.indexOf('spin-')===0){
    var gk=e.target.id.replace('spin-','');
    var wheel=$('#wheel-'+gk);
    var specials=B.games.play.find(function(g){return g.key===gk}).data.specials;
    var pick=specials[Math.floor(Math.random()*specials.length)];
    var deg=1440+Math.floor(Math.random()*360);
    wheel.classList.add('spin');
    wheel.style.transform='rotate('+deg+'deg)';
    setTimeout(function(){
      save(gk,pick,'game');
      var allAff=[]; B.affirmations.groups.forEach(function(gr){gr.lines.forEach(function(l){allAff.push(l)})});
      var word=allAff[Math.floor(Math.random()*allAff.length)];
      $('#wheel-result-'+gk).innerHTML='Your special: <strong>'+esc(pick)+'</strong> 🎉<br>And a word to carry with it: “'+esc(word)+'”';
      toast('Special saved: '+pick);
    },2400);
    return;
  }
  if(e.target.id && e.target.id.indexOf('shake-')===0){
    var fk=e.target.id.replace('shake-','');
    var fortunes=B.games.play.find(function(g){return g.key===fk}).data.fortunes;
    var f=fortunes[Math.floor(Math.random()*fortunes.length)];
    save(fk,f,'game');
    $('#fortune-result-'+fk).innerHTML='Your fortune: <strong>'+esc(f)+'</strong> ✨';
    return;
  }
  var pc=e.target.closest('[data-paint-color]');
  if(pc){
    $$('#playtime [data-paint-color]').forEach(function(b){b.classList.remove('on')});
    pc.classList.add('on');
    window._paintColor=pc.getAttribute('data-paint-color');
    toast('Now tap a part of the pot to paint it '+window._paintColor);
    return;
  }
  var part=e.target.closest('#playtime [data-part]');
  if(part){
    if(!window._paintColor){toast('Pick a colour first, then tap the pot');return}
    var key2='portia_color_the_pot';
    var cur4=getObj(key2)||{};
    cur4[part.getAttribute('data-part')]=window._paintColor;
    saveComplex(key2,cur4,'game');
    part.setAttribute('fill',colorHex(window._paintColor));
    var st=$('#paint-status-'+key2); if(st) st.textContent='Your painted pot saves as you go. 🎨';
    return;
  }
});
/* memory match */
var memState=null;
function initMemory(){
  var g=B.games.play.find(function(x){return x.kind==='memory'}); if(!g) return;
  var grid=$('#mem-'+g.key); if(!grid) return;
  var cards=[];
  g.data.cards.forEach(function(c){cards.push(c);cards.push(c)});
  cards.sort(function(){return Math.random()-0.5});
  memState={cards:cards,flipped:[],matched:[],flips:0,lock:false};
  grid.innerHTML=cards.map(function(c,i){return '<div class="mem-card" data-mem="'+i+'">?</div>'}).join('');
  grid.addEventListener('click',function(e){
    var cell=e.target.closest('[data-mem]'); if(!cell||!memState||memState.lock) return;
    var i=parseInt(cell.getAttribute('data-mem'),10);
    if(memState.flipped.indexOf(i)>=0||memState.matched.indexOf(i)>=0) return;
    memState.flipped.push(i);
    cell.classList.add('flipped'); cell.textContent=memState.cards[i];
    if(memState.flipped.length===2){
      memState.flips++;
      var st=$('#mem-status-'+g.key); if(st) st.textContent='Flips: '+memState.flips;
      var a=memState.flipped[0], b=memState.flipped[1];
      if(memState.cards[a]===memState.cards[b]){
        memState.matched.push(a,b); memState.flipped=[];
        if(memState.matched.length===memState.cards.length){
          var best=getObj(g.key);
          if(!best||!best.won||memState.flips<best.flips) saveComplex(g.key,{won:true,flips:memState.flips,line:'Matched all 6 pairs in '+memState.flips+' flips — Memory Queen!'},'game');
          if(st) st.innerHTML='🎉 You matched them all in '+memState.flips+' flips, Porsha — Memory Queen!';
          toast('Memory Match — you win! 🎉');
        }
      }else{
        memState.lock=true;
        setTimeout(function(){
          [a,b].forEach(function(idx){
            var el=grid.querySelector('[data-mem="'+idx+'"]');
            if(el){el.classList.remove('flipped');el.textContent='?'}
          });
          memState.flipped=[]; memState.lock=false;
        },900);
      }
    }
  });
  var reset=$('#mem-reset-'+g.key);
  if(reset) reset.addEventListener('click',function(){initMemory()});
}

/* ---------- Arcade games (30-second timers) ---------- */
function initArcade(){
  /* Catch the Flavor */
  var cf=B.games.arcade.find(function(g){return g.kind==='catch'});
  if(cf){
    var field=$('#catch-field'), pot=$('#catch-pot'), startBtn=$('#catch-start');
    var potX=50, score=0, timeLeft=30, running=false, fallTimer=null, tickTimer=null;
    function movePot(clientX){
      var r=field.getBoundingClientRect();
      potX=Math.max(4,Math.min(96,(clientX-r.left)/r.width*100));
      pot.style.left=potX+'%';
    }
    field.addEventListener('pointermove',function(e){if(running)movePot(e.clientX)});
    field.addEventListener('pointerdown',function(e){if(running)movePot(e.clientX)});
    startBtn.addEventListener('click',function(){
      if(running)return;
      running=true; score=0; timeLeft=30;
      $('#catch-score').textContent='0'; $('#catch-time').textContent='30';
      field.querySelectorAll('.falling').forEach(function(n){n.remove()});
      tickTimer=setInterval(function(){
        timeLeft--;
        $('#catch-time').textContent=timeLeft;
        if(timeLeft<=0) endCatch();
      },1000);
      fallTimer=setInterval(function(){
        if(!running)return;
        var dish=cf.data.dishes[Math.floor(Math.random()*cf.data.dishes.length)];
        var el=document.createElement('div');
        el.className='falling'; el.textContent=dish;
        var x=5+Math.random()*80;
        el.style.left=x+'%'; el.style.top='-30px';
        field.appendChild(el);
        var y=-30;
        var drop=setInterval(function(){
          y+=3;
          el.style.top=y+'px';
          var potR=pot.getBoundingClientRect(), elR=el.getBoundingClientRect();
          if(y>field.clientHeight-60){
            clearInterval(drop);
            var caught=Math.abs(elR.left+elR.width/2-(potR.left+potR.width/2))<55;
            if(caught){score++; $('#catch-score').textContent=score; toast('Caught: '+dish+'!')}
            el.remove();
          }
        },30);
      },700);
    });
    function endCatch(){
      running=false; clearInterval(tickTimer); clearInterval(fallTimer);
      field.querySelectorAll('.falling').forEach(function(n){n.remove()});
      var best=getObj(cf.key);
      if(!best||score>(best.score||0)) saveComplex(cf.key,{score:score},'game');
      $('#catch-best').textContent='Time! You caught '+score+' dishes.'+(best&&score>(best.score||0)?' New best! 🎉':' Your best: '+Math.max(score,(best&&best.score)||0));
      toast('Catch the Flavor — '+score+' dishes!');
    }
  }
  /* Whack-a-Dish */
  var wh=B.games.arcade.find(function(g){return g.kind==='whack'});
  if(wh){
    var grid=$('#whack-grid'), wScore=0, wTime=30, wRunning=false, wPop=null, wTick=null, activePot=-1;
    $('#whack-start').addEventListener('click',function(){
      if(wRunning)return;
      wRunning=true; wScore=0; wTime=30;
      $('#whack-score').textContent='0'; $('#whack-time').textContent='30';
      wTick=setInterval(function(){wTime--; $('#whack-time').textContent=wTime; if(wTime<=0)endWhack()},1000);
      wPop=setInterval(function(){
        if(activePot>=0){var prev=grid.querySelector('[data-whack="'+activePot+'"]'); if(prev)prev.textContent='🍲'}
        activePot=Math.floor(Math.random()*9);
        var dish=wh.data.dishes[Math.floor(Math.random()*wh.data.dishes.length)];
        var cell=grid.querySelector('[data-whack="'+activePot+'"]');
        cell.textContent='🍽️ '+dish;
        setTimeout(function(){if(activePot>=0){var c=grid.querySelector('[data-whack="'+activePot+'"]'); if(c)c.textContent='🍲'}},wh.data.popEveryMs);
      },wh.data.popEveryMs);
    });
    grid.addEventListener('click',function(e){
      var cell=e.target.closest('[data-whack]'); if(!cell||!wRunning)return;
      var idx=parseInt(cell.getAttribute('data-whack'),10);
      if(idx===activePot&&cell.textContent.indexOf('🍽')===0){
        wScore++; $('#whack-score').textContent=wScore;
        cell.textContent='💥'; activePot=-1;
        setTimeout(function(){cell.textContent='🍲'},300);
      }
    });
    function endWhack(){
      wRunning=false; clearInterval(wTick); clearInterval(wPop);
      grid.querySelectorAll('.whack-pot').forEach(function(c){c.textContent='🍲'});
      var best=getObj(wh.key);
      if(!best||wScore>(best.score||0)) saveComplex(wh.key,{score:wScore},'game');
      $('#whack-best').textContent='Time! You whacked '+wScore+' dishes.'+(best&&wScore>(best.score||0)?' New best! 🎉':' Your best: '+Math.max(wScore,(best&&best.score)||0));
      toast('Whack-a-Dish — '+wScore+'!');
    }
  }
  /* Stack Attack */
  var st=B.games.arcade.find(function(g){return g.kind==='stack'});
  if(st){
    var sfield=$('#stack-field'), layers=0, offset=0, sRunning=false, sPos=0, sDir=1, sAnim=null, curLayer=null;
    function drawStack(){
      sfield.innerHTML='';
      for(var i=0;i<layers;i++){
        var d=document.createElement('div');
        d.className='stack-layer';
        d.style.bottom=(8+i*30)+'px';
        d.style.left='calc(50% - 70px + '+0+'px)';
        d.style.width='140px';
        sfield.appendChild(d);
      }
    }
    $('#stack-start').addEventListener('click',function(){
      if(sRunning)return;
      sRunning=true; layers=0; offset=0; sPos=-60; sDir=1;
      $('#stack-layers').textContent='0';
      drawStack(); spawnLayer();
    });
    function spawnLayer(){
      curLayer=document.createElement('div');
      curLayer.className='stack-layer';
      curLayer.style.top='10px';
      curLayer.style.width='140px';
      sfield.appendChild(curLayer);
      sAnim=setInterval(function(){
        sPos+=sDir*4;
        if(sPos>60){sPos=60;sDir=-1}
        if(sPos<-60){sPos=-60;sDir=1}
        curLayer.style.left='calc(50% - 70px + '+sPos+'px)';
      },30);
    }
    $('#stack-drop').addEventListener('click',function(){
      if(!sRunning||!curLayer)return;
      clearInterval(sAnim);
      offset+=sPos;
      if(Math.abs(offset)>st.data.toppleOffset){
        $('#stack-best').textContent='💥 It toppled at '+layers+' layers! Your best: '+Math.max(layers,(getObj(st.key)||{}).layers||0);
        toast('Toppled! '+layers+' layers.');
        var best=getObj(st.key);
        if(!best||layers>(best.layers||0)) saveComplex(st.key,{layers:layers},'game');
        sRunning=false; curLayer=null; return;
      }
      layers++;
      $('#stack-layers').textContent=layers;
      curLayer.style.top=''; curLayer.style.bottom=(8+(layers-1)*30)+'px';
      curLayer.style.left='calc(50% - 70px + '+offset+'px)';
      curLayer=null;
      if(layers>=st.data.championshipPlateLayers){
        sRunning=false;
        saveComplex(st.key,{layers:layers,champion:true},'game');
        $('#stack-best').textContent='🏆 CHAMPIONSHIP PLATE! 8 layers stacked!';
        toast('🏆 Championship plate!');
        return;
      }
      spawnLayer();
    });
  }
  /* Bubble Pop Rush */
  var bp=B.games.arcade.find(function(g){return g.kind==='bubble-pop'});
  if(bp){
    var bfield=$('#bubble-field'), bScore=0, bTime=30, bRunning=false, bSpawn=null, bTick=null;
    var bColors={'Bubblegum Pink':'#ff5da2','Royal Gold':'#f5b301','Kente Heritage':'#2e7d4f','Neon Nights':'#c9a7ff','Sweet & Southern':'#ff9ec7','Memphis Blues':'#8fd0ff'};
    $('#bubble-start').addEventListener('click',function(){
      if(bRunning)return;
      bRunning=true; bScore=0; bTime=30;
      $('#bubble-score').textContent='0'; $('#bubble-time').textContent='30';
      bfield.innerHTML='';
      bTick=setInterval(function(){bTime--; $('#bubble-time').textContent=bTime; if(bTime<=0)endBubble()},1000);
      bSpawn=setInterval(function(){
        if(!bRunning)return;
        var label=bp.data.bubbles[Math.floor(Math.random()*bp.data.bubbles.length)];
        var b=document.createElement('div');
        b.className='bubble'; b.textContent=label;
        var size=64+Math.random()*36;
        b.style.width=size+'px'; b.style.height=size+'px';
        b.style.left=(Math.random()*80)+'%';
        b.style.bottom='-90px';
        b.style.background=bColors[label]||'#ff5da2';
        bfield.appendChild(b);
        var y=-90;
        var rise=setInterval(function(){
          y+=2.5; b.style.bottom=y+'px';
          if(y>bfield.clientHeight+20){clearInterval(rise); b.remove()}
        },30);
        b.addEventListener('click',function(){
          if(!bRunning)return;
          clearInterval(rise); bScore++;
          $('#bubble-score').textContent=bScore;
          b.remove();
        });
      },650);
    });
    function endBubble(){
      bRunning=false; clearInterval(bTick); clearInterval(bSpawn);
      bfield.innerHTML='';
      var best=getObj(bp.key);
      if(!best||bScore>(best.score||0)) saveComplex(bp.key,{score:bScore},'game');
      $('#bubble-best').textContent='Time! You popped '+bScore+' bubbles.'+(best&&bScore>(best.score||0)?' New best! 🎉':' Your best: '+Math.max(bScore,(best&&best.score)||0));
      toast('Bubble Pop Rush — '+bScore+'!');
    }
  }
}

/* ---------- Merch & Branding + Shop ---------- */
function renderMerch(){
  var M=B.merch;
  var html='<h2>Merch &amp; Branding</h2>';
  html+='<div class="card"><h3>T-shirts with your logos</h3><p>Tap a sheet to zoom in. Pick your favourite tee below.</p>';
  M.tees.forEach(function(t){
    html+='<h4>Tee sheet '+t.sheet+'</h4>'+imgBtn(t.image,'Tee sheet '+t.sheet, t.items.join(' · '));
  });
  var teeCur=getVal(M.teePickKey);
  html+='<h4>Which tee do you pick?</h4><div class="chips">'+
    M.tees.flatMap(function(t){return t.items}).map(function(item){
      return '<button type="button" class="chip'+(teeCur===item?' on':'')+'" data-pick="'+esc(M.teePickKey)+'" data-val="'+esc(item)+'">'+esc(item)+'</button>';
    }).join('')+'</div></div>';
  html+='<div class="card"><h3>More merch</h3>';
  M.rack.forEach(function(r){
    html+='<h4>Merch sheet '+r.sheet+'</h4>'+imgBtn(r.image,'Merch sheet '+r.sheet, r.items.join(' · '));
  });
  html+='</div>';
  html+='<div class="card gold"><h3>Your brand kit</h3><img src="'+esc(M.brandKitImage)+'" alt="Brand kit board — apron, cards, stickers, bags, truck" loading="lazy">'+
    '<p><em>The board art shows sample contact details only — not your real number or website.</em></p>'+
    '<img src="'+esc(M.packagingImage)+'" alt="Packaging — takeout boxes, bags, cups" loading="lazy">'+
    '<img src="'+esc(M.storefrontImage)+'" alt="Storefront sign ideas" loading="lazy">'+
    '<img src="'+esc(M.socialImage)+'" alt="Social media look" loading="lazy"></div>';
  html+='<div class="card"><h3>16 branding ideas</h3><div class="chips">'+
    M.brandingIdeas.map(function(b){
      var cur=getObj('portia_branding_ideas')||[];
      var on=cur.indexOf(b)>=0;
      return '<button type="button" class="chip'+(on?' on':'')+'" data-pick="portia_branding_ideas" data-val="'+esc(b)+'" data-multi="1">'+esc(b)+'</button>';
    }).join('')+'</div>'+
    '<div class="q"><label><strong>What else should carry Porsha&rsquo;s name…?</strong></label><textarea data-qkey="'+esc(M.merchMoreKey)+'" placeholder="Your ideas…">'+esc(getVal(M.merchMoreKey))+'</textarea></div></div>';
  $('#merch').innerHTML=html;
}
function renderShop(){
  var S=B.shop;
  var html='<h2>Shop — Porsha&rsquo;s merch, sample starter prices</h2><img src="'+esc(S.banner)+'" alt="Merch rack" loading="lazy"><img src="'+esc(S.plushieImage)+'" alt="Betty Plush plushie with Porsha merch" loading="lazy">';
  var first=getObj(S.firstKey)||[];
  html+='<div class="card"><h3>What would you buy first? (Tap as many as you like)</h3><div class="chips">'+
    S.items.map(function(it){
      var on=first.indexOf(it.name)>=0;
      return '<button type="button" class="chip'+(on?' on':'')+'" data-pick="'+esc(S.firstKey)+'" data-val="'+esc(it.name)+'" data-multi="1">'+esc(it.name)+' — '+esc(it.price)+'</button>';
    }).join('')+'</div></div>';
  html+='<div class="card"><h3>Your wish list</h3><div class="q"><label><strong>What do you wish was in the shop?</strong></label><textarea data-qkey="'+esc(S.wishKey)+'" placeholder="Tell me what you wish for…">'+esc(getVal(S.wishKey))+'</textarea></div></div>';
  $('#shop').innerHTML=html;
}

/* ---------- Journal + Planner ---------- */
function renderJournal(){
  var J=B.journal;
  var html='<h2>Porsha&rsquo;s Journal</h2><img src="'+esc(J.banner)+'" alt="Journal" loading="lazy">'+
    '<div class="card"><h3>Write what&rsquo;s on your heart</h3><div id="journal-list"></div>'+
    '<textarea id="journal-text" placeholder="Dear journal…" style="width:100%;min-height:80px;border:2px solid #111;border-radius:12px;padding:10px"></textarea>'+
    '<div class="chips" id="journal-moods">'+J.moods.map(function(m){return '<button type="button" class="chip" data-jmood="'+esc(m)+'">'+esc(m)+'</button>'}).join('')+'</div>'+
    '<p><button type="button" class="btn" id="journal-add">+ Save this journal entry</button></p></div>';
  $('#journal').innerHTML=html;
  renderJournalList();
}
function renderJournalList(){
  var box=$('#journal-list'); if(!box) return;
  if(!journalEntries.length){box.innerHTML='<p>No entries yet — your first page is waiting.</p>';return}
  box.innerHTML=journalEntries.slice().reverse().map(function(j){
    return '<div class="journal-entry"><strong>'+esc(j.date)+'</strong> · '+esc(j.mood||'')+'<br>'+esc(j.text)+
      ' <button type="button" class="btn dark" data-jdel="'+j.id+'" style="padding:4px 12px;font-size:16px">Delete</button></div>';
  }).join('');
}
function renderPlanner(){
  var P=B.planner;
  var today=new Date();
  var y=today.getFullYear(), m=today.getMonth();
  var first=new Date(y,m,1), days=new Date(y,m+1,0).getDate(), startDay=first.getDay();
  var monthName=first.toLocaleDateString('en-US',{month:'long',year:'numeric'});
  var html='<h2>Porsha&rsquo;s Planner</h2><img src="'+esc(P.banner)+'" alt="Calendar" loading="lazy">'+
    '<div class="card"><h3>'+esc(monthName)+'</h3><div class="cal">'+
    ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(function(d){return '<div class="hd">'+d+'</div>'}).join('');
  for(var i=0;i<startDay;i++) html+='<div></div>';
  for(var dnum=1;dnum<=days;dnum++){
    var ds=y+'-'+String(m+1).padStart(2,'0')+'-'+String(dnum).padStart(2,'0');
    var evs=calendarEvents.filter(function(ev){return ev.date===ds});
    html+='<div class="'+(evs.length?'mark':'')+(dnum===today.getDate()?' today':'')+'"><strong>'+dnum+'</strong>'+(evs.length?'<br>'+evs.map(function(ev){return '♥ '+esc(ev.title)}).join('<br>'):'')+'</div>';
  }
  html+='</div><h4>Coming up</h4><div id="planner-list">'+
    (calendarEvents.length?calendarEvents.slice().sort(function(a,b){return a.date<b.date?-1:1}).map(function(ev){
      return '<div class="menu-item"><strong>'+esc(ev.date)+'</strong> · '+esc(ev.kind)+' — '+esc(ev.title)+
      ' <button type="button" class="btn dark" data-evdel="'+ev.id+'" style="padding:4px 12px;font-size:16px">Remove</button></div>';
    }).join(''):'<p>Nothing planned yet — add your first date below.</p>')+'</div>'+
    '<h4>Add a date</h4><input type="date" id="ev-date" style="width:100%;padding:10px;border:2px solid #111;border-radius:12px;margin:6px 0">'+
    '<div class="chips">'+P.kinds.map(function(k){return '<button type="button" class="chip" data-evkind="'+esc(k)+'">'+esc(k)+'</button>'}).join('')+'</div>'+
    '<input id="ev-title" placeholder="What&rsquo;s happening? (like &lsquo;Truck day downtown&rsquo;)" style="width:100%;padding:10px;border:2px solid #111;border-radius:12px;margin:6px 0">'+
    '<p>Quick ideas: '+P.quickChips.map(function(c){return '<button type="button" class="chip" data-evquick="'+esc(c)+'">'+esc(c)+'</button>'}).join(' ')+'</p>'+
    '<p><button type="button" class="btn" id="ev-add">+ Add it to my planner</button></p></div>';
  $('#planner').innerHTML=html;
}
document.addEventListener('click',function(e){
  var jm=e.target.closest('[data-jmood]');
  if(jm){
    jm.parentElement.querySelectorAll('.chip').forEach(function(s){s.classList.remove('on')});
    jm.classList.add('on'); window._jmood=jm.getAttribute('data-jmood'); return;
  }
  if(e.target.id==='journal-add'){
    var txt=$('#journal-text').value.trim();
    if(!txt){toast('Write a little something first');return}
    journalEntries.push({id:'j'+Date.now(),date:new Date().toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'}),text:txt,mood:window._jmood||''});
    $('#journal-text').value=''; window._jmood=null;
    $$('#journal-moods .chip').forEach(function(s){s.classList.remove('on')});
    renderJournalList(); renderRead();
    postAnswer('portia_journal_entries',JSON.stringify(journalEntries),'journal');
    persistLocal(); toast('Journal entry saved ♥'); return;
  }
  var jd=e.target.closest('[data-jdel]');
  if(jd){
    journalEntries=journalEntries.filter(function(j){return j.id!==jd.getAttribute('data-jdel')});
    renderJournalList(); renderRead();
    postAnswer('portia_journal_entries',JSON.stringify(journalEntries),'journal');
    persistLocal(); return;
  }
  var ek=e.target.closest('[data-evkind]');
  if(ek){
    ek.parentElement.querySelectorAll('.chip').forEach(function(s){s.classList.remove('on')});
    ek.classList.add('on'); window._evkind=ek.getAttribute('data-evkind'); return;
  }
  var eq=e.target.closest('[data-evquick]');
  if(eq){$('#ev-title').value=eq.getAttribute('data-evquick'); return}
  if(e.target.id==='ev-add'){
    var dt=$('#ev-date').value, ti=$('#ev-title').value.trim();
    if(!dt||!ti){toast('Pick a date and say what&rsquo;s happening');return}
    calendarEvents.push({id:'e'+Date.now(),date:dt,kind:window._evkind||'Something else',title:ti});
    $('#ev-date').value=''; $('#ev-title').value=''; window._evkind=null;
    renderPlanner(); renderRead();
    postAnswer('portia_calendar_events',JSON.stringify(calendarEvents),'calendar');
    persistLocal(); toast('Added to your planner ✓'); return;
  }
  var ed=e.target.closest('[data-evdel]');
  if(ed){
    calendarEvents=calendarEvents.filter(function(ev){return ev.id!==ed.getAttribute('data-evdel')});
    renderPlanner(); renderRead();
    postAnswer('portia_calendar_events',JSON.stringify(calendarEvents),'calendar');
    persistLocal(); return;
  }
});

/* ---------- Affirmations ---------- */
function renderAffirmations(){
  var html='<h2>Porsha\'s Affirmations — Words to Speak Over Your Brand</h2>';
  if(B.affirmations.intro) html+='<div class="lakeema"><strong>LAKEEMA SAYS</strong><br>'+esc(B.affirmations.intro)+'</div>';
  B.affirmations.groups.forEach(function(g){
    if(!g.lines||!g.lines.length) return;
    html+='<div class="card purple"><h3>'+esc(g.name)+'</h3>'+g.lines.map(function(l){return '<p class="affirm">✨ '+esc(l)+'</p>'}).join('')+'</div>';
  });
  html+='<div class="card gold"><h3>One for every chapter</h3>'+B.chapters.map(function(ch){return '<p class="affirm">Chapter '+ch.n+' — '+esc(ch.speakIt)+'</p>'}).join('')+'</div>';
  $('#affirmations').innerHTML=html;
}

/* ---------- Read my Soul Log so far ---------- */
function renderRead(){
  var total=0, done=0;
  B.chapters.forEach(function(ch){total+=ch.questions.length; done+=chapterAnswered(ch)});
  var html='<h2>Read My Soul Log So Far</h2><img src="assets/scene-read.webp" alt="Reading Porsha\u2019s Soul Log" loading="lazy"><div class="card"><p><strong>You have answered '+done+' of '+total+' questions.</strong></p><p id="read-summary">Counting your picks…</p>';
  var any=false;
  B.chapters.forEach(function(ch){
    var items=[];
    ch.questions.forEach(function(q){
      var v=getVal(q.key);
      if(v&&v.trim()!==''){items.push('<p><strong>'+esc(q.text)+'</strong><br>'+esc(displayVal(v))+'</p>');any=true}
    });
    if(items.length) html+='<h3>Chapter '+ch.n+' — '+esc(ch.title)+'</h3>'+items.join('');
  });
  var picksList=[];
  function addPick(key,label){
    var v=getVal(key);
    if(v){picksList.push('<p><strong>'+esc(label)+':</strong> '+esc(v)+'</p>');any=true}
  }
  function addPickObj(key,label){
    var o=getObj(key);
    if(o){picksList.push('<p><strong>'+esc(label)+':</strong> '+esc(Array.isArray(o)?o.join(', '):JSON.stringify(o))+'</p>');any=true}
  }
  addPick('portia_sample_site_pick','My website pick');
  addPick('portia_logo_pick','My logo');
  addPick('portia_font_pick','My font'); addPick('portia_palette_pick','My colours');
  addPick('portia_truck_pick','My truck wrap'); addPick('portia_sign_pick','My storefront sign');
  addPick('portia_plate_pick','My plate style'); addPick('portia_tagline_pick','My tagline');
  addPickObj('portia_dish_pick','My dishes'); addPickObj('portia_heritage_pick','My heritage touches');
  addPickObj('portia_plate_builder','My dream plate'); addPick('portia_mood_today','My mood');
  addPickObj('portia_logo_mix','My logo mix'); addPickObj('portia_surprise_picks','My surprise picks');
  addPick('portia_truck_quiz','My truck style'); addPickObj('portia_memory_match','Memory Match');
  addPick('portia_scratch_blessing','My blessing'); addPickObj('portia_would_you_rather','Would You Rather');
  addPickObj('portia_truck_design','My dream truck'); addPickObj('portia_price_the_plate','My prices');
  addPick('portia_magic_pot_fortune','My fortune'); addPickObj('portia_playlist_builder','My playlist');
  addPickObj('portia_color_the_pot','My painted pot');
  addPickObj('portia_catch_flavor','Catch the Flavor'); addPickObj('portia_whack_dish','Whack-a-Dish');
  addPickObj('portia_stack_attack','Stack Attack'); addPickObj('portia_bubble_pop','Bubble Pop Rush');
  addPick('portia_tee_pick','My tee pick');
  addPickObj('portia_brand_ideas','Brand ideas I want'); addPick('portia_merch_more','More merch ideas');
  addPickObj('portia_shop_first','I would buy first'); addPick('portia_shop_wish','My shop wish');
  if(picksList.length) html+='<h3>Her Picks</h3>'+picksList.join('');
  if(menuItems.length){
    any=true;
    html+='<h3>My Menu</h3>'+menuItems.map(function(m){
      var ph=m.photoUrl?'<img src="'+esc(m.photoUrl)+'" alt="'+esc(m.name)+'" loading="lazy" style="max-width:220px;margin:6px 0">':(m.photo?'<img src="'+API+'/api/photo/'+encodeURIComponent(m.photo)+'" alt="'+esc(m.name)+'" loading="lazy" style="max-width:220px;margin:6px 0">':'');
      return '<p>'+ph+'<strong>'+esc(m.name)+'</strong> — '+esc(m.price)+(m.desc?'<br>'+esc(m.desc):'')+'</p>'}).join('');
  }
  var myPhotos=photos.filter(function(p){return p.kind==='photo'});
  if(myPhotos.length){
    any=true;
    html+='<h3>My Photos</h3><div class="photo-grid">'+myPhotos.map(function(p){return '<div class="photo-card"><img src="'+photoURL(p)+'" alt="'+esc(p.caption||'My photo')+'" loading="lazy"><p>'+esc(p.caption||'My photo')+'</p></div>'}).join('')+'</div>';
  }
  if(journalEntries.length){
    any=true;
    html+='<h3>My Journal</h3>'+journalEntries.map(function(j){return '<p><strong>'+esc(j.date)+'</strong> · '+esc(j.mood||'')+'<br>'+esc(j.text)+'</p>'}).join('');
  }
  if(calendarEvents.length){
    any=true;
    html+='<h3>My Planner</h3>'+calendarEvents.map(function(ev){return '<p><strong>'+esc(ev.date)+'</strong> · '+esc(ev.kind)+' — '+esc(ev.title)+'</p>'}).join('');
  }
  if(!any) html+='<p>Nothing saved yet — when you answer a question or tap a pick anywhere in this Soul Log, your answers and picks will appear right here in this Read section.</p>';
  html+='</div>';
  var picksMade=(picksList.length||0)+(menuItems.length?1:0)+(journalEntries.length?1:0)+(calendarEvents.length?1:0);
  html=html.replace('Counting your picks…','You have answered '+done+' of '+total+' questions · '+picksMade+' picks made.');
  $('#read').innerHTML=html;
  renderSend();
}
function renderSend(){
  var el=$('#send'); if(!el) return;
  el.innerHTML='<div class="card pink"><h2>Send My Picks</h2>'+
    '<p>Everything you write here saves automatically on your phone and with Lakeema — no send button needed. But if you want to share what you&rsquo;ve picked so far, tap below to copy it all as one message:</p>'+
    '<p><button type="button" class="btn" id="copy-picks">📋 Copy my picks &amp; answers</button> '+
    '<a class="btn dark" id="mail-picks" href="#" style="display:inline-block;text-decoration:none;padding:10px 20px">✉️ Email my picks</a></p>'+
    '<p id="copy-status"></p></div>';
  var summary=buildSummary();
  $('#mail-picks').href='mailto:?subject='+encodeURIComponent("Porsha's Pots and Pans — my Soul Log picks")+'&body='+encodeURIComponent(summary);
  $('#copy-picks').addEventListener('click',function(){
    var s=buildSummary();
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(s).then(function(){$('#copy-status').textContent='Copied! Paste it anywhere. ✓'}).catch(function(){$('#copy-status').textContent='Copy didn\u2019t work — select the text in Read My Soul Log instead.'});
    }else{$('#copy-status').textContent='Copy isn\u2019t available in this browser — select the text in Read My Soul Log instead.'}
  });
}
function buildSummary(){
  var lines=["PORSHA'S POTS AND PANS CATERING — MY SOUL LOG PICKS",''];
  var total=0,done=0;
  B.chapters.forEach(function(ch){total+=ch.questions.length;done+=chapterAnswered(ch)});
  lines.push('Progress: '+done+' of '+total+' questions answered.');
  B.chapters.forEach(function(ch){
    ch.questions.forEach(function(q){
      var v=getVal(q.key);
      if(v&&v.trim()!=='') lines.push('Q: '+q.text+'\nA: '+displayVal(v));
    });
  });
  ['portia_sample_site_pick','portia_font_pick','portia_palette_pick','portia_truck_pick','portia_sign_pick','portia_plate_pick','portia_tagline_pick','portia_tee_pick'].forEach(function(k){
    var v=getVal(k); if(v) lines.push(k.replace('portia_','')+': '+v);
  });
  if(menuItems.length) lines.push('MY MENU: '+menuItems.map(function(m){return m.name+' ('+m.price+')'}).join(', '));
  lines.push('','— Porsha');
  return lines.join('\n');
}

/* ---------- footer + init ---------- */
function renderFooter(){
  $('#footer').innerHTML='<img src="assets/scene-closing.webp" alt="The closing scene \u2014 Porsha\u2019s story continues" loading="lazy">'+
    '<img src="assets/genie.webp" alt="Lakeema Hendricks, your genie" loading="lazy" style="margin-top:10px">'+
    '<img src="assets/genie-pot.webp" alt="Lakeema the genie in Porsha\u2019s pot" loading="lazy" style="margin-top:10px">'+
    '<p class="big">'+esc(B.footer)+'</p><p>'+(function(){var t=0;B.chapters.forEach(function(c){t+=c.questions.length});return t})()+' questions, one genie — Lakeema Hendricks — and one Porsha — and '+(B.logoSheets.length*4)+' logos with Porsha&rsquo;s name on them.</p><p>Betty Plush · 222 · Soul Collection Agency · A.G.M · PLT</p>';
}
function safeRender(fn,name){try{fn()}catch(e){console.error('Render failed: '+name,e)}}
function init(){
  loadLocal();
  safeRender(renderFooter,'renderFooter');
  showLayer(layerFromHash());
  loadFromServer().then(function(){
    /* saved answers may have changed: re-render the open layer, others render fresh on first open */
    renderedLayers[currentLayer]=false;
    showLayer(currentLayer);
  });
}
if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',init)}else{init()}
})();
