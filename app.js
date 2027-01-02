'use strict';
{
const $=i=>document.getElementById(i), R=document.documentElement;
const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
// 設定與閱讀紀錄（pos：每部作品最後讀到的章與段落；done：讀完的章）
const S=Object.assign({size:19,font:'ming',dir:'h',theme:'auto',lh:'1.95',para:'gap',pad:'m',tap:'1',ruby:'1',look:'1'},load('ato-set',{}));
const pos=load('ato-pos',{}), done=load('ato-done',{});
let cat=[], cur=null, filter='all', quiet=0;
const files={};

const FF={
 ming:['Noto+Serif+TC','"Noto Serif TC","Songti TC",PMingLiU,serif','Noto+Serif+JP','"Noto Serif JP","Hiragino Mincho ProN","Yu Mincho",serif'],
 hei:['Noto+Sans+TC','"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif','Noto+Sans+JP','"Noto Sans JP","Hiragino Sans","Yu Gothic",sans-serif'],
 kai:['LXGW+WenKai+TC','"LXGW WenKai TC","Kaiti TC",DFKai-SB,BiauKai,serif','Klee+One','"Klee One","LXGW WenKai TC",serif'],
 yuan:['Huninn','Huninn,"Yuanti TC",sans-serif','Zen+Maru+Gothic','"Zen Maru Gothic","Hiragino Maru Gothic ProN",sans-serif']};
const asked={};
function font(name){
  if(asked[name]) return; asked[name]=1;
  const l=document.createElement('link'); l.rel='stylesheet'; l.href='https://fonts.googleapis.com/css2?family='+name+'&display=swap'; document.head.append(l);
}
const dark=matchMedia('(prefers-color-scheme:dark)');
function theme(){
  const a=R.dataset.theme||(dark.matches?'dark':'light');
  R.dataset.t=S.theme==='auto'?a:S.theme;
  document.querySelector('meta[name=theme-color]').content=getComputedStyle(R).getPropertyValue('--bg').trim();
}
dark.addEventListener('change',theme);
const themeWatch=new MutationObserver(theme); themeWatch.observe(R,{attributes:true,attributeFilter:['data-theme']});

function apply(){
  theme();
  const ja=cur?.w.lang==='ja', f=FF[S.font]||FF.ming;
  if(cur) font(f[ja?2:0]);
  const r=$('reader'), st=r.style;
  st.setProperty('--ff',f[ja?3:1]); st.setProperty('--fs',S.size+'px'); st.setProperty('--lh',S.lh);
  st.setProperty('--pad',{s:'12px',m:'24px',l:'clamp(32px,9vw,96px)'}[S.pad]);
  r.classList.toggle('v',S.dir==='v'); r.classList.toggle('indent',S.para==='indent');
  r.classList.toggle('noruby',S.ruby!=='1'); r.classList.toggle('study',S.look==='1');
  for(const g of document.querySelectorAll('.seg')) for(const b of g.children) b.setAttribute('aria-pressed',S[g.dataset.k]===b.dataset.v);
  $('s-size').value=S.size; $('o-size').value=S.size;
}
// 改設定時保持在同一段
function change(k,v){
  const a=cur&&anchor(); S[k]=v; save('ato-set',S); apply();
  if(cur){ go(a); document.fonts?.ready.then(()=>{if(cur&&quiet===0)go(a)}); }
}

/* ---------- 書架 ---------- */
const by=id=>cat.find(w=>w.id===id);
const name=w=>w.no?w.no+'　'+w.title:w.title;
const wan=n=>n>=1e4?(n/1e4).toFixed(n>=1e5?0:1)+' 萬字':n+' 字';
const isDone=w=>!w.wip&&w.ch.every((_,i)=>done[w.id+'-'+(i+1)]);
const readN=w=>w.ch.filter((_,i)=>done[w.id+'-'+(i+1)]).length;
function status(w){
  if(isDone(w)) return '讀完了';
  const p=pos[w.id]; if(!p) return '';
  return w.ch.length>1?'讀到第 '+p.c+' / '+w.ch.length+' 篇':'讀到 '+Math.round((p.r||0)*100)+'%';
}
function row(w){
  const s=status(w), long=w.kind!=='番外';
  return `<a class="w${long?'':' s'}" href="#${w.id}${long?'':'-1'}"><b>${esc(name(w))}</b>${long?`<p>${esc(w.blurb)}</p>`:''}<p><small>${esc(w.when)}　${long?w.ch.length+' 章'+(w.wip?'（連載中）':'')+'　':esc(w.blurb)+'　'}${wan(w.n)}${s?`　<span class="st">${s}</span>`:''}</small></p></a>`;
}
function home(){
  const q=$('q').value.trim(), g=new Map();
  for(const w of cat){
    if(q&&!(name(w)+w.blurb).includes(q)) continue;
    if(filter==='reading'?!(pos[w.id]&&!isDone(w)):filter!=='all'&&(filter==='長篇'?w.kind==='番外':w.kind!==filter)) continue;
    const k=w.kind==='獨立'?'獨立故事':w.kind==='日文'?'日文版':w.year;
    g.has(k)||g.set(k,[]); g.get(k).push(w);
  }
  $('list').innerHTML=[...g].map(([k,a])=>`<section class="yr"><h2>${k}</h2><div>${a.map(row).join('')}</div></section>`).join('')||`<p>${filter==='reading'?'目前沒有讀到一半的作品。':'找不到符合的書名。'}</p>`;
  const last=load('ato-last',null), w=last&&by(last.id), p=w&&pos[w.id];
  $('resume').textContent=p?'繼續讀　'+(w.no?w.title:w.title+'　'+w.ch[p.c-1][0].split('　')[0]):'從第一章開始讀';
  $('resume').href=p?`#${w.id}-${p.c}`:'#after-1';
  $('stat').textContent=`${cat.filter(w=>w.kind!=='番外'&&!w.lang).length} 部長篇　${cat.filter(w=>w.kind==='番外').length} 篇番外　共 ${Math.round(cat.reduce((s,w)=>s+(w.lang?0:w.n),0)/1e4)} 萬字`;
}
function chapters(w,on){
  let g=''; 
  return '<ul class="chs">'+w.ch.map(([t,p],i)=>{
    const h=p&&p!==g?`<li><h3>${esc(p)}</h3></li>`:''; g=p||g;
    return `${h}<li><a href="#${w.id}-${i+1}"${on===i+1?' class="on" aria-current="true"':''}><span>${esc(t)}</span>${done[w.id+'-'+(i+1)]?'<small>已讀</small>':''}</a></li>`;
  }).join('')+'</ul>';
}
function book(w){
  const p=pos[w.id];
  $('book').innerHTML=`<a class="dim" href="#">‹ 書架</a><h1>${esc(w.title)}</h1><p>${esc(w.blurb)}</p><p class="dim">${esc(w.when)}　${w.ch.length} 章${w.wip?'（連載中）':''}　${wan(w.n)}${readN(w)?'　已讀 '+readN(w)+' 章':''}</p><a class="go" href="#${w.id}-${p?p.c:1}">${p?'繼續讀':'開始讀'}</a>${chapters(w,p?.c)}`;
}

/* ---------- 閱讀 ---------- */
const P=$('page'), T=$('text');
const vert=()=>S.dir==='v';
const max=()=>vert()?P.scrollWidth-P.clientWidth:P.scrollHeight-P.clientHeight;
const at=()=>vert()?-P.scrollLeft:P.scrollTop;
const to=(x,smooth)=>P.scrollTo({[vert()?'left':'top']:vert()?-x:x,behavior:smooth&&!matchMedia('(prefers-reduced-motion:reduce)').matches?'smooth':'instant'});
// 長篇把後面的章接在同一頁：每章一個 section，cur.c 是畫面最前面的那一章
const sec=()=>T.querySelector(`[data-c="${cur.c}"]`)||T;
function box(){ // 目前這一章的起點，與可以捲動的長度
  const b=P.getBoundingClientRect(), r=sec().getBoundingClientRect(), v=vert(), i=cur.c===+T.firstElementChild?.dataset.c;
  const s=i?0:at()+(v?b.right-r.right:r.top-b.top)-8, e=at()+(v?b.right-r.left:r.bottom-b.top);
  return {s,n:Math.max(0,(cur.c===+T.lastElementChild?.dataset.c?max()+(v?P.clientWidth:P.clientHeight):e)-s-(v?P.clientWidth:P.clientHeight))};
}
const ratio=()=>{const {s,n}=box();return n<8?1:Math.min(1,Math.max(0,(at()-s)/n))};
// 目前畫面最前面的段落，以及在段落裡的比例
function anchor(){
  const k=sec().children, b=P.getBoundingClientRect(), v=vert(), edge=v?b.right-44:b.top+60;
  let lo=0, hi=k.length-1; if(hi<0) return {i:0,f:-1};
  while(lo<hi){ const m=(lo+hi)>>1, r=k[m].getBoundingClientRect(); (v?r.left<edge-2:r.bottom>edge+2)?hi=m:lo=m+1; }
  const r=k[lo].getBoundingClientRect(), f=v?(r.right-edge)/r.width:(edge-r.top)/r.height;
  return {i:lo,f:at()<4?-1:Math.min(.99,Math.max(0,f))};
}
function go(a){
  const e=sec().children[a?.i]; if(!a||a.f<0||!e) return to(box().s);
  const b=P.getBoundingClientRect(), r=e.getBoundingClientRect();
  to(at()+(vert()?(b.right-44)-(r.right-a.f*r.width):(r.top+a.f*r.height)-(b.top+60)));
}
// 捲過章與章的交界時，換掉目前的章；快到底時接上下一章
function where(){
  if(T.children.length>1&&!drag){
    const b=P.getBoundingClientRect(), v=vert(), edge=v?b.right-44:b.top+60; let c=cur.c;
    for(const s of T.children){ const r=s.getBoundingClientRect(); if(v?r.right>=edge:r.top<=edge) c=+s.dataset.c; }
    if(c!==cur.c){
      for(let i=cur.c;i<c;i++) done[cur.w.id+'-'+i]=1;
      if(c>cur.c) save('ato-done',done);
      cur.c=c; head(); history.replaceState(null,'','#'+cur.w.id+'-'+c);
    }
  }
  more();
}
function more(){
  const view=vert()?P.clientWidth:P.clientHeight, c=+T.lastElementChild?.dataset.c;
  if(c&&c<cur.w.ch.length&&max()-at()<view*2){ T.insertAdjacentHTML('beforeend',chap(cur.w,c+1)); more(); }
}
let timer=0, lastAt=0;
function progress(){
  where();
  const r=ratio(); $('pct').value=Math.round(r*100)+'%'; if(document.activeElement!==$('seek')||!drag) $('seek').value=r*1000;
  clearTimeout(timer); timer=setTimeout(keep,250);
}
function keep(){
  clearTimeout(timer); if(!cur) return;
  const r=ratio(), a=anchor(); pos[cur.w.id]={c:cur.c,i:a.i,f:a.f,r}; save('ato-pos',pos); save('ato-last',{id:cur.w.id});
  if(r>.97){ done[cur.w.id+'-'+cur.c]=1; save('ato-done',done); }
}
let drag=false;
P.addEventListener('scroll',()=>{
  if(!cur) return; const x=at();
  if(quiet) return progress();
  if(x>lastAt+12) bars(false); else if(x<lastAt-40||x<4) bars(true);
  if(Math.abs(x-lastAt)>12) lastAt=x; progress();
},{passive:true});
const bars=on=>$('reader').classList.toggle('hide',!on);
function page(n){
  const lh=S.size*S.lh; quiet++; bars(false);
  const view=vert()?P.clientWidth:P.clientHeight; to(Math.min(max(),Math.max(0,at()+n*Math.max(lh,(Math.floor(view/lh)-2)*lh))),true);
  setTimeout(()=>{quiet--;lastAt=at()},450);
}
P.addEventListener('wheel',e=>{ if(vert()&&!e.ctrlKey&&Math.abs(e.deltaY)>Math.abs(e.deltaX)){ e.preventDefault(); P.scrollLeft-=e.deltaY*(e.deltaMode?S.size*2:1); } },{passive:false});
P.addEventListener('click',e=>{
  if(e.target.closest('a,button')||String(getSelection())) return;
  const sn=S.look==='1'&&e.target.closest('.sn'); if(sn) return look(sn,e.target.closest('.tk'));
  if(!$('look').hidden) return unlook();
  const x=e.clientX/innerWidth;
  if(S.tap==='1'&&x<.3) return page(vert()?1:-1);
  if(S.tap==='1'&&x>.7) return page(vert()?-1:1);
  bars($('reader').classList.contains('hide'));
});
addEventListener('keydown',e=>{
  if(!cur||document.querySelector('dialog[open]')||e.target.matches('input')||e.ctrlKey||e.metaKey||e.altKey) return;
  const v=vert(), k=e.key;
  if(k==='Escape'&&!$('look').hidden) return unlook();
  const n={ArrowLeft:v?1:-1,ArrowRight:v?-1:1,PageDown:1,PageUp:-1,' ':e.shiftKey?-1:1}[k];
  if(k===' '&&e.target.matches('button,a')) return;
  if(n){ e.preventDefault(); page(n); }
  else if(k==='Home'){ e.preventDefault(); to(box().s); } else if(k==='End'){ e.preventDefault(); const {s,n}=box(); to(s+n); }
});
$('seek').addEventListener('input',()=>{drag=true;quiet++;{const {s,n}=box();to(s+$('seek').value/1000*n)};setTimeout(()=>{quiet--;lastAt=at()},80)});
$('seek').addEventListener('change',()=>{drag=false;$('seek').blur()});

const near=(w,c,d)=>{ // 前後章；長篇讀完接故事時間上的下一部
  if(w.ch[c-1+d]) return {id:w.id+'-'+(c+d),t:w.ch[c-1+d][0]};
  const x=cat[cat.indexOf(w)+d]; if(!x||x.lang||w.lang||x.kind==='獨立'||w.kind==='獨立') return null;
  return {id:x.id+'-'+(d>0?1:x.ch.length),t:x.no?name(x):'《'+x.title+'》',other:1};
};
const para=s=>{const t=esc(s);return s==='＊'?'<p class="br">＊</p>':'<p>'+t.replace(/(?<![0-9A-Za-z&#.:/])\d{2}(?![0-9A-Za-z;.:/])/g,'<span class="tcy">$&</span>')+'</p>'};
function chap(w,c){
  const d=files[w.id][c-1], n=c===w.ch.length&&near(w,c,1);
  return `<section data-c="${c}"><h2>${w.no?`<small>${esc(w.no)}</small>${esc(w.title)}`:`<small>${esc(w.title)}${d.g?'　'+esc(d.g):''}</small>${esc(d.t)}`}</h2>${(study[w.id+'-'+c]?.p.map((p,i)=>p?spara(p,i,w.id+'-'+c):para(d.p[i]))||d.p.map(para)).join('')}${c<w.ch.length?'':`<div class="end">${n?`<a class="go" href="#${n.id}">接著讀　${esc(n.t)}</a>`:''}<a href="#${w.no?'':w.id}">${w.no?'回書架':'回目錄'}</a></div>`}</section>`;
}
/* ---------- 中日切換與日文學習 ---------- */
const PAIR={after:'ja',ja:'after'}, HAS={'ja-1':1}, study={}; // HAS：有單字資料的章
let words=load('ato-words',[]);
const saved=w=>words.some(x=>x.b===w[0]&&x.g===w[3]);
const rub=s=>esc(s).replace(/\{([^|}]+)\|([^}]+)\}/g,'<ruby>$1<rt>$2</rt></ruby>');
const kana=s=>s.replace(/\{[^|}]+\|([^}]+)\}/g,'$1'), plain=s=>s.replace(/\{([^|}]+)\|[^}]+\}/g,'$1');
const spara=(ss,i,k)=>'<p>'+ss.map(([,t],j)=>`<span class="sn" data-at="${k}/${i}/${j}">${t.map((x,n)=>typeof x==='string'?esc(x):`<span class="tk${saved(study[k].w[x[1]])?' sv':''}" data-n="${n}">${rub(x[0])}</span>`).join('')}</span>`).join('')+'</p>';
function say(t,b){
  const sy=window.speechSynthesis, vs=sy?sy.getVoices():[], v=vs.find(x=>/^ja/i.test(x.lang));
  if(!sy||(vs.length&&!v)){ b.textContent='這台裝置沒有日文語音'; b.disabled=true; return; }
  sy.cancel(); const u=new SpeechSynthesisUtterance(t); u.lang='ja-JP'; if(v) u.voice=v; u.rate=.85; sy.speak(u);
}
window.speechSynthesis?.getVoices();
let now=null; // 目前點到的 {w 單字, x 原文寫法, s 句子原文, z 句子中文}
function look(sn,tk){
  const [k,i,j]=sn.dataset.at.split('/'), d=study[k], [z,t]=d.p[i][j], x=tk&&t[tk.dataset.n], w=x&&d.w[x[1]], L=$('look');
  for(const e of T.querySelectorAll('.on')) e.classList.remove('on');
  sn.classList.add('on'); tk?.classList.add('on');
  now={w,x:x&&x[0],s:t.map(y=>typeof y==='string'?y:plain(y[0])).join(''),z};
  L.innerHTML=(w?`<div class="lw"><div><b lang="ja">${rub(x[0])}</b>${w[0]!==plain(x[0])?`<span class="dim">原形 <span lang="ja">${esc(w[0])}（${esc(w[1])}）</span></span>`:''}<span class="dim">${esc(w[2])}</span></div><p>${esc(w[3])}</p><div class="lb"><button type="button" data-a="word">念單字</button><button type="button" data-a="save" aria-pressed="${saved(w)}">${saved(w)?'已收藏':'收藏單字'}</button></div></div>`:'')
   +`<div class="ls"><p>${esc(z)}</p><div class="lb"><button type="button" data-a="sent">念句子</button><button type="button" data-a="vocab">單字本${words.length?' '+words.length:''}</button><button type="button" data-a="close">關閉</button></div></div>`;
  show(tk||sn);
}
function show(el){ // 面板不要蓋住點到的字
  const L=$('look'), v=vert(), r=el?.getBoundingClientRect(); L.hidden=false;
  L.classList.toggle('up',!!(v&&r&&r.top+r.height/2>innerHeight/2));
  if(r&&!v){ const o=r.bottom+12-(innerHeight-L.offsetHeight); if(o>0){ quiet++; to(at()+o); setTimeout(()=>{quiet--;lastAt=at()},120); } }
}
function unlook(){ $('look').hidden=true; now=null; window.speechSynthesis?.cancel(); for(const e of T.querySelectorAll('.on')) e.classList.remove('on'); }
function marks(){ for(const e of T.querySelectorAll('.tk')){ const [k,i,j]=e.parentNode.dataset.at.split('/'), d=study[k]; e.classList.toggle('sv',saved(d.w[d.p[i][j][1][e.dataset.n][1]])); } }
$('look').addEventListener('click',e=>{
  const b=e.target.closest('button'), a=b?.dataset.a; if(!a) return;
  if(a==='close') return unlook();
  if(a==='vocab') return vocab();
  if(a==='sent') return say(now.s,b);
  if(a==='word') return say(kana(now.x),b);
  const w=now.w, h=saved(w);
  words=h?words.filter(x=>!(x.b===w[0]&&x.g===w[3])):[{b:w[0],r:w[1],p:w[2],g:w[3],s:now.s,z:now.z},...words];
  save('ato-words',words); marks(); b.setAttribute('aria-pressed',!h); b.textContent=h?'收藏單字':'已收藏';
  $('look').querySelector('[data-a=vocab]').textContent='單字本'+(words.length?' '+words.length:'');
});
let mask=false;
function vocab(){
  const V=$('vocab');
  V.innerHTML=`<div class="vh"><h2>單字本</h2>${words.length?`<button type="button" data-a="mask" aria-pressed="${mask}">遮住中文</button>`:''}<button type="button" class="x" data-a="close">關閉</button></div>`
   +(words.length?`<ul class="${mask?'mask':''}">${words.map((w,i)=>`<li data-i="${i}"><div class="lw"><div><b lang="ja">${esc(w.b)}</b>${w.r!==w.b?`<span lang="ja">${esc(w.r)}</span>`:''}<span class="dim">${esc(w.p)}</span></div><p class="m">${esc(w.g)}</p></div><p class="ex" lang="ja">${esc(w.s)}</p><p class="ex m">${esc(w.z)}</p><div class="lb"><button type="button" data-a="word">念單字</button><button type="button" data-a="sent">念句子</button><button type="button" data-a="del">刪除</button></div></li>`).join('')}</ul>`:'<p>還沒有單字。讀日文時點一個字，再按「收藏單字」，就會出現在這裡。</p>')
   +'<p class="dim">單字只存在這台裝置的瀏覽器裡。</p>';
  if(!V.open) V.showModal();
}
$('vocab').addEventListener('click',e=>{
  const V=$('vocab'), b=e.target.closest('button'), a=b?.dataset.a, w=words[e.target.closest('li')?.dataset.i];
  if(e.target===V||a==='close') return V.close();
  if(a==='mask'){ mask=!mask; vocab(); }
  else if(a==='word') say(w.r,b); else if(a==='sent') say(w.s,b);
  else if(a==='del'){ const y=V.scrollTop; words=words.filter(x=>x!==w); save('ato-words',words); marks(); vocab(); V.scrollTop=y; }
  else if(!b&&mask) e.target.closest('.m')?.classList.toggle('see');
});
$('vocab').addEventListener('close',()=>{ window.speechSynthesis?.cancel(); const b=$('look').querySelector('[data-a=vocab]'); if(b) b.textContent='單字本'+(words.length?' '+words.length:''); const s=$('look').querySelector('[data-a=save]'); if(s&&now?.w){ const h=saved(now.w); s.setAttribute('aria-pressed',h); s.textContent=h?'已收藏':'收藏單字'; } });
$('blang').onclick=()=>{ // 換語言，停在同一段
  const t=cur&&by(PAIR[cur.w.id]); if(!t) return; const a=anchor(), c=cur.c;
  pos[t.id]={c,i:a.i,f:a.f,r:Math.min(.9,ratio())}; save('ato-pos',pos); location.replace('#'+t.id+'-'+c);
};
function hint(){
  if(!HAS[cur.w.id+'-'+cur.c]||S.look!=='1'||load('ato-hint',0)) return;
  save('ato-hint',1); $('look').innerHTML='<div class="ls"><p>點一個日文單字，這裡會顯示讀音、意思和整句中文。要關掉假名或點字翻譯，請按「顯示」。</p><div class="lb"><button type="button" data-a="close">知道了</button></div></div>'; show();
}
function head(){
  const pair=by(PAIR[cur.w.id]); $('blang').hidden=!pair; $('blang').textContent=cur.w.lang==='ja'?'中文':'日文';
  $('jset').hidden=!T.querySelector('.sn');
  const {w,c}=cur, t=w.no?w.title:w.ch[c-1][0];
  $('rt').textContent=t; document.title=t+'｜'+(w.no||w.title);
  $('prev').disabled=!near(w,c,-1); $('next').disabled=!near(w,c,1);
}
async function read(w,c){
  quiet++; const tok=read.tok={}; 
  try{
    $('home').hidden=$('book').hidden=true; $('reader').hidden=false; document.body.style.overflow='hidden';
    if(!files[w.id]){ T.innerHTML='<p>載入中</p>'; const r=await fetch('books/'+w.id+'.json'); if(!r.ok) throw 0; files[w.id]=await r.json(); }
    const sk=w.id+'-'+c;
    if(HAS[sk]&&!study[sk]) try{ const r=await fetch('books/study/'+sk+'.json'); if(r.ok) study[sk]=await r.json(); }catch{}
    if(read.tok!==tok) return; unlook();
    cur={w,c}; T.lang=w.lang||'zh-Hant'; T.innerHTML=chap(w,c); head();
    $('back').href='#'+(w.no?'':w.id); $('back').setAttribute('aria-label',w.no?'回書架':'回作品頁'); $('btoc').hidden=!!w.no;
    $('prev').textContent=w.no?'上一篇':'上一章'; $('next').textContent=w.no?'下一篇':'下一章';
    apply(); bars(true);
    const p=pos[w.id], a=p&&p.c===c&&p.r<.97?p:null; go(a);
    if(a&&document.fonts) await Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,1500))]), read.tok===tok&&!at.moved&&go(a);
    lastAt=at(); progress(); P.focus({preventScroll:true}); hint();
  }catch{ if(read.tok===tok) T.innerHTML='<p>這一篇沒有載入成功。請檢查網路後，重新整理頁面。</p>'; }
  finally{ setTimeout(()=>{quiet--;lastAt=at()},120); }
}
function route(){
  for(const d of document.querySelectorAll('dialog[open]')) d.close();
  if(cur) keep();
  let h=location.hash.slice(1), w=by(h), c=0;
  if(!w){ const m=/^(.+)-(\d+)$/.exec(h); if(m&&(w=by(m[1]))) c=Math.min(w.ch.length,Math.max(1,+m[2])); }
  if(w&&!c&&w.no) c=1;
  if(w&&c) return read(w,c);
  const was=cur?.w.id; cur=null; read.tok=null; $('reader').hidden=true; document.body.style.overflow='';
  $('home').hidden=!!w; $('book').hidden=!w; apply();
  document.title=w?w.title:'休庭之後 小說書架';
  if(w){ book(w); scrollTo(0,0); } else { home(); scrollTo(0,home.y||0); }
}
const jump=d=>{const n=cur&&near(cur.w,cur.c,d); if(n) location.hash=n.id};
$('prev').onclick=()=>jump(-1); $('next').onclick=()=>jump(1);
addEventListener('scroll',()=>{ if(!$('home').hidden&&!cur) home.y=scrollY; },{passive:true});
addEventListener('pagehide',()=>keep()); document.addEventListener('visibilitychange',()=>document.hidden&&keep());
let rs=0; addEventListener('resize',()=>{ if(!cur) return; const p=pos[cur.w.id]; clearTimeout(rs); quiet++; rs=setTimeout(()=>{go(p)},120); setTimeout(()=>quiet--,300); });

$('btoc').onclick=()=>{ if(!cur) return; $('toc').innerHTML=`<form method="dialog" style="display:flex;justify-content:space-between;align-items:center"><h2 style="font-size:20px">${esc(cur.w.title)}</h2><button class="x">關閉</button></form>`+chapters(cur.w,cur.c); $('toc').showModal(); $('toc').querySelector('.on')?.scrollIntoView({block:'center'}); };
$('toc').addEventListener('click',e=>{ if(e.target===$('toc')||e.target.closest('a.on')) $('toc').close(); });
$('bset').onclick=()=>$('set').showModal();
$('set').addEventListener('click',e=>{
  if(e.target===$('set')){ const r=$('set').getBoundingClientRect(); if(e.clientY<r.top||e.clientX<r.left||e.clientX>r.right) $('set').close(); return; }
  const b=e.target.closest('button'); if(!b) return;
  if('vocab' in b.dataset){ $('set').close(); return vocab(); }
  if(b.parentNode.dataset.k==='look') unlook();
  if(b.dataset.v) change(b.parentNode.dataset.k,b.dataset.v);
  if(b.dataset.d) change('size',Math.min(36,Math.max(13,S.size+ +b.dataset.d)));
});
$('s-size').addEventListener('input',e=>change('size',+e.target.value));
document.querySelector('.tabs').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; filter=b.dataset.f; for(const x of b.parentNode.children) x.setAttribute('aria-pressed',x===b); home(); });
$('q').addEventListener('input',home);

apply();
fetch('catalog.json').then(r=>{if(!r.ok) throw 0; return r.json()}).then(j=>{ cat=j; addEventListener('hashchange',route); route(); }).catch(()=>{ $('list').innerHTML='<p>書架沒有載入成功。請檢查網路後，重新整理頁面。</p>'; });
}
