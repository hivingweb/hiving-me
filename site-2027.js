/* Site 2027 : menu, tris, casting, brief et vidéos. Aucun outil externe. */
(function(){
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
var T=window.HV_T||{},KEY='hv-casting';
function lire(){try{return JSON.parse(localStorage.getItem(KEY)||'[]').filter(function(k){return T[k]})}catch(e){return []}}
function garder(l){try{localStorage.setItem(KEY,JSON.stringify(l))}catch(e){}sel=l}
var sel=lire();
function noms(l){var n=l.map(function(k){return T[k][0]});return n.length<2?n.join(''):n.slice(0,-1).join(', ')+' et '+n[n.length-1]}

/* menu du téléphone */
var b=$('.burg'),m=$('.mnu');
if(b){var bas=function(o){m.hidden=!o;document.body.classList.toggle('mn_',o);b.setAttribute('aria-expanded',o);b.setAttribute('aria-label',o?'Fermer le menu':'Ouvrir le menu')};
b.addEventListener('click',function(){bas(m.hidden)});m.addEventListener('click',function(e){if(e.target.closest('a'))bas(false)});
addEventListener('keydown',function(e){if(e.key==='Escape'&&!m.hidden){bas(false);b.focus()}});
matchMedia('(min-width:801px)').addEventListener('change',function(e){if(e.matches)bas(false)})}

/* tris */
var fl=$('.fl,.kc'),mo=$('.mo');
var tuiles=mo?$$('figure',mo).sort(function(a,z){return a.dataset.i-z.dataset.i}):[];
function ranger(){if(!mo)return;var v=tuiles.filter(function(f){return !f.hidden}),tel=matchMedia('(max-width:800px)').matches;
 var n=tel?2:Math.max(1,Math.min(6,v.length)),c=[],h=[];mo.textContent='';mo.dataset.n=n;
 for(var i=0;i<n;i++){c.push(mo.appendChild(document.createElement('div')));h.push(0)}
 v.forEach(function(f){var k=h.indexOf(Math.min.apply(0,h));c[k].appendChild(f);h[k]+=+f.dataset.h})}
/* page campagnes : le bouton qui montre toutes les cartes */
var kbs=$('.kbs'),kbp=$('.kbp');function tout(){if(kbs)kbs.classList.remove('court');if(kbp)kbp.hidden=true}
if(kbp)kbp.addEventListener('click',function(){var n=$$('figure',kbs).filter(function(g){return !g.offsetHeight})[0];tout();if(n)$('.lk',n).focus({preventScroll:true})});
if(fl)fl.addEventListener('click',function(e){var x=e.target.closest('button');if(!x)return;
 $$('button',fl).forEach(function(y){y.classList.toggle('on',y===x);y.setAttribute('aria-pressed',y===x)});
 var f=x.dataset.f,n=0;(mo?tuiles:$$('.tg figure,.kbs figure')).forEach(function(g){g.hidden=!(f==='tout'||(' '+g.dataset.f+' ').indexOf(' '+f+' ')>=0);if(!g.hidden)n++});
 ranger();tout();var c=$('#compte');if(c)c.textContent=n+(mo||kbs?' campagnes':' talents');var u=$('.un');if(u)u.hidden=!(f==='tout'||f==='sport'||f==='evenement')});
if(mo){ranger();matchMedia('(max-width:800px)').addEventListener('change',ranger)}

/* casting */
var bar=$('.bar');
function peindre(){
 $$('.tg figure').forEach(function(f){var on=sel.indexOf(f.dataset.k)>=0,a=$('.ad',f);f.classList.toggle('sl',on);a.setAttribute('aria-pressed',on);a.setAttribute('aria-label',(on?'Retirer ':'Ajouter ')+T[f.dataset.k][0]+(on?' du casting':' au casting'))});
 if(bar){bar.classList.toggle('vu',sel.length>0);$('.bf',bar).innerHTML=sel.slice(-4).map(function(k){return '<img src="/media/2027/m-'+k+'-s.webp" alt="" style="object-position:'+T[k][1]+'">'}).join('');
  $('.nm_',bar).textContent=sel.length>4?sel.length+' talents':noms(sel)}
 $$('.cs').forEach(function(c){c.previousElementSibling.hidden=c.hidden=!sel.length;c.textContent='';sel.forEach(function(k){var x=document.createElement('button');x.type='button';x.setAttribute('aria-label','Retirer '+T[k][0]);x.textContent=T[k][0];x.insertAdjacentHTML('beforeend','<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg>');x.onclick=function(){garder(sel.filter(function(y){return y!==k}));peindre()};c.appendChild(x)})})}
$$('.tg .ad').forEach(function(a){a.addEventListener('click',function(){var k=a.closest('figure').dataset.k,i=sel.indexOf(k);garder(i<0?sel.concat(k):sel.filter(function(y){return y!==k}));peindre()})});
addEventListener('storage',function(e){if(e.key===KEY){sel=lire();peindre()}});
addEventListener('pageshow',function(e){if(e.persisted){sel=lire();peindre()}});

/* brief : envoi par /api/contact (docs/formulaires.md) */
var f=$('#form-brief');
if(f){var q=new URLSearchParams(location.search),tk=q.get('talent'),ms=$('.ms',f),go=$('button[type=submit]',f);
 var ici=f.dataset.talent||'';
 if(tk&&T[tk]&&sel.indexOf(tk)<0)garder(sel.concat(tk));
 go.disabled=false;
 f.addEventListener('input',function(e){e.target.classList.remove('no')});
 f.addEventListener('submit',function(e){e.preventDefault();var g=function(n){return (f.elements[n].value||'').trim()};
  var d={c:g('cherche'),s:g('company'),e:g('email'),m:g('message')},er='',ou=null;
  if(!d.s){er='Indiquez votre marque.';ou='company'}else if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.e)){er='Vérifiez votre adresse e-mail.';ou='email'}else if(d.m.length<10){er='Dites-nous en un peu plus sur votre projet.';ou='message'}
  ['company','email','message'].forEach(function(n){f.elements[n].classList.toggle('no',n===ou)});
  ms.textContent=er;if(er){f.elements[ou].focus();return}
  var l=sel.slice();if(ici&&l.indexOf(ici)<0)l.unshift(ici);
  var corps='Cherche, '+d.c+'\nMarque, '+d.s+(l.length?'\nTalents choisis, '+noms(l):'')+'\n\n'+d.m+'\n\n'+d.e,sujet='Brief '+d.s+' · '+d.c;
  go.disabled=true;ms.textContent='Envoi en cours…';
  fetch('/api/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:d.s,email:d.e,company:d.s,message:corps,subject:sujet,source:f.dataset.source,website:f.elements.website.value})})
  .then(function(r){if(!r.ok)throw r.status;garder([]);peindre();var o=$('.ok_');f.hidden=true;o.hidden=false;o.focus()})
  .catch(function(){go.disabled=false;ms.textContent='Envoi momentanément indisponible, écrivez-nous à ';var a=document.createElement('a');a.href='mailto:contact@hiving.me?subject='+encodeURIComponent(sujet)+'&body='+encodeURIComponent(corps);a.textContent='contact@hiving.me';ms.appendChild(a)})})}
peindre();

/* vidéos : une campagne qui a sa page s'ouvre directement sur sa page, la fenêtre ne sert qu'aux vidéos qui n'ont pas de page */
var dl=$('#lecteur');
if(dl&&dl.showModal){var v=$('video',dl);
 document.addEventListener('click',function(e){var a=e.target.closest('a[data-v]');if(!a||e.metaKey||e.ctrlKey||e.shiftKey||e.button)return;var pg=a.dataset.pg;if(pg&&pg!==location.pathname)return;e.preventDefault();
  /* sur la page d'une campagne, la vidéo joue dans son cadre, sans fenêtre */
  if(!pg&&/^\/campagnes\/[^/]+$/.test(location.pathname)&&!/\/index(\.html)?$/.test(location.pathname)){var w=document.createElement('video');w.controls=w.playsInline=true;w.src=a.dataset.v;w.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#00363E;z-index:3';var im=a.parentNode.querySelector('img');if(im)w.poster=im.currentSrc||im.src;var ic=a.parentNode.querySelector('.zpj');if(ic)ic.remove();a.replaceWith(w);var q=w.play();if(q)q.catch(function(){});w.focus();return}
  $('.t_',dl).textContent=a.dataset.b;$('.w_',dl).textContent=a.dataset.w;var p=$('.pg',dl);p.hidden=!a.dataset.pg;p.href=a.dataset.pg||'#';
  v.src=a.dataset.v;dl.showModal();var r=v.play();if(r)r.catch(function(){})});
 dl.addEventListener('close',function(){v.pause();v.removeAttribute('src');v.load()});
 dl.addEventListener('click',function(e){if(e.target===dl||e.target.closest('.x'))dl.close()})}
})();
