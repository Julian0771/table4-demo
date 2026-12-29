'use strict'
const $=(s,root=document)=>root.querySelector(s), $$=(s,root=document)=>Array.from(root.querySelectorAll(s))
const el=$('#app'), modal=$('#modal')
const esc=(s='')=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
const icon=(x,size=18)=>`<svg class="icon" width="${size}" height="${size}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">${glyphs[x]||glyphs['file-text']}</svg>`
const opt=(v,t,active)=>`<option value="${esc(v)}" ${String(v)===String(active)?'selected':''}>${esc(t)}</option>`
const options=(list,current,empty)=> (empty?opt('',empty,current):'')+list.map(x=>Array.isArray(x)?opt(x[0],x[1],current):opt(x,x,current)).join('')
const btn=(text,ic,act,cls='secondary',extra='')=>`<button type="button" class="btn ${cls}" data-act="${act}" ${extra}>${ic?icon(ic,17):''}${text}</button>`
const ib=(ic,title,act,extra='')=>`<button type="button" class="ib" data-act="${act}" title="${esc(title)}" aria-label="${esc(title)}" ${extra}>${icon(ic,19)}</button>`
const shortDate=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})
const states=['Not started','In progress','Submitted','Approved','Returned']
const pill=s=>`<span class="pill s${states.indexOf(s)}"><i></i>${esc(s)}</span>`
const colors=['violet','blue','mint','orange','pink','slate']
let user,users,O,admin,courses=[],view='home',academic='2026/2027',page=1,query='',semester='',filter='',sort='',owner='',detailData=null,timer
const who=id=>users.find(u=>u.id===id)
const avatar=(u)=>`<span class="avatar ${colors[users.indexOf(u)]}">${esc(u.initials)}</span>`
const ownerOptions=()=>users.slice(1).map(x=>[x.id,x.name])
const queue=()=>courses.filter(c=>c.status===(admin?'Submitted':'Returned'))
const courseIcon=m=>`<span class="course-icon ${colors[Math.max(0,['code-xml','database','network','brain-circuit','cpu','shield-check','book-open','workflow','smartphone','globe','monitor','boxes'].indexOf(m.icon))%6]}">${icon(m.icon,21)}</span>`
function notify(s,bad=false){
 if(bad&&modal.open){
  let note=$('.warning',modal)||document.createElement('p')
  note.className='warning';note.textContent=s;$('.dialog-body',modal).prepend(note);modal.scrollTop=0;return
 }
 clearTimeout(timer);let t=$('#toast');t.textContent=s;t.className=bad?'show bad':'show'
 timer=setTimeout(()=>t.className='',4200)
}
function show(body,wide=false){
 modal.className=wide?'wide':'';modal.innerHTML=body
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
const close=()=>modal.close()
const dialogTitle=t=>`<header class="dialog-title"><h2>${t}</h2>${ib('x','Close','close')}</header>`
const sessions=()=>[...new Set(['2026/2027','2027/2028','2025/2026',...courses.map(c=>c.session)])].sort().reverse()
const navs=()=>[['home','layout-dashboard','Overview'],['courses','book-open',admin?'Courses':'My courses'],['queue','clipboard-check',admin?'Review queue':'Returned',queue().length],...(admin?[['staff','users','Coordinators']]:[]),['guide','book-marked','Form guide']]
function brand(){return '<div class="brand"><img src="./mark.svg" alt="" width="36" height="36">Table 4</div>'}
function shell(content,title){
 const current=navs().find(n=>n[0]===view)
 return `<div class="layout"><button class="veil" data-act="collapse" aria-label="Hide navigation"></button>
 <aside>${brand()}<nav>${navs().map(([id,ic,label,count],i)=>`${i===0||id==='guide'?`<div class="nav-label">${i===0?'Workspace':'Resources'}</div>`:''}
 <button class="nav ${view===id?'active':''}" data-act="nav" data-id="${id}">${icon(ic,19)}${label}${count?`<span class="count">${count}</span>`:''}</button>`).join('')}</nav>
 <div class="campus"></div>
 <div class="faculty"><b>FTSM</b><span>Universiti Kebangsaan Malaysia</span></div>
 </aside>
 <div class="workspace">
 <header class="bar">
 ${ib('panel-left','Toggle navigation','collapse')}<span class="crumb">Workspace</span>${icon('chevron-right',14)}<strong>${esc(current[2])}</strong>
 <div class="push"></div>
 <div class="session">${icon('calendar-days',17)}<select title="Academic session" id="academic" aria-label="Academic session" ${detailData?'disabled':''}>${options(sessions(),academic)}</select>${icon('chevron-down',14)}</div>
 <div class="bell">${ib('bell','Notifications','notifications')}${queue().length?'<i></i>':''}</div>
 <button class="profile" data-act="account" aria-label="My account">${avatar(user)}<span class="stack"><b>${esc(user.name)}</b><small>${user.role}</small></span>${icon('chevron-down',16)}</button>
 </header><div class="demo-note"><span><b>Interactive demo</b> · Changes stay in this browser. Use sample data only.</span><button data-act="logout">Sign out ${icon('log-out',14)}</button></div><main>${content}</main></div></div>`
}
const titles={home:'Course overview',courses:'Course register',queue:'Review queue',staff:'Coordinators',guide:'Form guide'}
function heading(title,sub,action=''){return `<div class="heading"><div><h1>${esc(title)}</h1><p>${sub}</p></div>${action}</div>`}
function resetFilter(){query='';filter='';semester='';page=1;sort='';owner=''}
async function refresh(){courses=(await api('list')).courses}
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)')
function motion(node,frames,duration=240,delay=0){
 if(!node?.animate||reducedMotion.matches)return
 node.animate(frames,{duration,delay,easing:'cubic-bezier(.2,.75,.25,1)',fill:'backwards'})
}
function enter(node,delay=0,x=0,y=9){
 motion(node,[{opacity:0,translate:`${x}px ${y}px`},{opacity:1,translate:'0 0'}],260,delay)
}
function revealPage(){
 enter($('.workspace main > .heading'))
 $$('.metric,.staff-grid > article').forEach((card,i)=>enter(card,35+i*40))
 enter($('.register,.workspace main > .guide'),$('.stats')?125:55)
 $$('.progress i').forEach((bar,i)=>motion(bar,[{scale:'0 1'},{scale:'1 1'}],410,150+22*i))
}
function selectStatus(next,fromCard=false){
 const old=$('.metric.focused')
 filter=next;page=1
 if(fromCard){
  semester='';query='';owner=''
  $('.register').outerHTML=register()
 }else $('#status').value=next
 for(const button of $$('.metric')){
  const on=button.dataset.id===next
  button.classList.toggle('focused',on)
  button.setAttribute('aria-pressed',String(on))
 }
 const active=$('.metric.focused')
 if(active&&old!==active){
  if(old)motion($('.stat-mark',active),[
   {translate:`${old.offsetLeft-active.offsetLeft}px ${old.offsetTop-active.offsetTop}px`},
   {translate:'0 0'}
  ],310)
  motion($('.badge',active),[{scale:'.88'},{scale:'1.07',offset:.65},{scale:'1'}],290)
 }
 paintRows()
 enter($('#rows'),0,0,6)
}
async function navigate(to,carry={}){
 if(detailData && !(await flush()))return
 detailData=null;view=to;resetFilter();filter=carry.filter||'';owner=carry.owner||''
 await refresh()
 const signingIn=!!$('#login')
 function render(){
  draw();window.scrollTo(0,0);document.body.classList.remove('nav-open')
  revealPage()
 }
 if(signingIn&&document.startViewTransition&&!reducedMotion.matches){
  await document.startViewTransition(render).updateCallbackDone
 }else render()
}
function scoped(){
 return courses.filter(c=>c.session===academic)
}
function stats(){
 const rows=scoped()
 return `<div class="stats">${[
 ['Total courses','book-open','blue',''],['In progress','file-pen-line','orange','In progress'],
 [admin?'Pending review':'Submitted','clock-3','violet','Submitted'],['Approved','circle-check-big','mint','Approved']
 ].map(([title,ic,color,status])=>{
 let n=rows.filter(c=>!status||c.status===status).length
 return `<button class="metric ${filter===status?'focused':''}" aria-pressed="${filter===status}" data-act="stat" data-id="${status}">
 <span aria-hidden="true" class="stat-mark"></span><span class="badge ${color}">${icon(ic,23)}</span><span class="stack"><span class="stat-label">${title}</span><b>${n}</b></span></button>`
 }).join('')}</div>`
}
function filterBox(id,t,opts,val,ic=''){
 return `<label class="filter">${ic?icon(ic,16):''}<select id="${id}" aria-label="${t}">${options(opts,val,t)}</select>${icon('chevron-down',14)}</label>`
}
function register(){
 return `<section class="register panel"><div class="tools">
 <div class="search">${icon('search',18)}<input type="search" aria-label="Search courses" id="search" placeholder="Search courses..." value="${esc(query)}"></div>
 <div class="filters">${filterBox('semester','All semesters', [1,2,3].map(x=>[x,'Semester '+x]),semester)}
 ${view!=='queue'?filterBox('status','All statuses',states,filter):''}
 ${admin?`<button class="btn secondary filter-more ${owner?'on':''}" data-act="more" title="Filter by coordinator">${icon('sliders-horizontal',16)}<span>${owner?esc(who(owner).name):'Filters'}</span></button>`:''}
 </div></div><div id="rows"></div></section>`
}
function visibleCourses(){
 const terms=query.trim().toLowerCase().split(/\s+/)
 let a=(view==='queue'?queue():courses).filter(c=>c.session===academic && (!semester||c.semester==semester)&&(!filter||filter===c.status)&&(!owner||owner===c.owner)&&terms.every(q=>[c.code,c.name,c.bm,who(c.owner).name,c.program].join(' ').toLowerCase().includes(q)))
 if(sort)a.sort((a,b)=>(sort[0]==='-'?-1:1)*String(a[sort.slice(1)]).localeCompare(String(b[sort.slice(1)]),'en',{numeric:true}))
 return a
}
function paintRows(){
 if(!$('#rows'))return
 const list=visibleCourses(),size=6, max=Math.max(1,Math.ceil(list.length/size))
 page=Math.min(max,page)
 const header=(label,field)=>`<th><button data-act="sort" data-id="${field}">${label}${icon(sort.slice(1)===field?(sort[0]==='-'?'arrow-down':'arrow-up'):'arrow-up-down',13)}</button></th>`
 const rows=list.slice((page-1)*size,page*size)
 $('#rows').innerHTML=rows.length?`<div class="scrolltable"><table class="courses"><thead><tr>
 ${header('Course','name')}${admin?'<th>Coordinator</th>':'<th>Credits</th>'}${header('Semester','semester')}<th>Progress</th>${header('Status','status')}<th aria-label="Open"></th></tr></thead>
 <tbody>${rows.map(c=>`<tr data-act="open" data-id="${c.id}">
 <td><button class="course-name">${courseIcon(c)}<span class="stack"><b>${esc(c.name)}</b><small>${esc(c.code)}</small></span></button></td>
 <td>${admin?`<div class="person">${avatar(who(c.owner))}${esc(who(c.owner).name)}</div>`:c.credits+' credits'}</td>
 <td>Semester ${c.semester}</td>
 <td><div class="progress"><div><i style="width:${c.progress}%"></i></div><span>${c.progress}%</span></div></td>
 <td>${pill(c.status)}</td><td>${icon('chevron-right',17)}</td></tr>`).join('')}</tbody></table></div>
 <footer class="pages"><span>Showing <b>${(page-1)*size+1}–${(page-1)*size+rows.length}</b> of <b>${list.length}</b> courses</span><div>
 ${ib('chevron-left','Previous page','prev',page===1?'disabled':'')}${Array.from({length:max},(_,i)=>`<button class="ib ${page===i+1?'chosen':''}" data-act="page" data-id="${i+1}">${i+1}</button>`).join('')}${ib('chevron-right','Next page','next',page===max?'disabled':'')}</div></footer>`:
 `<div class="empty">${icon('book-open',32)}<h3>${query||filter||semester||owner?'No matching courses':view==='queue'?'All caught up':'No courses this session'}</h3>
 ${query||filter||semester||owner?btn('Clear filters','rotate-ccw','clear'):admin&&view!=='queue'?btn('Add course','plus','new'):''}</div>`
}
function draw(){
 let add=admin?btn('Add course','plus','new','primary'):''
 let t=titles[view]
 if(!admin)t=({home:'Course overview',courses:'My courses',queue:'Returned courses'})[view]||t
 let content
 if(view==='staff'){
 content=heading(t,'View faculty members and their assigned courses.')+`<div class="staff-grid">${users.slice(1).map(u=>{
 const rows=scoped().filter(c=>c.owner===u.id)
 return `<article class="panel"><div class="person">${avatar(u)}<b>${esc(u.name)}</b></div><p>${rows.length} assigned · ${rows.filter(c=>c.status==='Approved').length} approved</p>${btn('View courses','book-open','byStaff','secondary',`data-id="${u.id}"`)}</article>`}).join('')}</div>`
 }else if(view==='guide'){
 content=heading(t,'UKM Table 4 · 15 items across six sections.')+guide()
 }else{
 let sub=view==='home'?(admin?'Manage courses and track Table 4 submissions.':'Complete and submit Table 4 for your assigned courses.'):view==='queue'?(admin?'Review submitted records and send feedback to coordinators.':'Open a course to read feedback and make corrections.'):'Browse all courses in the selected academic session.'
 content=heading(t,sub,view==='queue'?'':add)+(view==='home'?stats():'')+register()
 }
 el.innerHTML=shell(content);paintRows();document.title=t+' · Table 4'
}
function guide(){
 return `<article class="panel guide"><h2>Preparing a course record</h2>
 <p>Administrators add a course and assign a coordinator. The coordinator can save an incomplete draft, switch sections and review the bilingual form before submission. Only submitted versions are shared for review.</p>
 <div class="guide-grid">${sections.map((s,i)=>`<div><strong>${s[0]} · ${s[1]}</strong><p>${s[3]}</p></div>`).join('')}</div>
 <h2>PLO mapping guide</h2><p>Map each CLO to exactly one PLO. PLO1 uses LOTS (C1–C3). PLO2 and PLO7 use HOTS (C4–C6). The MQF cluster follows the PLO.</p><p>Choose methods in item 8. In item 10, each assessment links to the PLOs that use its method. A unique match is selected automatically. Credits are calculated from teaching and assessment hours.</p>
 <div class="scrolltable"><table class="matrix"><thead><tr><th>PLO</th><th>Domain</th><th>MQF</th><th>Teaching</th><th>Assessment</th></tr></thead><tbody>${O.areas.map(([label,mqf,,t,a],i)=>`<tr><td>${i+1}</td><td>${label}</td><td>${mqf}</td><td>${methods([...t],O.teach)}</td><td>${methods([...a],O.assess)}</td></tr>`).join('')}</tbody></table></div>
 <p>Source · UKM Panduan Pemetaan HPP–HPK, pp. 1–3. Digital skills use one dominant domain per programme. Confirm the programme choice before selecting its taxonomy level.</p></article>`
}
function accountBox(){
 show(dialogTitle('My account')+`<div class="dialog-body"><div class="person">${avatar(user)}<span class="stack"><b>${esc(user.name)}</b><small>${esc(user.id)} · ${esc(user.role)}</small></span></div></div><footer>${btn('Sign out','log-out','logout','primary')}</footer>`)
}
function signIn(){
 document.title='Sign in · Table 4'
 document.body.classList.remove('nav-open')
 el.innerHTML=`<main class="signin">
  <div class="signin-cover">
   ${brand()}
   <div class="school"><b>FTSM</b><span>Universiti Kebangsaan Malaysia</span></div>
  </div>
  <div class="signin-main"><form id="login">
   <h1>Sign in</h1>
   <p>Access your Table 4 workspace.</p>
   <label for="accountId">Account ID</label>
   <div class="account-picker">
    <div class="login-field">${icon('user-round',19)}
     <input id="accountId" name="user" type="text" autocomplete="username" required autocapitalize="none" spellcheck="false" placeholder="Select or enter your ID" role="combobox" aria-controls="accounts" aria-expanded="false" aria-autocomplete="none">
     <span id="roleLabel"></span><button type="button" id="toggleAccounts" aria-label="Show accounts" aria-controls="accounts" aria-expanded="false">${icon('chevron-down',19)}</button>
    </div>
    <div id="accounts" role="listbox" aria-label="Accounts" hidden>${users.map((u,i)=>`<div id="account-${i}" role="option" aria-selected="false">${avatar(u)}<span class="stack"><b>${esc(u.id)}</b><small>${esc(u.name)}</small></span><span class="account-role">${esc(u.role)}</span></div>`).join('')}</div>
   </div>
   <label for="loginPassword">Password</label>
   <div class="login-field">
    <svg class="icon" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M7 10V7a5 5 0 0 1 10 0v3M12 14v3"/></svg>
    <input id="loginPassword" name="password" type="password" required autocomplete="current-password" placeholder="Enter your password">
    <button type="button" id="showPassword" aria-label="Show password" aria-pressed="false">${icon('eye',19)}</button>
   </div>
   <div id="loginError" role="alert"></div>
   <button class="btn primary sign-in-btn" type="submit">Sign in ${icon('arrow-right',18)}</button>
  </form></div>
 </main>`
 const input=$('#accountId'),pass=$('#loginPassword'),list=$('#accounts'),toggle=$('#toggleAccounts'),picker=$('.account-picker')
 let active=-1
 function highlight(index){
  active=index
  Array.from(list.children).forEach((o,i)=>o.classList.toggle('highlight',i===index))
  if(index<0)input.removeAttribute('aria-activedescendant')
  else{
   const option=list.children[index]
   input.setAttribute('aria-activedescendant',option.id)
   option.scrollIntoView({block:'nearest'})
  }
 }
 function expand(open){
  list.hidden=!open
  for(const control of [input,toggle])control.setAttribute('aria-expanded',String(open))
  toggle.setAttribute('aria-label',open?'Hide accounts':'Show accounts')
  if(open){
   if(!window.matchMedia('(pointer: coarse)').matches)input.focus({preventScroll:true})
   list.scrollTop=0
  }
  highlight(open?users.indexOf(who(input.value.trim())):-1)
 }
 function identify(){
  const selected=who(input.value.trim())
  $('#roleLabel').textContent=selected?.role||''
  Array.from(list.children).forEach((o,i)=>o.setAttribute('aria-selected',String(users[i]===selected)))
  $('#loginError').textContent=''
 }
 function selectAccount(i){
  input.value=users[i].id
  identify();expand(false);pass.focus()
 }
 toggle.onmousedown=e=>e.preventDefault()
 toggle.onclick=()=>{
  expand(list.hidden)
  if(!list.hidden&&document.activeElement!==input)toggle.focus({preventScroll:true})
 }
 input.onclick=()=>expand(true)
 input.oninput=()=>{identify();expand(false)}
 input.onkeydown=e=>{
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault()
   if(list.hidden)expand(true)
   highlight(active<0?(e.key==='ArrowDown'?0:users.length-1):(active+(e.key==='ArrowDown'?1:-1)+users.length)%users.length)
  }else if(!list.hidden&&e.key==='Enter'&&active>=0){e.preventDefault();selectAccount(active)}
  else if(e.key==='Escape'||e.key==='Tab')expand(false)
 }
 list.onmousedown=e=>e.preventDefault()
 list.onclick=e=>{
  const option=e.target.closest('[role=option]')
  if(option)selectAccount(Array.from(list.children).indexOf(option))
 }
 $('.signin').addEventListener('pointerdown',e=>{
  if(!picker.contains(e.target))expand(false)
 })
 toggle.onkeydown=e=>{if(e.key==='Escape'||e.key==='Tab')expand(false)}
 pass.oninput=()=>{$('#loginError').textContent=''}
 $('#showPassword').onclick=e=>{
  const reveal=pass.type==='password'
  pass.type=reveal?'text':'password'
  e.currentTarget.setAttribute('aria-pressed',String(reveal))
  e.currentTarget.setAttribute('aria-label',reveal?'Hide password':'Show password')
 }
}
async function start(action='start',credentials={}){
 const data=await api(action,credentials)
 O=data.opts;users=data.users;user=who(data.user);admin=user?.id==='admin'
 if(!user){
  courses=[];detailData=null;academic='2026/2027'
  signIn();return
 }
 await navigate('home')
}
function newCourse(){
 const field=(label,k,placeholder,extra='')=>`<label>${label}<input name="${k}" required placeholder="${placeholder}" ${extra}></label>`
 const select=(label,k,list,val,empty)=>`<label>${label}<select required name="${k}">${options(list,val,empty)}</select></label>`
 show(`<form id="newCourse">${dialogTitle('Add course')}<div class="dialog-body form-grid">
 ${field('Course code','code','e.g. TTTK3113','pattern="[A-Za-z0-9\\-]{3,16}" maxlength="16"')}
 ${select('Programme','program',O.programs)}
 ${field('Course name · English','name','English title','maxlength="105"')}
 ${field('Course name · Bahasa Melayu','bm','Nama kursus','maxlength="105"')}
 ${select('Classification','category',O.classes)}
 ${select('Academic session','session',sessions(),academic)}
 ${select('Semester','semester',[[1,'Semester 1'],[2,'Semester 2'],[3,'Semester 3']],1)}
 ${select('Course coordinator','owner',ownerOptions(),'','Select coordinator')}
 </div><footer>${btn('Cancel','','close')}<button class="btn primary">${icon('plus',17)}Add course</button></footer></form>`,true)
}
function more(){
 show(`<form id="more">${dialogTitle('Filter courses')}<div class="dialog-body"><label>Coordinator<select name="owner">${options(ownerOptions(),owner,'All coordinators')}</select></label></div><footer>${btn('Clear all','','clear')}<button class="btn primary">Apply filters</button></footer></form>`)
}
function notifications(){
 show(dialogTitle('Notifications')+`<div class="dialog-body">${queue().map(m=>`<button class="choice" data-act="open" data-id="${m.id}">${courseIcon(m)}<span class="stack"><b>${esc(m.name)}</b><small>${m.status} · ${esc(who(m.owner).name)} · ${m.session}</small></span>${icon('chevron-right',16)}</button>`).join('')||'<p>No records need your attention.</p>'}</div>`)
}
document.addEventListener('submit',async e=>{
 e.preventDefault()
 const f=e.target, b=Object.fromEntries(new FormData(f)),submit=e.submitter
 if(submit)submit.disabled=true
 try{
 if(f.id==='login'){
  try{await start('login',{user:b.user.trim(),password:b.password})}
  catch(err){
   if(!$('#loginError'))throw err
   $('#loginError').textContent=err.message
   motion($('#loginPassword').parentElement,[{translate:'0'},{translate:'-5px'},{translate:'4px'},{translate:'-2px'},{translate:'0'}],280)
   $('#loginPassword').select()
  }
 }else if(f.id==='newCourse'){
  let {id}=await api('create',b);close();academic=b.session;await navigate('home');sort='';page=Math.ceil(scoped().length/6);paintRows();notify('Course assigned to '+who(b.owner).name)
 }else if(f.id==='more'){owner=b.owner;page=1;close();draw()}
 else await formSubmit(f,b)
 }catch(err){notify(err.message,true)}
 finally{if(submit)submit.disabled=false}
})
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-act]');if(!b||b.disabled)return
 const {act,id}=b.dataset
 try{
 switch(act){
 case 'collapse':document.body.classList.toggle(innerWidth<=920?'nav-open':'compact');break
 case 'nav':await navigate(id);break
 case 'new':newCourse();break
 case 'close':close();break
 case 'clear':close();resetFilter();draw();break
 case 'account':accountBox();break
 case 'notifications':notifications();break
 case 'logout':
 if(detailData&&!(await flush()))return
 await start('logout');close()
 break
 case 'stat':selectStatus(filter===id?'':id,true);break
 case 'byStaff':await navigate('courses',{owner:id});break
 case 'more':more();break
 case 'prev':case 'next':case 'page':{
  const target=act==='page'?+id:page+(act==='next'?1:-1)
  if(target===page)return
  const direction=Math.sign(target-page)
  page=target;paintRows();enter($('#rows'),0,10*direction,0);break
 }
 case 'sort':sort=(sort==='+'+id?'-':'+')+id;page=1;paintRows();break
 case 'open':if(detailData&&!(await flush()))return;close();await openRecord(id);break
 default:await editorAction(act,id,b)
 }
 }catch(err){notify(err.message,true)}
})
document.addEventListener('input',e=>{
 if(e.target.id==='search'){query=e.target.value;page=1;paintRows()}
})
document.addEventListener('change',e=>{
 const {id,value}=e.target
 if(id==='academic'){academic=value;resetFilter();draw();revealPage()}
 if(id==='semester'){semester=value;page=1;paintRows();enter($('#rows'))}
 if(id==='status')selectStatus(value)
})
window.addEventListener('DOMContentLoaded',()=>start().catch(e=>notify(e.message,true)))
