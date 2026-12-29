'use strict'
// The hosted demonstration keeps its own data per browser and simulates both roles.
const api = (() => {
 const storeKey='ukm-table4-demo:v1', profileKey=storeKey+':login'
 const {users,opts,blank}=demoSeed
 const clone=x=>JSON.parse(JSON.stringify(x))
 const check=(condition,msg='This course is unavailable for the selected profile.')=>{
  if(!condition)throw new Error(msg)
 }
 let current=null,memory=null,persistent=true
 try {
  current=sessionStorage.getItem(profileKey)||current
  localStorage.setItem(storeKey+':check','1')
  localStorage.removeItem(storeKey+':check')
 } catch {
  persistent=false
  const observer=new MutationObserver(()=>{
   const label=document.querySelector('.demo-note span')
   if(label&&!label.dataset.temporary){
    label.dataset.temporary='true'
    label.textContent='Demo · Storage is disabled. Changes last until you reload.'
   }
  })
  observer.observe(document.body,{childList:true,subtree:true})
 }
 function restore(row){
  // Older browser drafts stored a credit target and assessment methods only.
  delete row.meta.credits
  for(const a of row.form.assessments){
   if(!a.plos){
    const matches=eligiblePlos(row.form,a.method)
    a.plos=matches.length===1?matches:[]
   }
  }
  return row
 }
 function read(){
  const state=persistent?localStorage.getItem(storeKey):memory
  if(state)return JSON.parse(state).map(restore)
  const updated=new Date().toISOString()
  const courses=clone(demoSeed.courses).map(row=>{
   const history=[]
   if(['Submitted','Approved'].includes(row.status))history.push({
    v:1,meta:clone(row.meta),form:clone(row.form),sent:updated,decision:row.status,
    comment:'',reviewed:row.status==='Approved'?updated:''
   })
   return restore({...row,history,updated,rev:0})
  })
  write(courses)
  return courses
 }
 function write(data){
  const payload=JSON.stringify(data)
  if(!persistent){memory=payload;return}
  try{localStorage.setItem(storeKey,payload)}
  catch{throw new Error('Browser storage is full or unavailable. Your changes were not saved.')}
 }
 const sumHours=rows=>rows.reduce((v,r)=>v+r.h.reduce((s,n)=>s+Number(n),0),0)
 function validate(d,m){
  const problems={},selected=new Set()
  const flag=(section,msg)=>(problems[section]??=[]).push(msg)
  if(!d.en.trim()||!d.bm.trim())flag(0,'Enter the synopsis in both languages.')
  if(!d.staff.some(x=>x.trim()))flag(0,'Add at least one academic staff member.')
  if(!d.year)flag(0,'Choose the year offered.')
  if(!d.clos.length)flag(1,'Add at least one course learning outcome.')
  d.clos.forEach((c,i)=>{
   const prefix='CLO'+(i+1)+' · ',area=opts.areas[c.plo-1]
   if(!c.en.trim()||!c.bm.trim())flag(1,prefix+'Complete both statements.')
   if(!area)return flag(1,prefix+'Choose a PLO.')
   const levels=levelsFor(c.plo,m.program)
   if(!levels.includes(c.level))flag(1,prefix+'Choose '+levels[0]+'–'+levels.at(-1)+' for PLO'+c.plo+'.')
   for(const [key,allowed] of [['teach',area[3]],['assess',area[4]]]){
    if(!c[key].length||c[key].some(code=>!allowed.includes(code)))
     flag(1,prefix+'Choose '+(key==='teach'?'teaching':'assessment')+' methods for PLO'+c.plo+'.')
   }
   c.assess.forEach(x=>selected.add(x))
  })
  if(d.skills.length>3)flag(2,'Select up to three skills.')
  const validHours=row=>row.h.every(x=>Number(x)>=0&&Number(x)<=9999)
  if(!d.topics.length)flag(3,'Add a learning activity.')
  d.topics.forEach((r,i)=>{
   if(!r.title.trim()||!d.clos.some(c=>c.id===r.clo)||!validHours(r)||!sumHours([r]))
    flag(3,'Topic '+(i+1)+' needs a title, CLO and valid hours.')
  })
  const used=new Set()
  let weight=0
  d.assessments.forEach((r,i)=>{
   used.add(r.method)
   if(!selected.has(r.method)||(r.method==='F'&&r.kind!=='Final'))flag(4,'Assessment '+(i+1)+' needs a method from item 8.')
   else {
    const matches=eligiblePlos(d,r.method)
    if(!r.plos?.length||r.plos.some(p=>!matches.includes(p)))flag(4,'Assessment '+(i+1)+' needs a matching PLO from item 8.')
   }
   if(!(Number(r.weight)>0&&Number(r.weight)<=100)||!validHours(r))flag(4,'Check the weight and hours for assessment '+(i+1)+'.')
   weight+=Number(r.weight)
  })
  if([...selected].some(x=>!used.has(x)))flag(4,'Include all methods from item 8 in your assessments.')
  if(+weight.toFixed(4)!==100)flag(4,'Assessment weights must total 100%.')
  if(!d.refs.trim())flag(5,'Include course references.')
  for(const [key,name] of [['future','a Future Ready element'],['excel','an EXCEL framework'],['sdg','a primary SDG']])
   if(!opts[key].includes(d[key]))flag(5,'Select '+name+'.')
  if(!d.ai)flag(5,'Indicate whether the course includes AI.')
  return problems
 }
 function progress(row){
  const f=row.form
  if(JSON.stringify(f)===JSON.stringify(blank))return 0
  const checks=6-Object.keys(validate(f,row.meta)).length
  return 10*(checks+[f.clos.length,f.topics.length,f.assessments.length,f.en&&f.bm].filter(Boolean).length)
 }
 return async function api(action,b={}){
  if(['start','login','logout'].includes(action)){
   if(action==='login'){
    check(users.some(u=>u.id===b.user)&&b.password==='password','Incorrect account ID or password.')
    current=b.user
    try{sessionStorage.setItem(profileKey,current)}catch{}
   }else if(action==='logout'){
    current=null
    try{sessionStorage.removeItem(profileKey)}catch{}
   }
   return {user:current,users,opts}
  }
  check(users.some(x=>x.id===current))
  const rows=read(),admin=current==='admin',now=new Date().toISOString()
  const visible=c=>admin||c.meta.owner===current
  if(action==='list')return {courses:rows.filter(visible).map(r=>({...r.meta,credits:totals(r.form).credits,id:r.id,rev:r.rev,updated:r.updated,status:r.status,progress:progress(r),version:r.history.length}))}
  if(action==='create'){
   check(admin)
   const meta={...b,icon:'book-open',code:b.code.trim().toUpperCase(),name:b.name.trim(),bm:b.bm.trim(),semester:+b.semester}
   check(meta.name&&meta.bm,'Enter both course names.')
   check(!rows.some(({meta:m})=>m.code===meta.code&&m.session===meta.session&&m.semester===meta.semester),'This course already exists for this session and semester.')
   const id=crypto.randomUUID()
   rows.push({id,meta,form:clone(blank),rev:0,updated:now,status:'Not started',history:[]})
   write(rows)
   return {id}
  }
  const row=rows.find(r=>r.id===b.id)
  check(row&&visible(row))
  const {id,meta,rev,updated,status,history}=row
  if(action==='detail')return {id,meta,credits:totals(row.form).credits,rev,updated,status,form:admin?null:row.form,history:history.map(({v,sent,decision,comment,reviewed})=>({v,sent,decision,comment,reviewed}))}
  if(action==='version'){
   const item=history.find(v=>v.v===b.v)
   check(item,'Version unavailable.')
   return restore({meta:item.meta,form:item.form})
  }
  check(rev===b.rev,'This record changed in another tab. Reload to see it.')
  switch(action){
   case 'assign':
    check(admin&&status!=='Submitted')
    meta.owner=b.owner
    break
   case 'save':
   case 'submit':
    check(!admin&&['Not started','In progress','Returned'].includes(status))
    row.form=clone(b.form)
    row.status=status==='Returned'?status:'In progress'
    if(action==='submit'){
     const errors=validate(row.form,meta)
     if(Object.keys(errors).length)return {errors}
     row.status='Submitted'
     history.unshift({v:history.length+1,sent:now,decision:'Submitted',comment:'',reviewed:'',meta:clone(meta),form:clone(row.form)})
    }
    break
   case 'review':
    check(admin&&status==='Submitted')
    check(b.decision!=='Returned'||b.comment.trim(),'Please explain what needs changing.')
    row.status=b.decision
    Object.assign(history[0],{decision:row.status,comment:b.comment.trim(),reviewed:now})
    break
   case 'revise':
    check(!admin&&status==='Approved')
    row.status='In progress'
    break
   default:throw new Error('Unknown action.')
  }
  row.updated=now;row.rev++
  write(rows)
  return {rev:row.rev,updated:now,status:row.status}
 }
})()
