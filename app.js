import {createClient} from 'https://esm.sh/@supabase/supabase-js@2.49.8';
import {SUPABASE_URL,SUPABASE_ANON_KEY} from './config.js?v=20261227-restore-db';
const $=id=>document.getElementById(id), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const configured=SUPABASE_URL.startsWith('https://')&&!SUPABASE_URL.includes('YOUR_')&&!SUPABASE_ANON_KEY.includes('YOUR_');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const transient=e=>!e?.status||[408,429,500,502,503,504].includes(Number(e.status));
async function stableFetch(input,init={}){
 const method=(init.method||input?.method||'GET').toUpperCase(), retry=['GET','HEAD'].includes(method);
 for(let i=0;;i++){
  const controller=new AbortController(), parent=init.signal||input?.signal;
  const abort=()=>controller.abort();
  if(parent?.aborted)abort();else parent?.addEventListener('abort',abort,{once:true});
  const timer=setTimeout(abort,12000);
  try{
   const response=await fetch(input,{...init,signal:controller.signal});
   if(!retry||!response.ok&&![408,429,500,502,503,504].includes(response.status))return response;
   if(response.ok){const body=await response.arrayBuffer();return new Response(body.byteLength?body:null,{status:response.status,statusText:response.statusText,headers:response.headers})}
   if(i>=2)return response;
  }catch(e){if(!retry||i>=2||parent?.aborted)throw e}
  finally{clearTimeout(timer);parent?.removeEventListener('abort',abort)}
  await sleep(500*2**i);
 }
}
const db=configured?createClient(SUPABASE_URL,SUPABASE_ANON_KEY,{global:{fetch:stableFetch}}):null;
const defaults={
 recruitment:{headline:'СОБР',subtitle:'ВЫБОР СИЛЬНЕЙШИХ',text:'Не каждый готов принять вызов. Здесь ценят дисциплину, командную работу и способность действовать уверенно в сложной ситуации.',image:'sobr-hero-red.png',features:[{title:'ДИСЦИПЛИНА',text:'Профессиональная подготовка и порядок.'},{title:'БРАТСТВО',text:'Поддержка команды и взаимовыручка.'},{title:'РАЗВИТИЕ',text:'Новые задачи и возможности.'}],ctaTitle:'ТВОЁ МЕСТО МОЖЕТ БЫТЬ ЗДЕСЬ',ctaText:'Изучи правила, проверь свои знания и сделай первый шаг к вступлению в СОБР округа Лубянка.',ctaLabel:'К экзаменам →',ctaUrl:''},
 roster:[],photos:[{id:'a',title:'СОБР — Выбор сильнейших',url:'sobr-team.png'},{id:'b',title:'Постер СОБР',url:'sobr-poster.png'}],
 laws:[{id:'uk',title:'УК РФ',url:'https://pravo.gov.ru/',description:'Уголовное законодательство'},{id:'koap',title:'КоАП РФ',url:'https://pravo.gov.ru/',description:'Административное законодательство'},{id:'secret',title:'Государственная тайна',url:'https://pravo.gov.ru/',description:'Законодательство о государственной тайне'},{id:'defense',title:'Об обороне',url:'https://pravo.gov.ru/',description:'Федеральное законодательство об обороне'},{id:'police',title:'О полиции',url:'https://pravo.gov.ru/',description:'Федеральное законодательство о полиции'},{id:'guard',title:'О войсках национальной гвардии',url:'https://pravo.gov.ru/',description:'Законодательство о Росгвардии'},{id:'zato',title:'О ЗАТО',url:'https://pravo.gov.ru/',description:'Законодательство о закрытых административно-территориальных образованиях'}],
 tests:[{id:'intro',title:'Вступительный экзамен СОБР',pass:80,minutes:15,questions:[]}],tabs:[]};
let data=structuredClone(defaults),user=null,role=null,section='recruitment',testActive=null;
function notice(s){$('status').textContent=s;setTimeout(()=>{if($('status').textContent===s)$('status').textContent=''},6000)}
const navGroups={docs:'Документация',training:'Подготовка',operations:'Операции',other:'Другое'};
let currentPage='landing',currentCustom=null,navSignature=null;
function tabCategory(tab){
 if(Object.hasOwn(navGroups,tab.category))return tab.category;
 const title=String(tab.title||'').trim().toLowerCase().replace(/ё/g,'е');
 if(/устав|обязанност|этик|закон|документ|регламент|правила/.test(title))return 'docs';
 if(/форм[аы]|отработк|подготовк|тренировк|кто/.test(title))return 'training';
 if(/поставок|поставк|ограблен|операци/.test(title))return 'operations';
 return 'other';
}
function closeGroups(except=null){document.querySelectorAll('.nav-group-toggle').forEach(button=>{if(button===except)return;button.setAttribute('aria-expanded','false');const panel=document.getElementById(button.getAttribute('aria-controls'));if(panel)panel.hidden=true})}
function closeNav(){closeGroups();$('navLinks').classList.remove('is-open');$('navToggle').setAttribute('aria-expanded','false')}
function updateActiveNav(){
 document.querySelectorAll('.site-header [data-page],.site-header [data-custom]').forEach(button=>{
 const active=button.hasAttribute('data-page')?button.dataset.page===currentPage:currentPage==='custom'&&button.dataset.custom===currentCustom;
 button.classList.toggle('is-active',active);if(active)button.setAttribute('aria-current','page');else button.removeAttribute('aria-current');
 });
 document.querySelectorAll('.nav-group').forEach(group=>group.querySelector('.nav-group-toggle').classList.toggle('is-active',!!group.querySelector('.nav-dropdown .is-active')));
}
function page(name){currentPage=name;if(name!=='custom')currentCustom=null;document.querySelectorAll('main > section').forEach(e=>e.classList.toggle('hidden',e.id!==name));closeNav();updateActiveNav();window.scrollTo(0,0);if(name==='admin')showAdmin()}
function drawPublicNav(){
 const tabs=Array.isArray(data.tabs)?data.tabs:[];
 const signature=JSON.stringify(tabs.map(t=>[t.id,t.title,tabCategory(t)]));
 if(signature!==navSignature){
  const groups={docs:[{page:'laws',title:'Законы'}],training:[],operations:[],other:[]};
  tabs.forEach(t=>groups[tabCategory(t)].push({custom:t.id,title:t.title}));
  $('customNav').innerHTML=Object.entries(navGroups).filter(([id])=>groups[id].length).map(([id,label])=>`<div class="nav-group"><button type="button" class="nav-group-toggle" aria-expanded="false" aria-controls="nav-group-${id}">${label}<span class="nav-chevron" aria-hidden="true"></span></button><div class="nav-dropdown" id="nav-group-${id}" hidden>${groups[id].map(item=>`<button type="button" ${item.page?'data-page="'+esc(item.page)+'"':'data-custom="'+esc(item.custom)+'"'}>${esc(item.title)}</button>`).join('')}</div></div>`).join('');
  navSignature=signature;
 }
 updateActiveNav();
}
$('navToggle').onclick=()=>{const open=!$('navLinks').classList.contains('is-open');$('navLinks').classList.toggle('is-open',open);$('navToggle').setAttribute('aria-expanded',String(open));if(!open)closeGroups()};
document.querySelector('.site-header').addEventListener('click',event=>{
 const button=event.target.closest('button');if(!button)return;
 if(button.classList.contains('nav-group-toggle')){
  const open=button.getAttribute('aria-expanded')!=='true';closeGroups(button);button.setAttribute('aria-expanded',String(open));document.getElementById(button.getAttribute('aria-controls')).hidden=!open;return;
 }
 if(button.hasAttribute('data-page')){page(button.dataset.page);return}
 if(button.hasAttribute('data-custom')){
  const t=(data.tabs||[]).find(x=>String(x.id)===button.dataset.custom);if(!t)return;
  currentCustom=String(t.id);$('customTitle').textContent=t.title;$('customBody').innerHTML=formatTabBody(t.body);page('custom');
 }
});
document.addEventListener('click',event=>{if(!event.target.closest('.site-header'))closeNav()});
document.addEventListener('keydown',event=>{if(event.key!=='Escape')return;const open=document.querySelector('.nav-group-toggle[aria-expanded="true"]');if(open){closeGroups();open.focus()}else if($('navLinks').classList.contains('is-open')){closeNav();$('navToggle').focus()}});

function urlOk(u){try{let x=new URL(u,location.href);return ['https:','http:'].includes(x.protocol)}catch{return false}}
let fetching=false;
async function fetchAll(){if(!db||fetching)return;fetching=true;try{const {data:rows,error}=await db.from('site_data').select('key,value');if(error){notice('Ошибка загрузки базы: '+error.message);return}data=structuredClone(defaults);for(const r of rows)if(Object.hasOwn(data,r.key))data[r.key]=r.value;render()}catch(e){notice('Нет соединения с базой. Повторим автоматически.')}finally{fetching=false}}
async function save(key,value){if(!db)throw Error('Сначала подключите Supabase в config.js');const {error}=await db.from('site_data').upsert({key,value,updated_at:new Date().toISOString()});if(error)throw error;data[key]=value;render();notice('Сохранено в общей базе')}
function photoButton(src,title='Фотография',inline=false){
 if(!src||!urlOk(src))return '';
 return `<button type="button" class="photo-thumb${inline?' inline-photo':''}" data-photo-src="${esc(src)}" data-photo-title="${esc(title||'Фотография')}" aria-label="Открыть фото: ${esc(title||'Фотография')}"><img src="${esc(src)}" alt="${esc(title||'Фотография')}" loading="lazy"></button>`;
}
let photoSet=[],photoIndex=0;
function showPhoto(index){
 if(!photoSet.length)return;
 photoIndex=(index+photoSet.length)%photoSet.length;const {src,title}=photoSet[photoIndex],image=$('photoViewImage');
 $('photoViewError').classList.add('hidden');image.classList.remove('hidden');image.alt=title;image.src=src;$('photoViewCaption').textContent=title;
 $('photoViewCount').textContent=photoSet.length>1?`${photoIndex+1} / ${photoSet.length}`:'';
 for(const id of ['photoPrev','photoNext'])$(id).classList.toggle('hidden',photoSet.length<2);
}
document.addEventListener('click',event=>{
 const button=event.target.closest?.('[data-photo-src]');if(!button)return;
 const root=button.closest('#photoGrid,.formatted-text')||button.parentElement;
 const buttons=[...root.querySelectorAll('[data-photo-src]')];photoSet=buttons.map(b=>({src:b.dataset.photoSrc,title:b.dataset.photoTitle||'Фотография'}));showPhoto(Math.max(0,buttons.indexOf(button)));
 const dialog=$('photoViewer');if(!dialog.open)dialog.showModal();
});
$('photoClose').onclick=()=>$('photoViewer').close();
$('photoPrev').onclick=()=>showPhoto(photoIndex-1);$('photoNext').onclick=()=>showPhoto(photoIndex+1);
$('photoViewer').addEventListener('click',event=>{if(event.target===$('photoViewer'))$('photoViewer').close()});
$('photoViewer').addEventListener('keydown',event=>{if(event.key==='ArrowLeft'){event.preventDefault();showPhoto(photoIndex-1)}else if(event.key==='ArrowRight'){event.preventDefault();showPhoto(photoIndex+1)}});
$('photoViewImage').addEventListener('error',()=>{$('photoViewImage').classList.add('hidden');$('photoViewError').classList.remove('hidden')});
$('photoViewer').addEventListener('close',()=>{$('photoViewImage').removeAttribute('src');photoSet=[]});
function formatTabBody(raw){
 const source=String(raw??'').replace(/\r\n?/g,'\n');
 const safeLink=(label,url,embed=false)=>{
  try{const parsed=new URL(url);if(!['http:','https:'].includes(parsed.protocol))return esc(label);if(embed||/\.(?:jpe?g|png|webp|gif|avif)$/i.test(parsed.pathname))return photoButton(parsed.href,label===url?'Фотография':label,true);return `<a href="${esc(parsed.href)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`}catch{return esc(label)}
 };
 const inline=s=>{
  const tokens=/`([^`\n]+)`|\*\*([^*\n]+)\*\*|__([^_\n]+)__|\*([^*\n]+)\*|_([^_\n]+)_|(!?)\[([^\]\n]*)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>]+?)(?=[.,!?;:]?(?:\s|$)|[<>])/g;
  let out='',last=0;
  for(const m of s.matchAll(tokens)){
   out+=esc(s.slice(last,m.index));
   if(m[1]!==undefined)out+=`<code>${esc(m[1])}</code>`;
   else if(m[2]!==undefined||m[3]!==undefined)out+=`<strong>${esc(m[2]??m[3])}</strong>`;
   else if(m[4]!==undefined||m[5]!==undefined)out+=`<em>${esc(m[4]??m[5])}</em>`;
   else out+=safeLink(m[7]??m[9],m[8]??m[9],m[6]==='!');
   last=m.index+m[0].length;
  }
  return out+esc(s.slice(last));
 };
 const lines=text=>{
  if(!text)return '';
  // Discord text pasted as one line can still contain explicit "# - " headings.
  return text.replace(/[ \t]+(?=#{1,6}[ \t]+-[ \t]+)/g,'\n')
   .split('\n').map(line=>{
    const heading=line.match(/^ {0,3}(#{1,6})[ \t]+(?:-[ \t]+)?(.+)$/);
    if(heading&&heading[2].length<=120){const level=Math.min(heading[1].length+1,6);return `<h${level}>${inline(heading[2])}</h${level}>`}
    if(heading)return `<div class="formatted-line">${inline(heading[2])}</div>`;
    return `<div class="formatted-line">${inline(line)||'&#8203;'}</div>`;
   }).join('');
 };
 // Fenced Discord/Markdown blocks may be inline or on their own lines.
 let html='',last=0;
 for(const block of source.matchAll(/```([\s\S]*?)```/g)){
  html+=lines(source.slice(last,block.index).replace(/\n$/,''));
  html+=`<pre><code>${esc(block[1].replace(/^\n|\n$/g,''))}</code></pre>`;
  last=block.index+block[0].length;
 }
 return html+lines(source.slice(last).replace(last?/^\n/:/$^/,''));
}
function bindTabPreview(container){
 for(const field of container.querySelectorAll('textarea[data-key="body"],textarea[data-key="description"],textarea[data-r],textarea[data-feature]')){
  if(field.dataset.formatBound)continue;field.dataset.formatBound='1';
  const controls=document.createElement('div');controls.className='format-tools actions';
  const add=document.createElement('button');add.type='button';add.className='secondary';add.textContent='+ Новый абзац';
  const hint=document.createElement('span');hint.className='muted small';hint.textContent='Shift + Enter — перенос строки';
  const photo=document.createElement('button');photo.type='button';photo.className='secondary';photo.textContent='+ Вставить фото';
  const fileInput=document.createElement('input');fileInput.type='file';fileInput.accept='image/jpeg,image/png,image/webp';fileInput.hidden=true;
  controls.append(add,photo,fileInput,hint);
  const preview=document.createElement('div');preview.className='card format-preview';const title=document.createElement('h3');title.textContent='Предпросмотр';
  const body=document.createElement('div');body.className='formatted-text';preview.append(title,body);
  field.closest('label').after(controls,preview);
  const refresh=()=>{body.innerHTML=formatTabBody(field.value)||'<span class="muted">Введите текст</span>'};
  const insert=text=>{field.focus();field.setRangeText(text,field.selectionStart,field.selectionEnd,'end');field.dispatchEvent(new Event('input',{bubbles:true}))};
  photo.addEventListener('mousedown',event=>event.preventDefault());photo.addEventListener('click',()=>fileInput.click());
  fileInput.addEventListener('change',async()=>{const file=fileInput.files[0];if(!file)return;const start=field.selectionStart,end=field.selectionEnd;photo.disabled=true;photo.textContent='Загрузка…';try{const url=await upload(file);if(field.isConnected){field.setSelectionRange(start,end);insert('\n\n![Фотография]('+url+')\n\n');notice('Фото загружено. Сохраните изменения.')}}catch(err){notice(err.message)}finally{fileInput.value='';photo.disabled=false;photo.textContent='+ Вставить фото'}});
  add.addEventListener('mousedown',event=>event.preventDefault());add.addEventListener('click',()=>insert('\n\n'));
  field.addEventListener('keydown',event=>{if(event.key==='Enter'&&event.shiftKey&&!event.isComposing){event.preventDefault();insert('\n')}});
  field.addEventListener('input',refresh);refresh();
 }
}
function render(){const r=data.recruitment;$('heroTitle').innerHTML=`${esc(r.headline)}<br><span>${esc(r.subtitle)}</span>`;$('heroText').innerHTML=formatTabBody(r.text);$('hero').style.backgroundImage=`linear-gradient(90deg,#070a12f7,#070a1290,#070a1210),url(${JSON.stringify(r.image||'sobr-hero-red.png')})`;
$('features').innerHTML=(r.features||[]).map(f=>`<div class="card"><h2>${esc(f.title)}</h2><div class="formatted-text">${formatTabBody(f.text)}</div></div>`).join('');$('ctaTitle').textContent=r.ctaTitle;$('ctaText').innerHTML=formatTabBody(r.ctaText);$('ctaButton').textContent=r.ctaLabel||'К экзаменам →';
$('rosterRows').innerHTML=(data.roster||[]).map(x=>`<tr><td>${esc(x.nick)}</td><td>${esc(x.callsign)}</td><td>${esc(x.rank)}</td><td>${esc(x.militaryRank||"—")}</td></tr>`).join('');
$('lawCards').innerHTML=(data.laws||[]).map(x=>`<div class="card"><h2>${esc(x.title)}</h2><div class="formatted-text">${formatTabBody(x.description)}</div>${urlOk(x.url)?`<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">Открыть закон</a>`:''}</div>`).join('');
$('photoGrid').innerHTML=(data.photos||[]).map(x=>`<div class="card">${photoButton(x.url,x.title)}<h3>${esc(x.title||'Фотография')}</h3></div>`).join('')||'<p class="muted">Фотографии пока не добавлены.</p>';
$('testCatalog').innerHTML=(data.tests||[]).map(x=>`<div class="card"><h2>${esc(x.title)}</h2><p>${x.questions?.length||0} вопросов • порог ${Number(x.pass)||80}%</p><button data-test="${esc(x.id)}">Начать</button></div>`).join('');document.querySelectorAll('[data-test]').forEach(b=>b.onclick=()=>startTest(b.dataset.test));
drawPublicNav();
}
$('ctaButton').onclick=()=>{const u=data.recruitment.ctaUrl;if(u&&urlOk(u))window.open(u,'_blank','noopener,noreferrer');else page('tests')};
function correctAnswers(q){const raw=q.correct??q.answer??0;return [...new Set((Array.isArray(raw)?raw:[raw]).map(Number))]}
function startTest(id){const t=data.tests.find(x=>x.id===id);if(!t)return;if(!t.questions?.length){notice('В этом экзамене пока нет вопросов');return}testActive=t;const div=$('testRunner');div.classList.remove('hidden');div.innerHTML=`<h2>${esc(t.title)}</h2><label>Игровой ник<input id="examNick" maxlength="60" required></label>${t.questions.map((q,i)=>`<fieldset class="card"><legend>${i+1}. ${esc(q.text)}</legend>${correctAnswers(q).length>1?'<p class="muted">Выберите все правильные ответы</p>':''}${(q.options||[]).map((o,j)=>`<label><input style="width:auto" type="${correctAnswers(q).length>1?'checkbox':'radio'}" name="q${i}" value="${j}"> ${esc(o)}</label>`).join('')}</fieldset>`).join('')}<button id="submitTest">Завершить экзамен</button>`;div.scrollIntoView();$('submitTest').onclick=submitTest}
async function submitTest(){const nick=$('examNick').value.trim();if(nick.length<2)return notice('Укажите игровой ник');const qs=testActive.questions;let score=0;for(let i=0;i<qs.length;i++){const v=[...document.querySelectorAll(`input[name=q${i}]:checked`)].map(x=>Number(x.value));if(!v.length)return notice('Ответьте на все вопросы');const c=correctAnswers(qs[i]);if(v.length===c.length&&v.every(x=>c.includes(x)))score++}const percent=Math.round(score/qs.length*100);$('testRunner').innerHTML=`<h2>Результат: ${score}/${qs.length} (${percent}%)</h2><p>${percent>=testActive.pass?'Экзамен сдан':'Экзамен не сдан'}</p>`;if(db){const {error}=await db.from('exam_results').insert({test_id:testActive.id,nickname:nick,score,total:qs.length});if(error)notice('Результат показан, но не записан: '+error.message)}}
let adminRequest=0,recovering=false;
function showRecovery(){
 ++adminRequest;recovering=true;currentPage='admin';currentCustom=null;closeNav();updateActiveNav();document.querySelectorAll('main > section').forEach(e=>e.classList.toggle('hidden',e.id!=='admin'));$('authCard').classList.add('hidden');$('adminPanel').classList.add('hidden');$('recoveryCard').classList.remove('hidden');window.scrollTo(0,0);
}
async function showAdmin(){
 if(recovering){showRecovery();return}
 $('recoveryCard').classList.add('hidden');
 const request=++adminRequest;
 const hide=()=>{$('authCard').classList.remove('hidden');$('adminPanel').classList.add('hidden')};
 if(!db){hide();notice('Укажите Supabase URL и publishable key в config.js');return}
 try{
  const {data:auth,error:authError}=await db.auth.getUser();
  if(request!==adminRequest)return;
  if(authError&&authError.name!=='AuthSessionMissingError')throw authError;
  const u=auth?.user;user=u;role=null;
  if(!u){hide();return}
  const {data:p,error}=await db.from('profiles').select('role').eq('id',u.id).maybeSingle();
  if(request!==adminRequest)return;
  if(error)throw error;
  role=p?.role||null;
  if(!['owner','high','low'].includes(role)){role=null;hide();notice('Роль не назначена. Обратитесь к владельцу.');return}
  $('authCard').classList.add('hidden');$('adminPanel').classList.remove('hidden');
  $('currentUser').textContent=`${u.email} • ${role==='owner'?'Владелец':role==='high'?'Высокий уровень':'Низкий уровень'}`;drawEditorNav()
 }catch(e){if(request!==adminRequest)return;role=null;hide();notice('Не удалось проверить доступ: '+(e.message||'ошибка сети')+'. Повторите подключение.')}
}

$('login').onclick=async()=>{if(!db)return;if(!$('email').value.trim()||!$('password').value){notice('Введите email и пароль');return}if(!$('email').validity.valid){notice('Введите корректный email');return}const b=$('login');b.disabled=true;try{const {error}=await db.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});if(error)throw error;await showAdmin()}catch(e){notice('Ошибка входа: '+e.message)}finally{b.disabled=false}};
$('forgotPassword').onclick=async()=>{
 if(!db)return;const field=$('email'),email=field.value.trim(),msg=$('resetMessage');
 if(!email||!field.validity.valid){msg.textContent='Укажите email своего аккаунта.';field.focus();return}
 const b=$('forgotPassword');b.disabled=true;msg.textContent='Отправляем ссылку…';
 try{const {error}=await db.auth.resetPasswordForEmail(email,{redirectTo:'https://sobr-lubyanka.com/'});if(error)throw error;
 msg.textContent='Если этот email зарегистрирован, письмо со ссылкой поступит на почту. Проверьте также папку «Спам».';
 }catch(e){msg.textContent='Не удалось отправить письмо. '+(e.message||'Попробуйте позже.')}finally{b.disabled=false}
};
$('changePassword').onclick=()=>showRecovery();
$('cancelRecovery').onclick=()=>{recovering=false;$('recoveryPassword').value='';$('confirmPassword').value='';$('recoveryMessage').textContent='';showAdmin()};
$('saveNewPassword').onclick=async()=>{
 if(!db||!recovering)return;
 const password=$('recoveryPassword').value,confirm=$('confirmPassword').value,msg=$('recoveryMessage'),b=$('saveNewPassword');
 if(password.length<12){msg.textContent='Пароль должен содержать не менее 12 символов.';return}
 if(password!==confirm){msg.textContent='Пароли не совпадают.';return}
 b.disabled=true;msg.textContent='Сохраняем новый пароль…';
 try{
  const {data:auth,error:authError}=await db.auth.getUser();if(authError||!auth?.user)throw Error('Ссылка недействительна или истекла. Запросите новую.');
  const {error}=await db.auth.updateUser({password});if(error)throw error;
  $('recoveryPassword').value='';$('confirmPassword').value='';$('recoveryMessage').textContent='';recovering=false;
  await db.auth.signOut({scope:'local'});$('password').value='';await showAdmin();$('resetMessage').textContent='Пароль изменён. Войдите с новым паролем.';
 }catch(e){msg.textContent=e.message||'Не удалось изменить пароль.'}finally{b.disabled=false}
};
const reconnect=document.createElement('button');reconnect.type='button';reconnect.textContent='Повторить подключение';reconnect.className='secondary';$('authCard').append(reconnect);reconnect.onclick=async()=>{reconnect.disabled=true;try{await showAdmin();await fetchAll()}finally{reconnect.disabled=false}};
window.addEventListener('online',()=>{fetchAll();if(!$('admin').classList.contains('hidden'))showAdmin()});
$('signup').onclick=async()=>{if(!db)return;if(!$('email').value.trim()||!$('password').value){notice('Введите email и пароль');return}if(!$('email').validity.valid){notice('Введите корректный email');return}const {error}=await db.auth.signUp({email:$('email').value.trim(),password:$('password').value});notice(error?error.message:'Регистрация отправлена. Подтвердите email, затем назначьте владельца через SQL.')};
$('logout').onclick=async()=>{++adminRequest;try{const {error}=await db.auth.signOut();if(error)throw error;user=null;role=null;showAdmin()}catch(e){notice('Ошибка выхода: '+e.message)}};
function drawEditorNav(){const names={recruitment:'Агитация',roster:'Личный состав',photos:'Фотографии',laws:'Законы',tests:'Экзамены',tabs:'Вкладки',results:'Результаты',users:'Администраторы'};const keys=role==='low'?['roster','photos']:['recruitment','roster','photos','laws','tests','tabs','results',...(role==='owner'?['users']:[])];$('editorNav').innerHTML=keys.map(k=>`<button class="${section===k?'':'secondary'}" data-editor="${k}">${names[k]}</button>`).join('');document.querySelectorAll('[data-editor]').forEach(b=>b.onclick=()=>{section=b.dataset.editor;drawEditorNav()});if(!keys.includes(section))section=keys[0];drawEditor()}
function field(name,value,type='text'){return `<label>${esc(name)}${type==='textarea'?`<textarea data-field="${esc(name)}">${esc(value)}</textarea>`:`<input data-field="${esc(name)}" type="${type}" value="${esc(value)}">`}</label>`}
function categoryField(value='auto'){
 const options=[['auto','Автоматически по названию'],...Object.entries(navGroups)];
 const selected=Object.hasOwn(navGroups,value)?value:'auto';
 return `<select data-key="category">${options.map(([id,label])=>`<option value="${id}" ${id===selected?'selected':''}>${esc(label)}</option>`).join('')}</select>`;
}
function drawEditor(){const e=$('editor');if(section==='recruitment'){const r=data.recruitment;e.innerHTML=`<h2>Редактирование агитации</h2>${[['Заголовок','headline'],['Подзаголовок','subtitle'],['Описание','text'],['Заголовок нижнего блока','ctaTitle'],['Текст нижнего блока','ctaText'],['Название кнопки','ctaLabel'],['Ссылка кнопки (необязательно)','ctaUrl']].map(([label,k])=>`<label>${label}<${k==='text'||k==='ctaText'?'textarea':'input'} data-r="${k}" ${k==='text'||k==='ctaText'?'':'type="text" value="'+esc(r[k])+'"'}>${k==='text'||k==='ctaText'?esc(r[k]):''}${k==='text'||k==='ctaText'?'</textarea>':''}</label>`).join('')}<h3>Преимущества</h3>${r.features.map((f,i)=>`<label>Преимущество ${i+1} — заголовок<input data-feature="${i}" data-prop="title" value="${esc(f.title)}"></label><label>Описание<textarea data-feature="${i}" data-prop="text">${esc(f.text)}</textarea></label>`).join('')}<label>Ссылка на изображение<input id="heroImage" value="${esc(r.image)}"></label><label>Или загрузить изображение (до 5 МБ)<input id="heroUpload" type="file" accept="image/jpeg,image/png,image/webp"></label><button id="saveRecruit">Сохранить агитацию</button>`;bindTabPreview(e);$('saveRecruit').onclick=async()=>{try{const next=structuredClone(r);e.querySelectorAll('[data-r]').forEach(x=>next[x.dataset.r]=x.value);e.querySelectorAll('[data-feature]').forEach(x=>next.features[Number(x.dataset.feature)][x.dataset.prop]=x.value);next.image=$('heroImage').value.trim()||'sobr-hero-red.png';if($('heroUpload').files[0])next.image=await upload($('heroUpload').files[0]);if(next.ctaUrl&&!urlOk(next.ctaUrl))throw Error('Некорректная ссылка кнопки');await save('recruitment',next)}catch(err){notice(err.message)}};return}
if(section==='users'){usersEditor();return}if(section==='results'){resultsEditor();return}if(section==='tests'){testsEditor();return}if(section==='tabs'){tabsEditor();return}
const key=section,items=data[key]||[];const schemas={roster:[['nick','Игровой ник'],['callsign','Позывной'],['rank','Должность'],['militaryRank','Звание']],photos:[['title','Название'],['url','Ссылка на фото']],laws:[['title','Название'],['description','Описание'],['url','Ссылка']],tests:[['title','Название'],['pass','Порог (%)'],['minutes','Время (мин)'],['questions','Вопросы (JSON)']],tabs:[['title','Название'],['category','Категория в меню'],['body','Содержимое']]};
e.innerHTML=`<h2>${{roster:'Личный состав',photos:'Фотографии',laws:'Законы',tests:'Экзамены',tabs:'Вкладки'}[key]}</h2><p class="muted">Выберите запись для редактирования или создайте новую.</p><div id="itemList"></div><h3 id="formHeading">Новая запись</h3><div id="editFields"></div>${key==='photos'?'<label>Загрузить фото (до 5 МБ)<input type="file" id="itemUpload" accept="image/jpeg,image/png,image/webp"></label>':''}<div class="actions"><button id="saveItem">Сохранить</button><button class="secondary" id="clearItem">Очистить</button></div>`;
let editing=null;const reset=()=>{editing=null;$('formHeading').textContent='Новая запись';$('editFields').innerHTML=schemas[key].map(([k,label])=>`<label>${label}${k==='category'?categoryField():k==='questions'||k==='body'||k==='description'?`<textarea data-key="${k}"></textarea>`:`<input data-key="${k}" value="">`}</label>`).join('');if(key==='tabs'||key==='laws')bindTabPreview($('editFields'))};
const list=()=>{$('itemList').innerHTML=items.map((x,i)=>`<div class="item row"><strong>${esc(x.title||x.nick||'Запись')}</strong><div class="actions"><button class="secondary" data-edit="${i}">Изменить</button><button class="danger" data-delete="${i}">Удалить</button></div></div>`).join('');e.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>{editing=Number(b.dataset.edit);$('formHeading').textContent='Редактирование';$('editFields').innerHTML=schemas[key].map(([k,label])=>`<label>${label}${k==='category'?categoryField(items[editing][k]):k==='questions'||k==='body'||k==='description'?`<textarea data-key="${k}">${esc(k==='questions'?JSON.stringify(items[editing][k]||[],null,2):items[editing][k])}</textarea>`:`<input data-key="${k}" value="${esc(items[editing][k])}">`}</label>`).join('');if(key==='tabs'||key==='laws')bindTabPreview($('editFields'))});e.querySelectorAll('[data-delete]').forEach(b=>b.onclick=async()=>{if(!confirm('Удалить запись?'))return;try{const a=items.filter((_,i)=>i!==Number(b.dataset.delete));await save(key,a);drawEditor()}catch(err){notice(err.message)}})};
reset();list();$('clearItem').onclick=reset;$('saveItem').onclick=async()=>{try{const x=editing===null?{id:crypto.randomUUID()}:structuredClone(items[editing]);e.querySelectorAll('[data-key]').forEach(input=>{let v=input.dataset.key==='body'?input.value:input.value.trim();if(input.dataset.key==='questions')v=JSON.parse(v||'[]');if(['pass','minutes'].includes(input.dataset.key))v=Number(v);x[input.dataset.key]=v});if(key==='photos'&&$('itemUpload').files[0]){const file=$('itemUpload').files[0];x.url=await upload(file);if(!x.title)x.title=file.name.replace(/\.[^.]+$/,'')}if(key==='photos'&&!urlOk(x.url))throw Error('Укажите URL фотографии или загрузите файл');if(key==='laws'&&!urlOk(x.url))throw Error('Некорректная ссылка');if(key==='tests'&&!Array.isArray(x.questions))throw Error('Вопросы должны быть массивом JSON');const next=[...items];if(editing===null)next.push(x);else next[editing]=x;await save(key,next);drawEditor()}catch(err){notice(err.message)}}}

// Publish text and photos straight into a selected menu section.
function mergeTabInformation(existing,addition){
 const previous=String(existing??'');
 return !previous.trim()?addition:previous+(previous.endsWith('\n\n')?'':previous.endsWith('\n')?'\n':'\n\n')+addition;
}
function tabsEditor(){
 if(!['owner','high'].includes(role))return;
 const e=$('editor');
 const canEdit=()=>['owner','high'].includes(role)&&section==='tabs'&&e.contains(form);
 const groupOptions=Object.entries(navGroups).map(([id,label])=>`<option value="${id}">${esc(label)}</option>`).join('');
 e.innerHTML=`<h2>Вкладки и информация</h2>
  <div class="publish-panel" id="publishPanel">
   <h3 id="publishHeading">Добавить информацию</h3>
   <div class="publish-grid">
    <label>Действие<select id="publishMode"><option value="new">Создать новую вкладку</option><option value="append">Дополнить существующую вкладку</option><option value="edit" disabled>Редактировать вкладку</option></select></label>
    <label>Куда разместить<select id="publishCategory"><option value="">Выберите категорию</option>${groupOptions}</select></label>
   </div>
   <label id="publishTargetWrap" class="hidden">Существующая вкладка<select id="publishTarget"></select></label>
   <label id="publishTitleWrap">Название вкладки<input id="publishTitle" placeholder="Например, памятка сотрудника"></label>
   <div id="publishBodyField"><label id="publishBodyLabel">Содержимое<textarea id="publishBody" data-key="body" placeholder="Текст, ссылки и фотографии"></textarea></label></div>
   <div class="actions"><button type="button" id="publishSave">Опубликовать</button><button type="button" class="secondary" id="publishCancel">Очистить</button></div>
   <p id="publishFeedback" class="muted small" role="status" aria-live="polite"></p>
  </div>
  <h3>Существующие вкладки</h3><div id="publishList"></div>`;
 const form=$('publishPanel'),mode=$('publishMode'),category=$('publishCategory'),target=$('publishTarget'),title=$('publishTitle'),body=$('publishBody'),feedback=$('publishFeedback'),submit=$('publishSave');
 const editOption=mode.querySelector('option[value="edit"]');
 let editingId=null,editSnapshot=null,busy=false;
 const allTabs=()=>Array.isArray(data.tabs)?data.tabs:[];
 const say=(message,isError=false)=>{feedback.textContent=message;feedback.classList.toggle('publish-error',isError)};
 const refreshTargets=()=>{
  const selected=target.value;
  const tabs=allTabs().filter(t=>tabCategory(t)===category.value);
  target.innerHTML='<option value="">Выберите вкладку</option>'+tabs.map(t=>`<option value="${esc(t.id)}">${esc(t.title)}</option>`).join('');
  if(tabs.some(t=>String(t.id)===selected))target.value=selected;
 };
 const sync=()=>{
  const append=mode.value==='append',edit=mode.value==='edit';
  $('publishHeading').textContent=edit?'Редактировать вкладку':'Добавить информацию';
  $('publishTargetWrap').classList.toggle('hidden',!append);
  $('publishTitleWrap').classList.toggle('hidden',append);
  $('publishBodyLabel').firstChild.textContent=append?'Новая информация (добавится в конец)':'Содержимое';
  submit.textContent=edit?'Сохранить изменения':append?'Добавить информацию':'Опубликовать';
  $('publishCancel').textContent=edit?'Отмена':'Очистить';
  if(append)refreshTargets();
  submit.disabled=busy||!category.value||(append&&!target.value);
 };
 const clear=()=>{
  editingId=null;editSnapshot=null;mode.value='new';editOption.disabled=true;category.value='';target.value='';title.value='';body.value='';body.dispatchEvent(new Event('input',{bubbles:true}));say('');sync();
 };
 const start=(tab,action)=>{
  if(busy)return;
  editingId=action==='edit'?String(tab.id):null;editSnapshot=action==='edit'?JSON.stringify([tab.title,tab.category,tab.body]):null;
  editOption.disabled=action!=='edit';mode.value=action;category.value=tabCategory(tab);
  title.value=action==='edit'?String(tab.title||''):'';
  body.value=action==='edit'?String(tab.body||''):'';
  body.dispatchEvent(new Event('input',{bubbles:true}));
  sync();if(action==='append'){target.value=String(tab.id);sync()}
  say('');form.scrollIntoView({block:'start',behavior:'smooth'});body.focus({preventScroll:true});
 };
 const drawList=()=>{
  const tabs=allTabs();
  $('publishList').innerHTML=Object.entries(navGroups).map(([id,label])=>{
   const grouped=tabs.filter(t=>tabCategory(t)===id);
   if(!grouped.length)return '';
   return `<div class="publish-group"><h4>${esc(label)}</h4>${grouped.map(t=>`<div class="item row"><strong>${esc(t.title||'Без названия')}</strong><div class="actions"><button type="button" class="secondary" data-append="${esc(t.id)}">+ Информация</button><button type="button" class="secondary" data-tab-edit="${esc(t.id)}">Изменить / перенести</button><button type="button" class="danger" data-tab-delete="${esc(t.id)}">Удалить</button></div></div>`).join('')}</div>`;
  }).join('')||'<p class="muted">Нет вкладок. Создайте первую выше.</p>';
  const list=$('publishList');
  list.querySelectorAll('[data-append],[data-tab-edit]').forEach(button=>button.onclick=()=>{
   const tab=allTabs().find(t=>String(t.id)===(button.dataset.append??button.dataset.tabEdit));
   if(tab)start(tab,button.hasAttribute('data-append')?'append':'edit');
  });
  list.querySelectorAll('[data-tab-delete]').forEach(button=>button.onclick=async()=>{
   if(busy||!canEdit())return;
   const id=button.dataset.tabDelete;
   const tab=allTabs().find(t=>String(t.id)===id);if(!tab||!confirm('Удалить вкладку «'+tab.title+'»?'))return;
   busy=true;button.disabled=true;sync();
   try{const latest=await readLatestTabs();if(!canEdit())return;await save('tabs',latest.filter(t=>String(t.id)!==id));if(canEdit()){clear();drawList();say('Вкладка удалена.')}}catch(err){if(canEdit())say(err.message,true)}finally{busy=false;button.disabled=false;if(canEdit())sync()}
  });
 };
 async function readLatestTabs(){
  if(!db)throw Error('Нет подключения к базе данных');
  const {data:row,error}=await db.from('site_data').select('value').eq('key','tabs').maybeSingle();
  if(error)throw error;
  if(row&&!Array.isArray(row.value))throw Error('Не удалось прочитать вкладки из базы');
  return row?row.value:[];
 }
 mode.onchange=()=>{if(mode.value!=='edit'){editingId=null;editOption.disabled=true}say('');sync()};
 category.onchange=()=>{say('');sync()};
 target.onchange=()=>{say('');sync()};
 $('publishCancel').onclick=()=>{if(!busy)clear()};
 submit.onclick=async()=>{
  if(busy||!canEdit())return;
  const action=mode.value,group=category.value,name=title.value.trim(),addition=body.value.trim(),id=action==='append'?target.value:editingId;
  if(!Object.hasOwn(navGroups,group)){say('Выберите категорию.',true);return}
  if(action!=='append'&&!name){say('Введите название вкладки.',true);title.focus();return}
  if(action!=='edit'&&!addition){say('Введите информацию или добавьте фотографию.',true);body.focus();return}
  if(form.querySelector('.format-tools button:disabled')){say('Дождитесь загрузки фотографии.',true);return}
  if(action==='append'&&!id){say('Выберите вкладку.',true);return}
  busy=true;sync();say('Сохраняю…');
  const inputs=[mode,category,target,title,body,$('publishCancel')];inputs.forEach(input=>input.disabled=true);
  try{
   const latest=await readLatestTabs();
   if(!canEdit())return;
   let next, destination=name;
   if(action==='new')next=[...latest,{id:crypto.randomUUID(),title:name,category:group,body:addition}];
   else{
    const index=latest.findIndex(t=>String(t.id)===id);
    if(index<0)throw Error('Эта вкладка больше не существует. Обновите список.');
    const current=latest[index];next=[...latest];
    if(action==='append'){
     if(tabCategory(current)!==group)throw Error('Вкладка перенесена в другую категорию. Выберите её заново.');
     destination=current.title;next[index]={...current,body:mergeTabInformation(current.body,addition)};
    }else{if(JSON.stringify([current.title,current.category,current.body])!==editSnapshot)throw Error('Вкладка была изменена после открытия. Откройте её заново, чтобы не потерять чужие изменения.');next[index]={...current,title:name,category:group,body:body.value}}
   }
   await save('tabs',next);
   if(canEdit()){clear();drawList();say('Опубликовано: '+navGroups[group]+' → '+destination);}
  }catch(err){if(canEdit())say('Не удалось сохранить: '+err.message,true)}
  finally{busy=false;inputs.forEach(input=>input.disabled=false);if(canEdit())sync()}
 };
 bindTabPreview(form);drawList();sync();
}

// Удобный редактор экзаменов: поля вместо ручного JSON.
function testsEditor(){
 const e=$('editor'),items=data.tests||[];
 let editing=null,questions=[];
 const fresh=()=>({text:'',options:['',''],correct:[0]});
 const draw=()=>{
  const current=editing===null?null:items[editing];
  e.innerHTML=`<h2>Экзамены</h2><p class="muted">Добавляйте вопросы и варианты ответа без JSON.</p>
  <div id="examList"></div><h3 id="examHeading">${editing===null?'Новый экзамен':'Редактирование экзамена'}</h3>
  <label>Название экзамена<input id="examTitle" value="${esc(current?.title||'')}"></label>
  <label>Проходной балл (%)<input id="examPass" type="number" min="0" max="100" value="${Number(current?.pass??80)}"></label>
  <label>Время (минут)<input id="examMinutes" type="number" min="1" value="${Number(current?.minutes??15)}"></label>
  <h3>Вопросы</h3><div id="questionList"></div>
  <div class="actions"><button type="button" class="secondary" id="addQuestion">+ Добавить вопрос</button></div>
  <div class="actions"><button type="button" id="saveExam">Сохранить экзамен</button><button type="button" class="secondary" id="newExam">Новый экзамен</button></div>`;
  e.querySelector('#examList').innerHTML=items.map((t,i)=>`<div class="item row"><strong>${esc(t.title||'Экзамен')} (${t.questions?.length||0} вопросов)</strong><div class="actions"><button type="button" class="secondary" data-exam-edit="${i}">Изменить</button><button type="button" class="danger" data-exam-delete="${i}">Удалить</button></div></div>`).join('');
  e.querySelectorAll('[data-exam-edit]').forEach(b=>b.onclick=()=>{editing=Number(b.dataset.examEdit);questions=structuredClone(items[editing].questions||[]).map(q=>({text:q.text||q.question||'',options:Array.isArray(q.options)&&q.options.length>=2?q.options:['',''],correct:correctAnswers(q)}));draw()});
  e.querySelectorAll('[data-exam-delete]').forEach(b=>b.onclick=async()=>{if(!confirm('Удалить экзамен?'))return;try{await save('tests',items.filter((_,i)=>i!==Number(b.dataset.examDelete)));testsEditor()}catch(err){notice(err.message)}});
  const sync=()=>{e.querySelectorAll('[data-q]').forEach(input=>{const i=Number(input.dataset.q),j=input.dataset.option;if(j!==undefined)questions[i].options[Number(j)]=input.value;else questions[i].text=input.value});questions.forEach(q=>q.correct=[]);e.querySelectorAll('[data-correct]').forEach(input=>{if(input.checked)questions[Number(input.dataset.correct)].correct.push(Number(input.value))})};
  const drawQuestions=()=>{
   e.querySelector('#questionList').innerHTML=questions.map((q,i)=>`<div class="card" style="margin-bottom:14px"><div class="row"><strong>Вопрос ${i+1}</strong><button type="button" class="danger" data-remove-q="${i}">Удалить вопрос</button></div><label>Текст вопроса<textarea data-q="${i}">${esc(q.text)}</textarea></label><p class="muted">Отметьте один или несколько правильных ответов:</p><div>${q.options.map((o,j)=>`<div class="row" style="align-items:center;gap:8px"><input style="width:auto" type="checkbox" name="correct-${i}" data-correct="${i}" value="${j}" ${correctAnswers(q).includes(j)?'checked':''} aria-label="Правильный вариант ${j+1}"><input data-q="${i}" data-option="${j}" value="${esc(o)}" placeholder="Вариант ${j+1}"><button type="button" class="secondary" data-remove-option="${i}:${j}" ${q.options.length<=2?'disabled':''}>×</button></div>`).join('')}</div><button type="button" class="secondary" data-add-option="${i}">+ Вариант ответа</button></div>`).join('');
   e.querySelectorAll('[data-remove-q]').forEach(b=>b.onclick=()=>{sync();questions.splice(Number(b.dataset.removeQ),1);drawQuestions()});
   e.querySelectorAll('[data-add-option]').forEach(b=>b.onclick=()=>{sync();questions[Number(b.dataset.addOption)].options.push('');drawQuestions()});
   e.querySelectorAll('[data-remove-option]').forEach(b=>b.onclick=()=>{sync();const [i,j]=b.dataset.removeOption.split(':').map(Number);if(questions[i].options.length<=2)return;questions[i].options.splice(j,1);questions[i].correct=questions[i].correct.filter(x=>x!==j).map(x=>x>j?x-1:x);drawQuestions()});
  };
  drawQuestions();
  e.querySelector('#addQuestion').onclick=()=>{sync();questions.push(fresh());drawQuestions()};
  e.querySelector('#newExam').onclick=()=>{editing=null;questions=[];draw()};
  e.querySelector('#saveExam').onclick=async()=>{try{
   sync();const title=e.querySelector('#examTitle').value.trim(),pass=Number(e.querySelector('#examPass').value),minutes=Number(e.querySelector('#examMinutes').value);
   if(!title)throw Error('Укажите название экзамена');
   if(!Number.isFinite(pass)||pass<0||pass>100)throw Error('Проходной балл должен быть от 0 до 100');
   if(!Number.isInteger(minutes)||minutes<1)throw Error('Укажите время экзамена в минутах');
   if(!questions.length)throw Error('Добавьте хотя бы один вопрос');
   for(let i=0;i<questions.length;i++){const q=questions[i];q.text=q.text.trim();q.options=q.options.map(x=>x.trim());if(!q.text||q.options.some(x=>!x))throw Error('Заполните вопрос '+(i+1)+' и все варианты');if(!q.correct.length||q.correct.some(x=>!Number.isInteger(x)||x<0||x>=q.options.length))throw Error('Выберите правильный ответ в вопросе '+(i+1))}
   const next=[...items],item={id:editing===null?crypto.randomUUID():items[editing].id,title,pass,minutes,questions};
   if(editing===null)next.push(item);else next[editing]=item;
   await save('tests',next);testsEditor();
  }catch(err){notice(err.message)}};
 };
 draw();
}

async function upload(file){if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>5*1024*1024)throw Error('Нужен JPG, PNG или WebP до 5 МБ');const ext=file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg';const path=`uploads/${crypto.randomUUID()}.${ext}`;const {error}=await db.storage.from('sobr-images').upload(path,file,{contentType:file.type});if(error)throw error;return db.storage.from('sobr-images').getPublicUrl(path).data.publicUrl}
async function usersEditor(){const e=$('editor');e.innerHTML='<h2>Администраторы</h2><div id="userList"></div><h3>Создать администратора</h3><label>Email<input id="newEmail" type="email"></label><label>Пароль (не менее 12 символов)<input id="newPassword" type="password"></label><label>Уровень<select id="newRole"><option value="low">Низкий</option><option value="high">Высокий</option></select></label><button id="createUser">Создать</button>';const {data:rows,error}=await db.from('profiles').select('id,email,role').order('created_at');if(error)return notice(error.message);$('userList').innerHTML=rows.map(x=>`<div class="item row"><strong>${esc(x.email)} — ${esc(x.role)}</strong>${x.role==='owner'?'':`<div class="actions"><button class="secondary" data-switch="${x.id}" data-role="${x.role==='high'?'low':'high'}">Сменить уровень</button><button class="danger" data-remove="${x.id}">Удалить</button></div>`}</div>`).join('');$('createUser').onclick=()=>manage({action:'create',email:$('newEmail').value,password:$('newPassword').value,role:$('newRole').value});e.querySelectorAll('[data-switch]').forEach(b=>b.onclick=()=>manage({action:'role',id:b.dataset.switch,role:b.dataset.role}));e.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{if(confirm('Удалить администратора?'))manage({action:'delete',id:b.dataset.remove})})}
async function manage(body){try{const {data,error}=await db.functions.invoke('manage-admin',{body});if(error){let detail=data?.error||'';if(!detail&&error.context?.json){try{const payload=await error.context.json();detail=payload?.error||payload?.message||''}catch{}}throw Error(detail||error.message)}if(data?.error)throw Error(data.error);notice('Готово');usersEditor()}catch(e){notice('Ошибка управления администраторами: '+e.message)}}
async function resultsEditor(){
 if(!['owner','high'].includes(role)||!db)return;
 const e=$('editor');e.innerHTML='<h2>Последние 100 результатов</h2><p>Загрузка...</p>';
 const {data:rows,error}=await db.from('exam_results').select('*').order('created_at',{ascending:false}).limit(100);
 if(section!=='results'||!['owner','high'].includes(role))return;
 if(error){e.textContent='Не удалось загрузить результаты';return notice(error.message)}
 e.innerHTML='<h2>Последние 100 результатов</h2><div class="scroll"><table><tr><th>Дата</th><th>Ник</th><th>Тест</th><th>Баллы</th><th>Действия</th></tr>'+rows.map((x,i)=>`<tr><td>${esc(new Date(x.created_at).toLocaleString('ru-RU'))}</td><td>${esc(x.nickname)}</td><td>${esc(x.test_id)}</td><td>${x.score}/${x.total}</td><td><button class="danger" data-delete-result="${i}" ${x.id==null?'disabled':''}>Удалить</button></td></tr>`).join('')+'</table></div>'+(rows.length?'':'<p>Нет результатов.</p>');
 e.querySelectorAll('[data-delete-result]').forEach(b=>b.onclick=async()=>{
  if(!['owner','high'].includes(role)||section!=='results')return;
  const x=rows[Number(b.dataset.deleteResult)];if(x?.id==null||!confirm('Удалить результат экзамена игрока '+x.nickname+'? Это действие необратимо.'))return;
  b.disabled=true;
  try{const {data:deleted,error}=await db.from('exam_results').delete().eq('id',x.id).select('id');
   if(error)throw error;
   if(deleted?.length!==1)throw new Error('Запись не удалена. Проверьте права DELETE в Supabase.');
   notice('Результат удалён');if(section==='results')await resultsEditor();
  }catch(err){notice('Ошибка удаления: '+err.message);b.disabled=false}
 });
}
render();if(db){fetchAll();db.auth.onAuthStateChange((event,session)=>{if(event==='PASSWORD_RECOVERY'&&session){recovering=true;setTimeout(showRecovery,0);return}if(event==='SIGNED_OUT')recovering=false;if(!$('admin').classList.contains('hidden')&&!recovering)setTimeout(showAdmin,0)});document.addEventListener('visibilitychange',()=>{if(!document.hidden)fetchAll()});setInterval(fetchAll,30000)}else notice('Для публичной работы заполните config.js и настройте Supabase.');
