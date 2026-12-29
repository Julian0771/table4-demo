'use strict'
// Fill the blank, visible FORM grid with the selected browser record only.
function renderForm(m,d){
 const doc=new DOMParser().parseFromString(formLayout,'text/html')
 const cell=id=>doc.getElementById(id)
 const put=(id,value)=>{cell(id).textContent=value??''}
 const pair=(id,en,bm)=>{
  const line=doc.createElement('i')
  line.textContent=en.trim()
  cell(id).replaceChildren(line,(en.trim()&&bm.trim()?'\n':'')+bm.trim())
 }
 const t=totals(d)
 pair('F5',m.name,m.bm)
 pair('F8',d.en,d.bm)
 Object.entries({F6:m.code,F7:m.category,I12:d.year,L12:m.semester,M12:d.remarks,F13:t.credits,F14:d.pre,
  J50:d.other,X108:d.training?'√':'',K113:d.resources,K115:d.refs,K117:d.future,X117:d.excel,
  K119:d.sdg,R119:d.sdg2,AA119:d.ai,O121:d.faculty,X121:d.senate}).forEach(([key,v])=>put(key,v))
 d.staff.forEach((v,i)=>put('G'+(9+i),v))
 d.skills.forEach((v,i)=>put('J'+(46+i),v))
 d.clos.forEach((c,i)=>{
  const n=i+1,label='CLO'+n+'/ HPK'+n
  put('F'+(16+i),label);put('D'+(29+i),label)
  const statement=(key,prefix)=>{
   const tail=[c.level,c.plo?prefix+c.plo:''].filter(Boolean).join(', ')
   return c[key]+(tail?' ('+tail+')':'')
  }
  pair('H'+(16+i),statement('en','PLO'),statement('bm','HPP'))
  const area=O.areas[+c.plo-1]
  if(area){
   const col='FGHIJKLMNOP'[+c.plo-1]
   put(col+(29+i),'√');put(col+'37',area[1])
  }
  for(const [col,codes,dict] of [['R',c.teach,O.teach],['W',c.assess,O.assess]]){
   const target=cell(col+(29+i))
   for(const code of codes){
    if(!dict[code])continue
    const [en,...bm]=dict[code].split(' / ')
    const english=doc.createElement('i')
    english.textContent=en
    if(target.textContent)target.append('\n')
    target.append(english,bm.length?' / '+bm.join(' / '):'')
   }
  }
 })
 const hours=rows=>+total(rows).toFixed(10)
 const finals=d.assessments.filter(a=>a.kind==='Final')
 const continuous=d.assessments.filter(a=>a.kind==='Continuous')
 for(const [start,rows] of [[60,d.topics],[84,continuous],[92,finals]]){
  const assessment=start!==60
  rows.forEach((r,i)=>{
   const row=start+i,links=r.plos?.map(x=>'PLO'+x).join(', ')
   put('E'+row,assessment?(O.assess[r.method]||'')+(links?'\n'+links:''):r.title)
   put('K'+row,assessment?Number(r.weight):d.clos.findIndex(c=>c.id===r.clo)+1||'')
   r.h.forEach((v,j)=>put((assessment?'MQU':'MNOPQRSTU')[j]+row,v===''?'':Number(v)))
   put('X'+row,hours([r]))
  })
 }
 put('X81',hours(d.topics));put('X89',hours(continuous));put('X97',hours(finals))
 put('X99',hours(d.assessments));put('X100',t.hours)
 const physical=d.topics.reduce((v,r)=>v+r.h.slice(0,4).reduce((s,x)=>s+Number(x),0),0)+d.assessments.reduce((v,a)=>v+Number(a.h[0]),0)
 const practical=j=>d.topics.reduce((v,r)=>v+Number(r.h[j]),0)
 const other=t.hours-physical
 for(const [id,v] of Object.entries({X101:physical,X103:other,X104:practical(2)+practical(6),X105:practical(2),X106:practical(6),Z107:other+practical(2)})){
  put(id,t.hours?(100*v/t.hours).toFixed(2):'')
 }
 return '<!doctype html>'+doc.documentElement.outerHTML
}
function printTable4(){
 const frame=document.createElement('iframe')
 frame.title='Table 4 print view'
 frame.style.cssText='position:fixed;left:-2000px;top:0;border:0;width:794px;height:1123px'
 frame.onload=()=>{
  const w=frame.contentWindow
  w.addEventListener('afterprint',()=>setTimeout(()=>frame.remove(),0),{once:true})
  w.print()
 }
 frame.srcdoc=renderForm(meta,form)
 document.body.append(frame)
}
