(() => {
'use strict';
const $ = (query, parent=document)=>parent.querySelector(query);
const $$ = (query, parent=document)=>Array.from(parent.querySelectorAll(query));
const library=JSON.parse($('#library-data').textContent), recordings=JSON.parse($('#recordings').textContent);
const {texts: poems, catalogue: index, tracks, books, waves,photos}=library;
const order=[13,3,11,1,12,2,4,5,6,7,8,9];
const byId=new Map(poems.map(p=>[String(p.id),p]));
const poem=id=>byId.get(String(id));
const $bar=$('#appbar'),$scroll=$('#scroll'),$main=$('#page'),$nav=$('#nav'),$app=$('#app'),$sheet=$('#overlay'),$mini=$('#mini'),$toast=$('#toast'),audio=$('#audio');
const esc=v=>String(v??'').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
const ico=(name,cls='')=>`<svg class="i ${cls}" aria-hidden="true" data-name="${name}" viewBox="0 0 24 24"><use href="#i-${name}"/></svg>`;
const trim=cls=>`<svg class="${cls||'trim'}" aria-hidden="true" viewBox="0 0 94 16"><use href="#trim"/></svg>`;
const medallion=(cls='')=>`<svg class="etch ${cls}" aria-hidden="true" viewBox="-112 -112 224 224"><use href="#roundel"/></svg>`;
const mark=`<svg class="mark" aria-hidden="true" viewBox="0 0 44 44"><use href="#mark"/></svg>`;
const act=(id,value='')=>`data-do="${id}" data-value="${esc(value)}"`;
const label=(title)=>`aria-label="${esc(title)}" title="${esc(title)}"`;
const iconBtn=(op,name,tip,value='',cls='')=>`<button type="button" class="iconbtn ${cls}" ${act(op,value)} ${label(tip)}>${ico(name)}</button>`;
const sep='<span class="sep" aria-hidden="true"></span>';
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const reduced=()=>motion.matches?'instant':'smooth';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const split=(p,n=2)=>cleanBody(p).split('\n').filter(Boolean).slice(0,n).map(esc).join('<br>');
const isFour=p=>p.sourceId===110;
const quadno=p=>p.id.split('_')[1];
const fmtTime=(s)=>{s=Math.max(0,Math.round(s||0));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const trackTime=id=>fmtTime(waves[poem(id).sound].length);
const cycle=(p)=>isFour(p)?'Рубоӣ ва дубайтиҳо':books[p.book];
const directInArchive=idx=>idx==110?poem('110_1'):poem(idx);
const bookCount=b=>index.filter(a=>a[1]===Number(b)).length;
const textsIn=b=>poems.filter(p=>p.book===Number(b));
const singles=poems.filter(p=>!isFour(p)), quads=poems.filter(isFour);
// Raw title inside the poem body repeats the catalogue title: drop it from the text.
const cleanBody=p=>{const raw=(p.body||'').trim();const t=(p.title||'').trim().replace(/\s+/g,' ');if(!t||!raw.startsWith(t))return p.body;return raw.slice(t.length).replace(/^[\s\n–—-]+/,'')||p.body};
const allPics=[1,2,3,4,5,10,15,16,17,18,19,26,29,30,31,35,46,48,57,61,78,79,83,96,99,108,118,123,125,129,139,143,145,147,168];
const portraitIds=[16,18,19,168,15];
const archivePath=r=>`https://web.archive.org/web/${r[3]}/http${r[5]}://termcom.tj/?menu=bases&page=loiq_poem_${r[1]}&poem=${r[0]}&lang=${r[4]}`;
const memory={};
function store(k,v){memory[k]=v;try{localStorage.setItem('devoni-loiq-v1:'+k,JSON.stringify(v));}catch(_){}}
function load(k,defaultValue){try{let s=localStorage.getItem('devoni-loiq-v1:'+k);if(s!==null)return JSON.parse(s)}catch(_){}return memory[k]??defaultValue}
let settings={theme:'light',lastPaper:'light',font:'serif',fontSize:19,...load('reader',{})};
let saved=load('saved',[]).filter(x=>poem(x)), recent=load('recent',[]).filter(x=>poem(x));
let position=load('position',{});
const pageParams={home:{slide:0,shelf:0},library:{segment:'shelf',filter:'all',q:'',category:'',show:40},saved:{segment:'saved'},author:{segment:'bio'},audio:{}};
let route={name:'home',...pageParams.home},stack=[],modal=null,lastFocus=null;
let now=tracks[0], sourceId='', activePlayer=false,rate=1,loop=false,seekTarget=0;
let suppressClick=false, scrollFrame=0, toastTimer, audioTimer;
const BRAND=library.brand||{};
const navs=[['home','home','Асосӣ'],['library','book','Шеърҳо'],['audio','headphones','Овоз'],['saved','bookmark','Дӯстдошта'],['author','person','Шоир']];
const themeLabel={light:'Рӯшан',sepia:'Коғазӣ',dark:'Торик'};
const daily=[['526','Шеъри рӯз','rays','heroArt'],['86','Модарнома','book','momArt'],['22','Аз гулчин','feather','homeArt']];
function initAppearance(){
 const root=document.documentElement;root.setAttribute('data-theme',settings.theme);
 root.style.setProperty('--size',settings.fontSize+'px');root.style.setProperty('--userSize',settings.fontSize+'px');
 root.style.setProperty('--font-poem',settings.font==='serif'?'var(--serif)':'var(--ui)');
 $('meta[name="theme-color"]').content=settings.theme==='dark'?'#101e1c':settings.theme==='sepia'?'#f7ecd6':'#faf8f2';
 $$('[data-do=theme]').forEach(b=>{b.innerHTML=ico(settings.theme==='dark'?'sun':'moon');const l=settings.theme==='dark'?'Реҷаи рӯзона':'Реҷаи шабона';b.setAttribute('aria-label',l);b.title=l});
}
function chooseTheme(t){settings.theme=t;if(t!=='dark')settings.lastPaper=t;initAppearance();store('reader',settings)}
function tick(){const t=new Date();$('#clock').textContent=String(t.getHours()).padStart(2,'0')+':'+String(t.getMinutes()).padStart(2,'0')}
function notify(txt){clearTimeout(toastTimer);$toast.textContent=txt;$toast.classList.add('visible');toastTimer=setTimeout(()=>$toast.classList.remove('visible'),1950)}
function needBack(){return iconBtn('back','back','Бозгашт','','return')}
function expandButton(){return iconBtn('expand','phone','Намои телефон','','onlyWide')}
function topTools(search=true){return `<div class="tools">${search?iconBtn('search','search','Ҷустуҷӯ'):''}${iconBtn('theme',settings.theme==='dark'?'sun':'moon',settings.theme==='dark'?'Реҷаи рӯзона':'Реҷаи шабона')}${expandButton()}</div>`}
const primaryTop=t=>`<div class="toolbar"><h1>${esc(t)}</h1>${topTools()}</div>`;
function titlebar(t,tools=''){return `<div class="toolbar">${needBack()}<h1 class="barTitle">${esc(t)}</h1><div class="tools">${tools}${expandButton()}</div></div>`}
function searchBar(value,hint,src){return `<div class="queryBar">${ico('search')}<input id="needle" type="search" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" value="${esc(value)}" placeholder="${esc(hint)}" data-search="${src}" aria-label="${esc(hint)}"><button class="iconbtn clearX" ${act('clear')} ${label('Пок кардан')} ${value?'':'hidden'}>${ico('close')}</button></div>`}
function header(){
 switch(route.name){
 case 'home':return `<div class="toolbar billboard"><button class="brand" ${act('tab','author')} aria-label="Лоиқ Шералӣ — дар бораи шоир">${mark}<strong>Лоиқ Шералӣ</strong></button>${topTools()}</div>`;
 case 'library':return primaryTop('Loiq Sherali');
 case 'book':return titlebar('Маҷмуаҳо',iconBtn('search','search','Ҷустуҷӯ'));
 case 'quads':return titlebar('Модарнома',iconBtn('search','search','Ҷустуҷӯ'));
 case 'archive':return titlebar('Феҳристи осор',iconBtn('about','info','Дар бораи феҳрист'));
 case 'saved':return primaryTop('Дӯстдошта');
 case 'audio':return route.fromReader?titlebar('Овози устод',iconBtn('theme',settings.theme==='dark'?'sun':'moon',settings.theme==='dark'?'Реҷаи рӯзона':'Реҷаи шабона')):primaryTop('Овози устод');
 case 'author':return `<div class="toolbar"><h1>Шоир</h1><div class="tools">${iconBtn('about','info','Дар бораи барнома')}${iconBtn('theme',settings.theme==='dark'?'sun':'moon',settings.theme==='dark'?'Реҷаи рӯзона':'Реҷаи шабона')}${expandButton()}</div></div>`;
 case 'search':return `<div class="toolbar searchbar">${needBack()}${searchBar(route.q,'Ном ё мисраи шеър','search')}${expandButton()}</div>`;
 case 'reader':return titlebar(cycle(poem(route.id)),`<button class="iconbtn type" ${act('settings')} ${label('Танзими хониш')}>Аа</button>`+saveButton(route.id))+`<div id="meter" aria-hidden="true"><span style="--progress:0%"></span></div>`;
 }
}
function nav(){
 const active=['book','archive','quads'].includes(route.name)?'library':route.name;
 $nav.hidden=['reader','search'].includes(route.name);
 $nav.innerHTML=$nav.hidden?'':navs.map(([key,icon,name])=>`<button class="navitem${active===key?' active':''}" ${act('tab',key)} ${active===key?'aria-current="page"':''}>${ico(icon+(active===key?'on':''))}<span>${name}</span></button>`).join('')
}
function section(title,op,value='',btn='Ҳама'){
 return `<div class="sectionbar"><h2>${title}</h2>${op?`<button class="allLink" ${act(op,value)}>${btn}${ico('right')}</button>`:''}</div>`
}
function segmented(choices,selected,op='segment'){
 return `<div class="segmented" role="group" aria-label="Интихоби бахш">${choices.map(([v,t])=>`<button class="${v===selected?'selected':''}" ${act(op,v)} aria-pressed="${v===selected}">${t}</button>`).join('')}</div>`
}
function saveButton(id,cls=''){
 const yes=saved.includes(String(id));return `<button class="iconbtn savebtn ${cls}${yes?' marked':''}" ${act('save',id)} ${label(yes?'Аз дӯстдошта хориҷ кардан':'Ба дӯстдошта илова кардан')} aria-pressed="${yes}">${ico(yes?'bookmarkon':'bookmark')}</button>`
}
function favorite(id){
 const isSaved=saved.includes(id);saved=isSaved?saved.filter(x=>x!==id):[id,...saved];store('saved',saved);
 if(route.name==='saved'&&route.segment==='saved')refresh();
 else $$('[data-do=save]').filter(e=>e.dataset.value===id).forEach(el=>{
   el.innerHTML=ico(isSaved?'bookmark':'bookmarkon');el.classList.toggle('marked',!isSaved);el.setAttribute('aria-pressed',String(!isSaved));const tip=isSaved?'Ба дӯстдошта илова кардан':'Аз дӯстдошта хориҷ кардан';el.title=tip;el.setAttribute('aria-label',tip)
 });
 notify(isSaved?'Аз дӯстдошта хориҷ шуд':'Ба дӯстдошта илова шуд');
}
// The book titles are live type, not part of the illustrations.
const breakTitles={2:'Шеъри<br>таърих',4:'Ман<br>намемирам',5:'Рӯзҳо<br>мегузаранд',6:'Чорсӯи<br>зиндагӣ',8:'Користони<br>Норак',12:'Дастагули<br>тарона'};
function coverArt(b){const sym={7:'feather',8:'sun',9:'book'}[b];return `<span class="coverArt">${sym?`<span class="cSeal">${medallion()}<span class="emblem">${ico(sym)}</span></span>`:''}</span>`}
function cover(b){return `<span class="cover b${b}" aria-hidden="true">${coverArt(b)}<span class="cframe"></span><span class="coverTitle">${breakTitles[b]||esc(books[b])}${trim('bookTrim')}</span></span>`}
function coverButton(b,detail=false){let n=textsIn(b).length;return `<button class="shelfBook" ${act('book',b)} aria-label="${esc(books[b])}">${cover(b)}${detail?`<span class="bookmeta">${n} ${b===13?'ғазал':'шеър'}</span>`:''}</button>`}
function recordRow(p,mode='thumb',snippet=''){
 let desc=[isFour(p)?`${cycle(p)} · ${quadno(p)}`:cycle(p),p.year];
 if(mode==='num')desc=[isFour(p)?`Чорпора ${quadno(p)}`:p.year,p.sound?'Бо овоз':p.body.match(/[^\n]+/g).length+' мисраъ'];
 const meta=desc.filter(v=>!!v).map(esc).join(sep);
 const edge=mode==='num'?`<span class="number">${String(route.pool?.indexOf(p.id)+1||'').padStart(2,'0')}</span>`:mode==='thumb'?`<span class="miniBook b${p.book}" aria-hidden="true">${coverArt(p.book)}</span>`:'';
 return `<div class="row"><button class="rowbody" ${act('read',p.id)}>${edge}<span class="rowinfo"><span class="rowtitle">${esc(p.title)}</span>${snippet?`<span class="snippet">${snippet}</span>`:''}<span class="rowmeta">${p.sound?ico('headphones'):''}${meta}</span></span></button>${saveButton(p.id)}</div>`
}
function records(ps,mode='thumb'){
 return `<div class="list">${ps.map(p=>recordRow(p,mode)).join('')}</div>`;
}
function emptyState(symbol,title,body,btn='',op='',v='',compact=false){
 return `<div class="empty${compact?' compact':''}"><div class="emptyBadge">${medallion()}${ico(symbol)}</div><h2>${esc(title)}</h2><p>${esc(body)}</p>${btn?`<button class="darkbtn" ${act(op,v)}>${esc(btn)}${ico('forward')}</button>`:''}</div>`
}
function featured(){
 // Restored to the original design: all three slides keep the text block on the left.
 // Only the tinted panel / underline behind the wording was removed, so the portrait is never covered.
 const slides=daily.map(([id,caption,icon,art],i)=>{
  const p=poem(id);
  return `<section class="hero h${i+1}" aria-label="${esc(p.title)}"><div class="paint ${art}"></div><button class="heroHit" ${act('read',id)} tabindex="-1" aria-hidden="true"></button><div class="heroText"><div class="heroCaption">${ico(icon)}${caption}</div><h1 class="heroTitle">${esc(p.title)}</h1><p class="heroVerse">${split(p)}</p><div class="heroActions"><button class="heroRead" ${act('read',id)}>${ico('book')}Хондан</button>${saveButton(id,'heroMark')}</div></div></section>`
 }).join('');
 return `<div class="heroWrap"><div class="heroRail hscroll" id="heroRail" data-swipe>${slides}</div><div class="dots" role="group" aria-label="Шеърҳои баргузида">${daily.map(([id],i)=>`<button class="dot${i===route.slide?' current':''}" ${act('slide',i)} ${label(poem(id).title)} aria-pressed="${i===route.slide}"></button>`).join('')}</div></div>`;
}
function home(){
 const ps=['70','22','429','116','110_2'].map(poem);route.pool=ps.map(p=>p.id);
 const recentList=recent.slice(0,3).map(poem);
 return featured()+`<section class="hometitle">${section('Маҷмуаҳо','library','shelf')}<div class="shelf hscroll" id="shelf" data-swipe aria-label="Маҷмуаҳои ашъор">${order.map(n=>coverButton(n)).join('')}</div></section>
 <section class="voiceBlock">${section('Овози устод','tab','audio')}<div id="homeAudio">${audioCard()}</div></section>
 <section class="homeMore">${section('Шеърҳои баргузида','library','read')}${records(ps)}</section>
 ${recentList.length?`<section class="homeMore">${section('Ба наздикӣ хондед','recent')}${records(recentList)}</section>`:''}
 ${quadRibbon()}`;
}
function quadRibbon(){return `<button class="ribbon" ${act('quads')}>${medallion()}<span><strong>Рубоӣ ва дубайтиҳо</strong><small>17 чорпора аз «Модарнома»</small></span>${ico('right')}</button>`}
function libraryPage(){
 const tabs=segmented([['shelf','Маҷмуаҳо'],['read','Шеърҳо'],['index','Феҳрист']],route.segment);
 if(route.segment==='index')return tabs+archive();
 if(route.segment==='shelf')return tabs+`<div class="bookgrid">${order.map(n=>coverButton(n,true)).join('')}</div>`+quadRibbon();
 const items=(route.filter==='sounding'?tracks.map(poem):route.filter==='quads'?quads:poems).slice();
 if(route.alpha)items.sort((a,b)=>a.title.localeCompare(b.title,'tg'));
 route.pool=items.map(p=>p.id);
 return tabs+`<div class="filters chips overflow inset">${[['all','Ҳама'],['sounding','Бо овоз'],['quads','Рубоӣ ва дубайтиҳо']].map(([v,t])=>`<button class="chip ${v===route.filter?'selected':''}" ${act('filter',v)} aria-pressed="${v===route.filter}">${t}</button>`).join('')}</div><div class="listHead inset"><span class="counter">${items.length} ${route.filter==='quads'?'чорпора':'шеър'}</span><button class="action" ${act('order')}>${route.alpha?'Тартиби аслӣ':'Аз рӯйи алифбо'}${ico(route.alpha?'list':'down')}</button></div>`+records(items)
}
function bookDetail(){
 const b=route.book,all=textsIn(b),items=all.filter(p=>!isFour(p)),nAud=items.filter(p=>p.sound).length;
 route.pool=items.map(p=>p.id);const nLabel=b===13?'ғазал':'шеър';
 return `<div class="libraryIntro"><div class="smallCover">${cover(b)}</div><div class="bookBio"><h1>${esc(books[b])}</h1><p>${items.length} ${nLabel}${nAud?' · '+nAud+' сабт':''}${b===3?' · 17 чорпора':''}</p><button class="moreInline" ${act('archive',b)}>${bookCount(b)} ном дар феҳрист ${ico('right')}</button></div></div><div class="divider"></div><h2 class="subsection">Барои хондан</h2>${records(items,'num')}${b===3?`<div class="sectiongap">${quadRibbon()}</div>`:''}<div class="inset"><button class="textbtn widebtn" ${act('archive',b)}>${ico('list')}Феҳристи маҷмуа</button></div>`;
}
function quatrains(){route.pool=quads.map(p=>p.id);return `<div class="inset"><h1 style="font-size:var(--t1);margin:.35em 0">Рубоӣ ва дубайтиҳо</h1><p class="helper">17 чорпора аз маҷмуаи «Модарнома»</p></div><div class="sectiongap"></div>${records(quads,'num')}`}
function savedView(){
 const ps=(route.segment==='recent'?recent:saved).map(poem);route.pool=ps.map(p=>p.id);
 return segmented([['saved','Дӯстдошта'],['recent','Охир хондашуда']],route.segment)+
 (ps.length?`<div class="listHead inset"><span class="counter">${ps.length} шеър</span>${route.segment==='recent'?`<button class="action" ${act('clearRecent')}>Пок кардан</button>`:''}</div>${records(ps)}`:route.segment==='saved'?emptyState('bookmark','Шеърҳои дӯстдоштаи шумо','Ҳангоми хондан нишонаи хатчӯбро пахш кунед, то шеър дар ин ҷо нигоҳ дошта шавад.','Интихоби шеър','library','read'):emptyState('time','Ҳанӯз шеъре нахондаед','Шеърҳое, ки ба наздикӣ хондед, дар ин ҷо пайдо мешаванд.','Ба китобхона','library','read'));
}
// A lenient Tajik search also accepts the letters on a Russian keyboard.
const letters={'ё':'е','ӯ':'у','ӣ':'и','ҷ':'ч','ҳ':'х','ғ':'г','қ':'к','ъ':'','ь':''};
function normal(t){return String(t).normalize('NFC').toLowerCase().replace(/[ёӯӣҷҳғқъь]/g,c=>letters[c]).replace(/[^0-9a-zа-я]+/g,' ').trim()}
const includesAll=(str,terms)=>terms.every(t=>str.includes(t));
const lookups=poems.map(p=>[p,normal(p.title),normal(p.body),normal(cycle(p)+' '+p.year+' '+books[p.book])]);
const catalogSearch=index.map(r=>normal(r[2]+' '+books[r[1]]));
function rankResults(raw){
 const q=normal(raw),parts=q.split(' '),values=[];
 for(const [p,title,verse,tags] of lookups){
  const weight=title===q?10:title.startsWith(q)?9:title.includes(q)?8:includesAll(title,parts)?7:verse.includes(q)?6:includesAll(verse,parts)?5:tags.includes(q)?4:includesAll([title,verse,tags].join(' '),parts)?3:0;
  if(weight)values.push([p,weight]);
 }
 return values.sort((a,b)=>b[1]-a[1]);
}
function hitLine(p,query){
 const parts=normal(query).split(' ').filter(Boolean);
 let lines=p.body.split('\n').filter(t=>t.trim());const good=lines.find(t=>normal(t).includes(normal(query)))||lines.find(t=>includesAll(normal(t),parts))||lines.find(t=>parts.some(v=>normal(t).includes(v)));
 if(!good||normal(good)===normal(p.title))return '';
 return good.split(/(\s+)/).map(z=>parts.some(v=>normal(z).includes(v))?`<mark>${esc(z)}</mark>`:esc(z)).join('');
}
function searchPage(){
 if(!normal(route.q)){
  const ps=(recent.length?recent.slice(0,4):['70','862','110_2','179','526']).map(poem);route.pool=ps.map(p=>p.id);
  return `<div class="recommendterms"><h2>Калимаҳои маъмул</h2><div class="chips">${['Ишқ','Модар','Ватан','Дил','Зиндагӣ'].map(w=>`<button class="chip" ${act('keyword',w)}>${w}</button>`).join('')}</div></div><div class="divider"></div>${section(recent.length?'Охир хондашуда':'Шеърҳои баргузида')}${records(ps)}<div class="inset"><button class="textbtn widebtn" ${act('archive','')}>${ico('list')}Феҳристи ҳамаи 981 ном</button></div>`
 }
 const ranked=rankResults(route.q);route.pool=ranked.map(([p])=>p.id);const terms=normal(route.q).split(' ');
 const ca=catalogSearch.filter(t=>includesAll(t,terms)).length;
 const more=ca?`<div class="inset"><button class="textbtn widebtn" ${act('archiveQuery')}>${ico('list')}${ca} ном дар феҳрист${ico('right')}</button></div>`:'';
 return `<div class="searchresults"><div class="listHead inset" aria-live="polite"><span>${ranked.length?ranked.length+' шеър ёфт шуд':'Натиҷаи ҷустуҷӯ'}</span></div>`+
 (ranked.length?`<div class="list">${ranked.map(([p,w])=>recordRow(p,'search',w>=5?hitLine(p,route.q):'')).join('')}</div>`:emptyState('search','Шеър ёфт нашуд','Калимаи дигар ё қисми кӯтоҳтари мисраъро ворид кунед.','Пок кардан','clear','',true))+more+'</div>';
}
function archive(){
 return `<div class="inset"><div class="archFilter">${searchBar(route.q||'','Ҷустуҷӯ дар феҳрист','archive')}</div><p class="helper archIntro">${ico('info')}<span>Дар феҳрист 981 ном ҳаст. Дар ин намуна 50 шеърро пурра хонда метавонед.</span></p></div><div class="listHead inset"><span class="counter" id="found" aria-live="polite"></span><label class="selectBox"><select id="category" aria-label="Интихоби маҷмуа"><option value="">Ҳамаи маҷмуаҳо</option>${order.map(k=>`<option value="${k}" ${String(route.category)===String(k)?'selected':''}>${esc(books[k])}</option>`).join('')}</select>${ico('down')}</label></div><div id="catRows" class="list"></div>`;
}
function archiveRows(){
 const cont=$('#catRows');if(!cont)return;
 const parts=normal(route.q||'').split(' ');const list=index.filter((r,i)=>(!route.category||Number(route.category)===r[1])&&includesAll(catalogSearch[i],parts));
 $('#found').textContent=`${list.length} ном`;
 route.pool=list.map(r=>directInArchive(r[0])?.id).filter(Boolean);const count=Math.min(list.length,route.show||40);
 cont.innerHTML=list.slice(0,count).map(r=>{
  const [id,book,title]=r;const attached=directInArchive(id);const canRead=!!attached;
  return `<button class="row archiveRow${canRead?' ready':''}" ${act(canRead?(id===110?'quads':'read'):'archiveInfo',id)}><span class="no">${String(id).padStart(3,'0')}</span><span class="rowinfo"><span class="rowtitle">${esc(title)}</span><span class="rowmeta">${esc(books[book])}${canRead?sep+'<span class="accent">Хондан</span>':''}</span></span>${ico(canRead?'book':'info')}</button>`
 }).join('')+(list.length>count?`<button class="textbtn widebtn" ${act('nextBatch')}>Бештар ${ico('down')}</button>`:'')+(list.length?'':emptyState('list','Номе ёфт нашуд','Маҷмуаи дигарро интихоб кунед ё ҷустуҷӯро аз нав оғоз кунед.','Аз нав','resetArchive','',true));
}
function shareText(id){
 const p=poem(id);if(!p)return;
 const t=isFour(p)?`Чорпораи ${quadno(p)}`:(p.title||'');
 const url=archivePath(p);
 const text=`«${t}»\n${p.body.trim()}\n\n— Лоиқ Шералӣ\n${url}`;
 if(window.AndroidApp&&AndroidApp.shareText){AndroidApp.shareText(text);return}
 if(navigator.share){
  navigator.share({title:t,text}).catch(()=>{});
 }else{
  const ta=document.createElement('textarea');ta.value=text;ta.setAttribute('readonly','');ta.style.cssText='position:fixed;left:-9999px';
  document.body.appendChild(ta);ta.select();
  let ok=false;try{ok=document.execCommand('copy')}catch(_){}
  ta.remove();
  notify(ok?'Матни шеър нусхабардорӣ шуд — дар барномаи дигар ҷой кунед':'Интихоб кунед ва нусхабардорӣ кунед');
 }
}
function reader(){
 const p=poem(route.id),a=p.sound;
 const heading=isFour(p)?`Чорпораи ${quadno(p)}`:p.title;
 const lines=cleanBody(p).split(/\n\s*\n/).map(bl=>`<p>${bl.split('\n').filter(x=>x.trim()).map(v=>`<span class="vline">${esc(v.trim())}</span>`).join('')}</p>`).join('');
 const extra=p.dedication?`<p class="dedication">${esc(p.dedication)}</p>`:'';
 const play=a?`<button ${act('play',p.id)} class="readerAudio textbtn" data-player-label="${p.id}"><span class="playdot">${ico(sourceId===p.id&&!audio.paused?'pause':'play')}</span>Овози устод<small>${trackTime(p.id)}</small></button>`:'';
 const where=route.pool.indexOf(p.id);
 const onleft=route.pool[where-1],onright=route.pool[where+1];
 return `<article class="reader"><div class="readerIntro">${trim()}<h1 class="${heading.length>20?'long':''}">${esc(heading)}</h1><div class="readerMeta">${[isFour(p)?'Модарнома':esc(p.date||''),p.year&&p.year!==p.date?esc(p.year):'',(cleanBody(p).match(/[^\n]+/g).length)+' мисраъ'].filter(Boolean).join(sep)}</div>${play}</div>${extra}<div class="verse">${lines}</div>${trim()}<div class="shareRow"><button class="textbtn" ${act('share',p.id)}>${ico('share')}Мубодила</button><button class="textbtn" ${act('source',p.id)}>${ico('info')}Сарчашма</button></div><div class="readerFooter">${onleft?`<button ${act('adjacent',onleft)}>${ico('back')}Шеъри пешӣ</button>`:`<button ${act('back')}>${ico('back')}Бозгашт</button>`}${onright?`<button class="nextPoem" ${act('adjacent',onright)}>Шеъри баъдӣ ${ico('forward')}</button>`:`<button class="nextPoem" ${act('library','read')}>Ҳамаи шеърҳо ${ico('book')}</button>`}</div></article>`;
}
// Offline player. Waveforms were measured on the linked MP3s, not generated voices.
function isPlaying(id){return sourceId===id&&!audio.paused&&!audio.ended}
function durationFor(id){return sourceId===id&&isFinite(audio.duration)&&audio.duration>0?audio.duration:waves[poem(id).sound].length}
function elapsedFor(id){return sourceId===id?audio.currentTime:0}
function displayName(id){return esc(poem(id).title.replace(/…$/,''))}
function playIcon(id){return isPlaying(id)?'pause':'play'}
function audioButton(id,cls='playbtn'){
 return `<button class="${cls}" data-player-label="${id}" ${act('play',id)} ${label(isPlaying(id)?'Таваққуф':'Шунидан')}>${ico(playIcon(id))}</button>`
}
function wave(id,large=false){
 const w=waves[poem(id).sound],perc=100*(elapsedFor(id)/durationFor(id)||0);
 const band=w[large?'big':'small'].map(x=>`<b style="--lev:${x}%"></b>`).join('');
 return `<div class="wave" data-wave="${id}" style="--progress:${perc}%"><div class="band" aria-hidden="true">${band}</div><div class="band filled" aria-hidden="true">${band}</div><input class="seek" type="range" min="0" max="1000" step="1" value="${Math.round(10*perc)}" data-seek="${id}" aria-label="Ҷойи шунидан" aria-valuetext="${fmtTime(elapsedFor(id))} аз ${trackTime(id)}"></div>`;
}
function audioCard(){
 return `<div class="voicebox"><button class="singerThumb" ${act('tab','audio')} aria-label="Овози устод"><img alt="Лоиқ Шералӣ" src="${photos[16]}"></button><div class="voiceinfo"><button class="trackname" ${act('tab','audio')} title="${displayName(now)}">${displayName(now)}</button><div class="voiceTime">${wave(now)}<small data-smalltime="${now}">${fmtTime(elapsedFor(now)||durationFor(now))}</small></div></div>${audioButton(now)}</div>`;
}
function playerScene(){
 const p=poem(now),ix=tracks.indexOf(now);
 return `<div class="playerScene"><section id="playerTop"><div class="wall"></div>${medallion('playerStar')}<img class="playerPortrait" src="${photos[portraitIds[ix]]}" alt="Лоиқ Шералӣ"><h2>${displayName(now)}</h2><button class="audioTextLink" ${act('read',now)}>${ico('book')}Матни шеър${ico('right')}</button>${wave(now,true)}<div class="timeLine"><span data-curtime="${now}">${fmtTime(elapsedFor(now))}</span><span data-duration="${now}">${fmtTime(durationFor(now))}</span></div><div class="playerBtns"><button class="iconbtn speed" ${act('speed')} ${label('Суръати садо')}>${rate}×</button>${iconBtn('audioPrev','prev','Сабти пешин')}${audioButton(now)}${iconBtn('audioNext','next','Сабти баъдӣ')}<button class="iconbtn ${loop?'active':''}" ${act('loop')} ${label('Такрори сабт')} aria-pressed="${loop}">${ico('repeat')}</button></div></section>
 <section class="soundList">${section('Сабтҳо')}<div class="list">${tracks.map(id=>{
  const t=poem(id);
  return `<div class="trackrow${id===now?' current':''}"><button ${act('play',id)} class="rowbody" aria-label="${displayName(id)} — ${isPlaying(id)?'Таваққуф':'Шунидан'}"><span data-smallplayer="${id}" class="trackIcon">${ico(playIcon(id))}</span><span class="rowinfo"><span class="rowtitle">${displayName(id)}</span><span class="rowmeta">${books[t.book]}${sep}${trackTime(id)}</span></span></button>${iconBtn('read','book','Матни шеър',id)}</div>`
 }).join('')}</div></section></div>`;
}
function setMini(){
 const p=poem(now);
 const hide=!activePlayer||route.name==='audio'||route.name==='home';
 $mini.hidden=hide;
 if(hide){$mini.innerHTML='';return}
 $mini.innerHTML=`<div class="thin" data-wave="${now}"><span></span></div><button class="miniName" ${act('detailsAudio')}><img class="miniPic" src="${photos[16]}" alt=""><span>${displayName(now)}<small>Овози устод</small></span></button>${audioButton(p.id)}${iconBtn('closeAudio','close','Бастани пахшкунанда','','miniClose')}`;
}
function updatePlayerButtons(){
 $$('[data-player-label]').forEach(b=>{
  const id=b.dataset.playerLabel,yes=isPlaying(id);const lab=yes?'Таваққуф':`Шунидан: ${displayName(id)}`;
  if(b.classList.contains('readerAudio'))$('.playdot',b).innerHTML=ico(playIcon(id));else b.innerHTML=ico(playIcon(id));
  b.setAttribute('aria-label',lab);b.title=lab
 });
 $$('[data-smallplayer]').forEach(sp=>{const id=sp.dataset.smallplayer;sp.innerHTML=ico(playIcon(id));sp.parentElement.setAttribute('aria-label',displayName(id)+' — '+(isPlaying(id)?'Таваққуф':'Шунидан'))});
}
function updateTime(){
 if(!sourceId)return;
 const t=audio.currentTime||0, d=durationFor(sourceId),ratio=clamp(t/d,0,1);
 $$('[data-wave]').forEach(w=>{
  if(w.dataset.wave!==sourceId)return;
  w.style.setProperty('--progress',(ratio*100).toFixed(3)+'%');const v=$('input',w);
  if(v){v.value=Math.round(1000*ratio);v.setAttribute('aria-valuetext',`${fmtTime(t)} аз ${fmtTime(d)}`)}
 });
 $$('[data-curtime]').forEach(z=>z.textContent=fmtTime(t));
 $$('[data-smalltime]').forEach(z=>z.textContent=fmtTime(t>.1&&t<d-.25?t:d));
 $$('[data-duration]').forEach(z=>z.textContent=fmtTime(d));
}
function setupPlayer(id){
 const changed=now!==id;
 if(sourceId!==id){
  audio.pause();now=id;sourceId=id;seekTarget=0;
  audio.src=recordings[poem(id).sound];audio.playbackRate=rate;audio.loop=loop;
 }
 const miniWasInactive=!activePlayer;activePlayer=true;
 if(changed&&route.name==='audio'){
  const pos=$scroll.scrollTop;$main.innerHTML=playerScene();$scroll.scrollTop=pos;
 }
 if(changed&&$('#homeAudio'))$('#homeAudio').innerHTML=audioCard();
 if(changed||miniWasInactive)setMini();
 updatePlayerButtons();updateTime();
}
function play(id,force=false){
 if(!poem(id)?.sound)return;
 if(isPlaying(id)&&!force){audio.pause();return}
 const was=sourceId;setupPlayer(id);
 if(audio.ended||force&&was===id)audio.currentTime=0;
 audio.playbackRate=rate;
 audio.play().catch(e=>{if(e.name!=='AbortError')notify('Садо дастрас нест. Дубора кӯшиш кунед.')});
}
function stop(){activePlayer=false;audio.pause();seekTarget=0;audio.currentTime=0;setMini();updatePlayerButtons();updateTime()}
function nextTrack(k){play(tracks[(tracks.indexOf(now)+k+tracks.length)%tracks.length],true)}
function seekTo(id,value){
 setupPlayer(id);const target=clamp(value,0,1)*durationFor(id);
 if(audio.readyState>=1)audio.currentTime=target;else seekTarget=target;
 updateTime();
}
audio.addEventListener('play',updatePlayerButtons);audio.addEventListener('pause',updatePlayerButtons);
audio.addEventListener('loadedmetadata',()=>{if(seekTarget>0){audio.currentTime=Math.min(audio.duration-.01,seekTarget);seekTarget=0}audio.playbackRate=rate;updateTime()});
audio.addEventListener('timeupdate',updateTime);
audio.addEventListener('ended',()=>{if(!audio.loop){activePlayer=false;setMini();updatePlayerButtons();updateTime()}});
function author(){
 const gallery=route.segment==='photos';
 const galleryContent=`<div class="gallery inset">${allPics.map((n,i)=>`<button class="galitem" ${act('photo',i)} aria-label="Акси ${i+1}"><img loading="lazy" alt="Аз бойгонии аксҳои Лоиқ Шералӣ" src="${photos[n]}"></button>`).join('')}</div><p class="helper inset galnote">${Object.keys(photos).length} акс дар бойгонии барнома; дар намоиш ${allPics.length} акси интихобӣ.</p>`;
 const bio=`<div class="bio inset"><p>Лоиқ Шералӣ 20 майи соли 1941 дар деҳаи Мазори Шарифи ноҳияи Панҷакент ба дунё омадааст.</p><p>Пас аз таҳсил дар омӯзишгоҳи омӯзгории Панҷакент ба Душанбе омад ва соли 1963 Донишкадаи давлатии омӯзгориро хатм кард.</p><p>Фаъолияти худро аз радиои Тоҷикистон оғоз намуд. Дар рӯзномаи «Комсомоли Тоҷикистон» ва маҷаллаи «Садои Шарқ» кор кард. Соли 1965 ба узвияти Иттифоқи нависандагон пазируфта шуд.</p><p>Соли 1978 барои маҷмуаҳои «Хоки Ватан» ва «Илҳом аз Шоҳнома» ба Ҷоизаи давлатии ба номи Абӯабдуллоҳи Рӯдакӣ сазовор гардид. Соли 1999 Ҷоизаи байналмилалии «Нилуфар»-ро гирифт.</p><p>Устод 30 июни соли 2000 дар Душанбе даргузашт. Оромгоҳаш дар боғи Лучоб аст.</p></div>`;
 return `<div class="poetBanner valley"><img src="${photos[19]}" alt="Лоиқ Шералӣ"><div><h2>Лоиқ Шералӣ</h2><div class="dates">1941 — 2000</div><p>Шоири халқии Тоҷикистон</p></div></div>${segmented([['bio','Зиндагинома'],['photos','Аксҳо · '+allPics.length]],route.segment)}${gallery?galleryContent:bio}<div class="inset"><button class="albumBtn" ${act('about')}>${ico('info')}Дар бораи ин намуна</button></div>`
}
// Shared, accessible sheet for reading settings and source details.
function settingsContent(){return `<div class="typeSample">Эй ишқи ман, эй ишқи ман,<br>Дар осмон ҷустам туро.</div>
 <div class="optline"><span class="optionTitle">Андозаи ҳарф</span><div class="stepper"><button ${act('resize',-1)} id="fontLess" class="iconbtn" ${label('Хурдтар')} ${settings.fontSize<=14?'disabled':''}>${ico('minus')}</button><strong id="fontVal" aria-live="polite">${settings.fontSize}</strong><button ${act('resize',1)} id="fontMore" class="iconbtn" ${label('Калонтар')} ${settings.fontSize>=30?'disabled':''}>${ico('plus')}</button></div></div>
 <div class="optlabel">Навъи ҳарф</div><div class="typechoice">${[['serif','Китобӣ'],['sans','Сода']].map(([k,t])=>`<button class="${settings.font===k?'chosen':''}" ${act('typeface',k)} aria-pressed="${settings.font===k}">${t}</button>`).join('')}</div><div class="optlabel">Ранги саҳифа</div><div class="colorchoice">${Object.entries(themeLabel).map(([k,t])=>`<button class="${settings.theme===k?'chosen':''}" ${act('color',k)} aria-pressed="${settings.theme===k}">${t}</button>`).join('')}</div><button class="darkbtn widebtn" ${act('dismiss')}>Тайёр ${ico('check')}</button>`}
function photoView(){
 const i=modal.ix,n=allPics[i];const tall=[1,15,17,18,19,29,35,46,83,118,129,139,147,168].includes(n);
 return `<div class="lightbox" role="dialog" aria-modal="true" aria-label="Аксҳои шоир"><div class="photoBar"><strong>Аксҳои шоир</strong>${iconBtn('dismiss','close','Пӯшидан')}</div><div class="largePhoto"><img class="${tall?'tall':''}" alt="Акси ${i+1} аз бойгонии Лоиқ Шералӣ" src="${photos[n]}"></div><div class="photoBar movepics">${iconBtn('picStep','left','Акси пешин',-1)}<span class="count">${i+1} / ${allPics.length}</span>${iconBtn('picStep','right','Акси баъдӣ',1)}</div></div>`;
}
function sourceBlock(url,raw=false){
 return `<textarea rows="3" class="sourceArea" readonly aria-label="Нишонии сарчашма">${esc(url)}</textarea><button class="textbtn widebtn" ${act('copyLink')}>${ico('copy')}Нусхабардории пайванд</button>`+(raw?'':`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${ico('external')}Дар бойгонӣ кушодан</a>`)
}
function openModal(type,param){
 if(!modal)lastFocus=document.activeElement;
 let title='',content='';modal={type,param};
 $sheet.classList.remove('viewer');
 switch(type){
 case 'settings':title='Танзими хониш';content=settingsContent(); break;
 case 'about':{
   const b=BRAND;
   title='Дар бораи барнома';
   const item=(href,icon,label)=>`<button class="textbtn widebtn linkbtn" ${act('open',href)}>${ico(icon)}${label}</button>`;
   content=`<div class="aboutBrand"><img src="${photos[b.icon||19]}" alt=""><div><h3>${esc(b.name||'Loiq Sherali')}</h3><p class="helper">${esc(b.tagline||'')}</p></div></div>
   <p>${esc(b.about||'')}</p>
   <h3>Дар ин барнома</h3><p>${poems.length} матн, ${tracks.length} сабти овоз ва ${Object.keys(photos).length} акс. Ҳама дар дастгоҳ — интернет лозим нест.</p>
   <h3>Роҳнамо</h3>
   ${b.play?item(b.play,'play','Барномаҳо дар Google Play'):''}
   ${b.privacy?item(b.privacy,'shield','Сиёсати махфият'):''}
   ${b.terms?item(b.terms,'doc','Шартҳои истифода'):''}
   <h3>Муаллиф</h3><p>${esc(b.author||'Парвиз Шарипов')}${b.email?` · <button class="inlinelink" ${act('open','mailto:'+b.email)}>${esc(b.email)}</button>`:''}</p>
   <h3>Сарчашмаҳо</h3><p>Матнҳо, сабтҳо ва аксҳо: «Пайкараи Лоиқ Шералӣ» дар сомонаи termcom.tj ва нусхаҳои бойгонии он дар Wayback Machine.</p>
   <p class="helper">Ҳуқуқи асарҳо, аксҳо ва сабтҳо ба соҳибони онҳо тааллуқ дорад. Барнома барои шиносоӣ ва хониш аст.</p>
   <div class="line"></div><p class="helper">${esc(b.version?('Версияи '+b.version):'')}</p><button class="textbtn widebtn" ${act('dismiss')}>Пӯшидан</button>`;
   break;
  }
 case 'source':{const p=poem(param);title='Сарчашмаи шеър';content=`<p>Лоиқ Шералӣ · «${esc(books[p.book])}»</p><h3>${esc(p.title)}</h3><p class="helper">termcom.tj · нусхаи бойгонии саҳифаи №${p.sourceId}</p>${sourceBlock(p.url)}`;break}
 case 'archiveInfo':{
  const row=index.find(r=>r[0]===Number(param));title='Аз феҳристи осор';content=`<p class="helper">${esc(books[row[1]])} · №${row[0]}</p><h3>${esc(row[2])}</h3><p>Дар ин намуна танҳо номи асар омадааст. Барои ҷустуҷӯи матни пурра пайванди бойгониро дар браузер кушоед.</p>${sourceBlock(archivePath(row))}<button class="darkbtn widebtn" ${act('book',row[1])}>${ico('book')}Шеърҳои дастрас</button>`;break;
 }
 case 'photo':modal.ix=Number(param);$sheet.classList.add('viewer');break;
 }
 $app.inert=true;$sheet.innerHTML=type==='photo'?photoView():`<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="modalTitle"><div class="gripper"></div><div class="sheetHeader"><h2 id="modalTitle">${esc(title)}</h2>${iconBtn('dismiss','close','Пӯшидан')}</div>${content}</div>`;
 $sheet.hidden=false;$('button',$sheet)?.focus({preventScroll:true});if(type==='photo')swipePhotos();
}
function turnPhoto(step){modal.ix=(modal.ix+step+allPics.length)%allPics.length;$sheet.innerHTML=photoView();swipePhotos()}
function swipePhotos(){
 const pic=$('.largePhoto',$sheet);let startX=null;
 pic.addEventListener('pointerdown',e=>{startX=e.clientX;pic.setPointerCapture?.(e.pointerId)});
 pic.addEventListener('pointerup',e=>{if(startX!==null&&Math.abs(e.clientX-startX)>36)turnPhoto(e.clientX<startX?1:-1);startX=null})
}
function dismiss(){if(!modal)return;modal=null;$sheet.hidden=true;$sheet.innerHTML='';$app.inert=false;if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});lastFocus=null;scrollWatch()}
async function copyLink(){
 const el=$('textarea.sourceArea');if(!el)return;let ok=false;
 try{await navigator.clipboard.writeText(el.value);ok=true}catch(e){try{el.focus();el.select();el.setSelectionRange(0,el.value.length);ok=document.execCommand('copy')}catch(e){}}
 if(ok)notify('Пайванд нусхабардорӣ шуд');else{el.focus();el.select();notify('Пайвандро интихоб ва нусхабардорӣ кунед')}
}
function changeStyle(op,val){
 let before=readerPosition();
 if(op==='resize')settings.fontSize=clamp(settings.fontSize+Number(val),14,30);
 if(op==='color')chooseTheme(val);
 if(op==='typeface')settings.font=val;
 initAppearance();store('reader',settings);
 $('#fontVal').textContent=settings.fontSize;$('#fontLess').disabled=settings.fontSize<=14;$('#fontMore').disabled=settings.fontSize>=30;
 $$('[data-do=color],[data-do=typeface]',$sheet).forEach(el=>{const selected=el.dataset.value===(el.dataset.do==='color'?settings.theme:settings.font);el.classList.toggle('chosen',selected);el.setAttribute('aria-pressed',selected)});
 restoreReaderPosition(before)
}
// A reading offset follows the line at the top of the view, even if the type size changes.
function readerPosition(){
 if(route.name!=='reader'||$scroll.scrollTop<2)return 0;
 const top=$scroll.getBoundingClientRect().top,lines=$$('.vline',$main);const k=lines.findIndex(l=>l.getBoundingClientRect().bottom>=top);
 if(k<0)return {end:true};
 return {n:k,d:Math.round(lines[k].getBoundingClientRect().top-top)};
}
function restoreReaderPosition(where){
 if(!where)return;
 if(where.end){$scroll.scrollTop=$scroll.scrollHeight;return}
 let el=$$('.vline',$main)[where.n];if(!el)return;
 $scroll.scrollTop+=el.getBoundingClientRect().top-$scroll.getBoundingClientRect().top-where.d;
}
// Screens and navigation. Back returns to the same list and scroll position.
function currentSnapshot(){
 const item={...route,top:$scroll.scrollTop};
 if(route.name==='home')item.shelf=$('#shelf')?.scrollLeft||0;
 if(route.name==='reader'){item.anchor=readerPosition();position[route.id]=item.anchor;store('position',position)}
 return item;
}
function openReader(id,replace=false){
 const p=poem(id);if(!p)return;
 const pool=route.pool?.includes(id)?route.pool:route.name==='audio'?tracks:isFour(p)?quads.map(p=>p.id):textsIn(p.book).filter(p=>!isFour(p)).map(q=>q.id);
 recent=[id,...recent.filter(i=>i!==id)].slice(0,50);store('recent',recent);
 navTo({name:'reader',id,pool,anchor:position[id]||0},replace);
}
function navTo(next,replace=false){
 if(modal)dismiss();const old=currentSnapshot();
 if(!replace)stack.push(old);if(stack.length>35)stack.shift();
 route=next;render();
}
function navTab(name){
 if(modal)dismiss();
 if(name===route.name){if($scroll.scrollTop>50){$scroll.scrollTo({top:0,behavior:reduced()});return}if(name==='audio')return}
 const old=currentSnapshot();
 if(old.name==='home')pageParams.home={slide:old.slide,shelf:old.shelf};
 stack=[];route={name,...pageParams[name]};render();
}
function back(){
 if(modal){dismiss();return}
 if(stack.length){currentSnapshot();route=stack.pop();render(false);return}
 if(route.name!=='home')navTab('home');else $scroll.scrollTo({top:0,behavior:reduced()});
}
function refresh(keepPosition=true){const prev=$scroll.scrollTop;route.top=keepPosition?prev:0;render(false,false)}
function render(focus=true,animate=true){
 const pages={home,library:libraryPage,book:bookDetail,quads:quatrains,reader,author,search:searchPage,archive,audio:()=>{route.pool=tracks.slice();return playerScene()},saved:savedView};
 $main.className='';$bar.innerHTML=header();$main.innerHTML=pages[route.name]();
 if(animate){void $main.clientWidth;$main.classList.add('arrive')}
 nav();setMini();archiveRows();
 if(route.name==='home')initSlide();
 if(route.name==='reader'&&route.anchor)restoreReaderPosition(route.anchor);else $scroll.scrollTop=route.top||0;
 if(route.name==='search'&&focus){const f=$('#needle');f.focus({preventScroll:true});f.setSelectionRange(f.value.length,f.value.length)}
 else if(focus&&route.name!=='search')$scroll.focus({preventScroll:true});
 updateTime();scrollWatch();
}
function scrollWatch(){
 $bar.classList.toggle('scrolled',$scroll.scrollTop>2);
 if(route.name==='reader'){
  const bar=$('#meter span');if(bar){const h=$scroll.scrollHeight-$scroll.clientHeight;bar.style.setProperty('--progress',(h>0?clamp($scroll.scrollTop/h*100,0,100):0)+'%')}
 }
}
$scroll.addEventListener('scroll',()=>{if(!scrollFrame)scrollFrame=requestAnimationFrame(()=>{scrollFrame=0;scrollWatch()})},{passive:true});
function pointTo(i){
 route.slide=clamp(i,0,daily.length-1);
 $$('.dot',$main).forEach((d,k)=>{d.classList.toggle('current',k===route.slide);d.setAttribute('aria-pressed',String(k===route.slide))});
 $$('.hero',$main).forEach((d,k)=>{d.setAttribute('aria-hidden',k===route.slide?'false':'true');$$('button:not(.heroHit)',d).forEach(b=>b.tabIndex=k===route.slide?0:-1)});
}
function slide(i,snap=false){
 const rail=$('#heroRail');if(!rail)return;const ix=(i+daily.length)%daily.length;
 rail.scrollTo({left:ix*rail.clientWidth,behavior:snap?'instant':reduced()});pointTo(ix);
}
function initSlide(){
 const rail=$('#heroRail'),shelf=$('#shelf');shelf.scrollLeft=route.shelf||0;
 slide(route.slide||0,true);
 rail.addEventListener('scroll',()=>{if(rail.isConnected&&route.name==='home'){const n=Math.round(rail.scrollLeft/rail.clientWidth);if(n!==route.slide)pointTo(n)}},{passive:true});
 $$('[data-swipe]',$main).forEach(makeDraggable);
}
function makeDraggable(el){
 let start=null,id=null,last=0,drag=false;
 el.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'||e.button!==0)return;
  start=e.clientX;id=e.pointerId;drag=false;last=el.scrollLeft;
 });
 el.addEventListener('pointermove',e=>{
  if(id!==e.pointerId||start===null)return;
  if(!drag&&Math.abs(e.clientX-start)>6){el.setPointerCapture?.(id);drag=true;el.classList.add('dragging')}
  if(drag){e.preventDefault();el.scrollLeft=last-(e.clientX-start)}
 });
 function end(e){
  if(id!==e.pointerId||start===null)return;
  if(drag){
   suppressClick=true;setTimeout(()=>{suppressClick=false},110);let q=el.scrollLeft;el.classList.remove('dragging');
   if(el.id==='heroRail'){let offset=last-q;let target=Math.round(last/el.clientWidth);if(Math.abs(offset)>28)target+=Math.sign(-offset);slide(clamp(target,0,daily.length-1))}
   else{const d=el.children[1].offsetLeft-el.children[0].offsetLeft;const amt=(q-last)/d;let step=Math.round(amt);if(step===0&&Math.abs(amt)>.13)step=Math.sign(amt);el.scrollTo({left:(Math.round(last/d)+step)*d,behavior:reduced()})}
  }
  start=null;drag=false;id=null;
 }
 ['pointerup','pointercancel','lostpointercapture'].forEach(t=>el.addEventListener(t,end));
 el.addEventListener('pointerleave',e=>{if(!drag)end(e)});
}
function toggleExpand(){
 const cur=currentSnapshot();document.body.classList.toggle('wide');route=cur;render(false,false);
}
function queryUpdate(q){
 route.q=q;route.show=40;const x=$('.clearX');if(x)x.hidden=!q;
 if(route.name==='search'){$main.innerHTML=searchPage();$scroll.scrollTop=0}
 else archiveRows();
}
function runSearch(q){const input=$('#needle');if(!input)return;input.value=q;queryUpdate(q);input.focus({preventScroll:true})}
function openIndex(b='',q=''){navTo({name:'archive',q,category:b,show:40})}
function goLibrary(segment){navTo({name:'library',...pageParams.library,segment})}

function openExternal(url){
 if(window.AndroidApp&&AndroidApp.openUrl)AndroidApp.openUrl(url);
 else window.open(url,'_blank','noopener');
}
function onAction(op,v,button){
 switch(op){
  case 'expand':toggleExpand();break;
  case 'back':back();break;
  case 'tab':navTab(v);break;
  case 'theme':chooseTheme(settings.theme==='dark'?settings.lastPaper:'dark');break;
  case 'color':case 'resize':case 'typeface':changeStyle(op,v);break;
  case 'settings':case 'source':case 'about':case 'photo':case 'archiveInfo':openModal(op,v);break;
  case 'picStep':turnPhoto(Number(v));break;
  case 'search':navTo({name:'search',q:''});break;
  case 'keyword':runSearch(v);break;
  case 'clear':runSearch('');break;
  case 'archive':openIndex(v);break;
  case 'archiveQuery':openIndex('',route.q);break;
  case 'resetArchive':route.category='';$('#category').value='';runSearch('');break;
  case 'nextBatch':{const old=$scroll.scrollTop;route.show=(route.show||40)+55;archiveRows();$scroll.scrollTop=old;break}
  case 'quads':navTo({name:'quads'});break;
  case 'book':navTo({name:'book',book:Number(v)});break;
  case 'library':goLibrary(v);break;
  case 'recent':navTo({name:'saved',segment:'recent'});break;
  case 'clearRecent':recent=[];store('recent',[]);refresh(false);notify('Рӯйхат пок шуд');break;
  case 'read':openReader(v);break;
  case 'adjacent':openReader(v,true);break;
  case 'save':favorite(v);break;
  case 'dismiss':dismiss();break;
  case 'segment':if(route.segment!==v){route.segment=v;refresh(false)}break;
  case 'order':route.alpha=!route.alpha;refresh(false);break;
  case 'filter':route.filter=v;refresh(false);break;
  case 'slide':slide(Number(v));break;
  case 'play':play(v);break;
  case 'loop':loop=!loop;audio.loop=loop;button.classList.toggle('active',loop);button.setAttribute('aria-pressed',String(loop));notify(loop?'Такрори сабт фаъол шуд':'Такрори сабт хомӯш шуд');break;
  case 'speed':{const r=[1,1.25,1.5,1.75,2,.75];rate=r[(r.indexOf(rate)+1)%r.length];audio.playbackRate=rate;button.textContent=rate+'×';break}
  case 'audioNext':nextTrack(1);break;
  case 'audioPrev':nextTrack(-1);break;
  case 'detailsAudio':navTo({name:'audio',fromReader:true});break;
  case 'closeAudio':stop();break;
  case 'share':shareText(v);break;
  case 'copyLink':copyLink();break;
  case 'open':openExternal(v);break;
 }
}
document.addEventListener('click',e=>{
 if(suppressClick){e.preventDefault();return}
 if(e.target===$sheet){dismiss();return}
 const b=e.target.closest('[data-do]');if(!b||b.disabled||modal&&!$sheet.contains(b))return;
 onAction(b.dataset.do,b.dataset.value||'',b);
});
document.addEventListener('input',e=>{
 if(e.target.matches('[data-search]'))queryUpdate(e.target.value);
 else if(e.target.hasAttribute('data-seek'))seekTo(e.target.dataset.seek,Number(e.target.value)/1000);
});
document.addEventListener('change',e=>{if(e.target.id==='category'){route.category=e.target.value;route.show=40;archiveRows()}});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){e.preventDefault();back();return}
 if(e.target.matches('input,textarea,select')){if(e.key==='Enter'&&e.target.matches('[data-search]'))e.target.blur();return}
 if(modal){
  if(e.key==='Tab'){
   const a=$$('button:not(:disabled),a,textarea',$sheet);if(!a.length)return;
   if(e.shiftKey&&e.target===a[0]){a[a.length-1].focus();e.preventDefault()}
   else if(!e.shiftKey&&e.target===a[a.length-1]){a[0].focus();e.preventDefault()}
  }
  if(modal.type==='photo'&&['ArrowLeft','ArrowRight'].includes(e.key))turnPhoto(e.key==='ArrowRight'?1:-1);
  return;
 }
 if((e.key==='/'||e.key.toLowerCase()==='k'&&(e.ctrlKey||e.metaKey))&&route.name!=='search'){e.preventDefault();navTo({name:'search',q:''});return}
 if(route.name==='home'&&['ArrowLeft','ArrowRight'].includes(e.key)&&!e.target.closest('.shelf')){e.preventDefault();slide(route.slide+(e.key==='ArrowRight'?1:-1))}
 else if(route.name==='audio'&&e.key===' '&&!e.target.closest('button')){e.preventDefault();play(now)}
});
window.addEventListener('resize',()=>{if(route.name==='home')slide(route.slide||0,true);scrollWatch()});
window.addEventListener('pagehide',()=>{currentSnapshot();audio.pause()});
initAppearance();tick();setInterval(tick,30000);render(false,false);
/* Splash screen: fade out once the first screen is rendered (safety timeout too). */
const hideSplash=()=>{const s=document.getElementById('splash');if(!s||s.classList.contains('hide'))return;s.classList.add('hide');setTimeout(()=>s.remove(),700)};
requestAnimationFrame(()=>setTimeout(hideSplash,450));
setTimeout(hideSplash,4000);
})();
