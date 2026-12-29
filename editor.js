'use strict'
const sections=[
 ['1–6','Course information','book-open','Review course details, enter the bilingual synopsis and list academic staff.'],
 ['7–8','CLO mapping','network','Define learning outcomes, map each to a PLO and choose compatible methods.'],
 ['9','Transferable skills','graduation-cap','Choose up to three skills and describe any additional skills.'],
 ['10','Learning time','clock-3','Allocate hours by topic. Credits are calculated from total student learning time.'],
 ['10','Assessments','clipboard-list','Link each assessment to a PLO using the methods from item 8. Total weight must be 100%.'],
 ['11–15','Resources & more','files','List resources and references, then complete the curriculum and approval details.']
]
let selection=0,preview=false,part=0,record,form,meta,version,editable,errors={},dirty=false,saveTimer,saving
const methods=(codes,d)=>codes.map(x=>d[x].split(' / ')[0]).join(', ')
const domain=(plo,program=meta.program)=>plo==='6'?O.digital[program]:O.areas[plo-1]?.[2]
const levelsFor=(plo,program=meta.program)=>O.levels[O.bands[plo]||domain(plo,program)]||[]
function eligiblePlos(d,method){
 const matching=d.clos.filter(c=>c.assess.includes(method)&&O.areas[c.plo-1]?.[4].includes(method))
 return [...new Set(matching.map(c=>c.plo))].sort((a,b)=>a-b)
}
const pairs=(codes,d)=>codes.map(x=>[x,methods([x],d)])
const address=()=>({id:detailData.id,rev:detailData.rev})
const idAttr=i=>`data-id="${i}"`
const field=(key,label,opts=null,hint='Select',rows=0)=>{
 const v=key.split('.').reduce((a,k)=>a[k],form),tag=`data-key="${key}"`
 let input=opts?`<select ${tag}>${options(opts,v,hint)}</select>`:rows?`<textarea ${tag} rows="${rows}" placeholder="${esc(hint)}">${esc(v)}</textarea>`:`<input ${tag} placeholder="${esc(hint)}" value="${esc(v)}">`
 return `<label>${label}${input}</label>`
}
const textArea=(key,label,hint,rows=3)=>field(key,label,null,hint,rows)
const read=(label,val)=>`<div class="read"><small>${label}</small><strong>${esc(val)}</strong></div>`
function total(rows){return rows.reduce((t,r)=>t+r.h.reduce((a,x)=>a+Number(x),0),0)}
function totals(formData=form){
 const {topics:activities,assessments,training}=formData
 let topics=total(activities),assess=total(assessments),hours=+(topics+assess).toFixed(10),base=training?80:40
 return {topics:+topics.toFixed(4),assess:+assess.toFixed(4),hours,credits:Math.floor(hours/base),base,weight:+assessments.reduce((n,a)=>n+Number(a.weight),0).toFixed(4)}
}
function courseInfo(){
 const t=totals()
 return `<div class="summary">${read('1 · Course name · English',meta.name)}${read('Bahasa Melayu',meta.bm)}${read('Course code',meta.code)}${read('Classification',meta.category)}</div>
 <h3>2 · Synopsis</h3>
 <div class="form-grid">${textArea('en','English','Summarise this course in English.',4)}${textArea('bm','Bahasa Melayu','Ringkaskan kursus ini dalam Bahasa Melayu.',4)}</div>
 <div class="line"><h3>3 · Academic staff</h3>${editable&&form.staff.length<3?btn('Add staff','plus','staffAdd','soft'):''}</div>
 ${form.staff.map((x,i)=>`<div class="staff-row"><input aria-label="Academic staff ${i+1}" data-key="staff.${i}" value="${esc(x)}" placeholder="Full name">${editable&&form.staff.length>1?ib('trash-2','Remove staff','staffDel',idAttr(i)):''}</div>`).join('')}
 <h3>4 · Course offering</h3>
 <div class="form-grid">${field('year','Year offered',[1,2,3,4,5,6,7,8])}${read('Semester',meta.semester)}<div class="span">${field('remarks','Remarks · Optional',null,'Additional scheduling information')}</div></div>
 <h3>5 · Credit value</h3><div class="notice">${icon('clock-3')}<div><b>${t.credits} calculated credits</b> · ${t.hours} SLT hours ÷ ${t.base}, rounded down.</div></div>
 <h3>6 · Prerequisites</h3>${field('pre','Prerequisite courses · Optional',null,'Leave blank if none')}`
}
function checklist(key,values,current,limit=0){
 return `<div class="checks">${values.map(([v,l])=>`<label><input type="checkbox" data-multi="${key}" value="${esc(v)}" ${current.includes(v)?'checked':limit&&current.length>=limit?'disabled':''}>${esc(l)}</label>`).join('')}</div>`
}
function mapping(){
 const clos=form.clos
 let statements=clos.map((c,i)=>{
  let path='clos.'+i+'.', area=O.areas[c.plo-1]
  let levels=levelsFor(c.plo),band=O.bands[c.plo]
  if(!editable&&c.level&&!levels.includes(c.level))levels=[...levels,c.level]
  return `<div class="subpanel"><div class="line"><b class="tag">CLO ${i+1} / HPK ${i+1}</b>${editable?ib('trash-2','Remove CLO','cloDel',idAttr(i)):''}</div>
   <div class="form-grid">${textArea(path+'en','English','Students will be able to…',2)}${textArea(path+'bm','Bahasa Melayu','Pelajar dapat…',2)}
   ${field(path+'plo','Programme learning outcome',O.areas.map((a,j)=>[j+1,`PLO${j+1} · ${a[0]}`]),'Choose PLO')}
   ${field(path+'level','Taxonomy level'+(band?' · '+band:''),levels,!area?'Choose PLO first':c.level&&!levels.includes(c.level)?'Reselect level':'Select level')}</div>
   ${c.plo==='6'?'<p>Demo programme setting · Digital skills use the '+({C:'cognitive',P:'psychomotor',A:'affective'})[domain(c.plo)]+' domain.</p>':''}</div>`
 }).join('')
 const matrix=`<div class="scrolltable"><table class="matrix ticks"><thead><tr><th>CLO</th>${O.areas.map((a,j)=>`<th title="${a[0]}">PLO${j+1}</th>`).join('')}<th>MQF</th></tr></thead><tbody>${clos.map((c,i)=>`<tr><td>CLO${i+1}</td>${O.areas.map((_,j)=>`<td>${c.plo==j+1?icon('check',19):'·'}</td>`).join('')}<td><b>${O.areas[c.plo-1]?.[1]||'—'}</b></td></tr>`).join('')}</tbody></table></div>`
 let groups=clos.map((c,i)=>{
  let area=O.areas[c.plo-1]
  if(!area)return `<p>Choose a PLO for CLO${i+1} in item 7 to see available methods.</p>`
  return `<div class="subpanel"><b class="tag">CLO${i+1} → PLO${c.plo} · MQF ${area[1]}</b><h4>Teaching methods</h4>${checklist('clos.'+i+'.teach',pairs([...area[3]],O.teach),c.teach)}
   <h4>Assessment methods</h4>${checklist('clos.'+i+'.assess',pairs([...area[4]],O.assess),c.assess)}</div>`
 }).join('')
 return `<div class="line"><h3>7 · Course learning outcomes</h3>${editable&&clos.length<8?btn('Add CLO','plus','cloAdd','soft'):''}</div>
 ${statements||'<p>Add an outcome to start the mapping matrix.</p>'}
 <h3>8 · CLO–PLO mapping</h3><p>Ticks and MQF clusters follow item 7. You can select multiple methods for each outcome.</p>${matrix}${groups}`
}
function skills(){
 return `<h3>9 · Transferable skills</h3>${checklist('skills',O.skills.map(x=>[x,x.split(' / ')[0]]),form.skills,3)}
 <h3>Other skills</h3>${field('other','Optional',null,'Specify other skills')}`
}
function summary(){
 let t=totals()
 return `<div class="summary slt">${read('Teaching',t.topics+' h')}${read('Assessments',t.assess+' h')}${read('Total SLT',t.hours+' h')}${read('Credits',t.credits)}${read('Total weight',t.weight+'%')}</div>`
}
function numInput(path,x,label){
 return `<input type="number" aria-label="${esc(label)}" min="0" max="9999" step="any" placeholder="0" data-key="${path}" value="${esc(x)}">`
}
function learning(){
 return `<div id="totals">${summary()}</div>
 <label class="tick"><input type="checkbox" data-key="training" ${form.training?'checked':''}>Industrial training, clinical placement or practicum (50% ELT) · 80 hours per credit</label>
 <div class="line"><h3>10 · Learning activities</h3>${editable&&form.topics.length<21?btn('Add topic','plus','topicAdd','soft'):''}</div>
 <p>Enter hours for lectures (L), tutorials (T), practical work (P), other activities (O) and independent learning.</p>
 ${form.topics.map((r,i)=>`<div class="subpanel"><div class="line"><b>Topic ${i+1}</b>${editable?ib('trash-2','Remove topic','topicDel',idAttr(i)):''}</div>
 <div class="form-grid">${field('topics.'+i+'.title','Course content',null,'Topic or activity')}${field('topics.'+i+'.clo','CLO',form.clos.map((x,j)=>[x.id,'CLO'+(j+1)]),'Choose CLO')}</div>
 <div class="hours">${r.h.map((x,j)=>`<label>${['Physical','Online','Self'][Math.floor(j/4)]} · ${O.hours[j]}${numInput('topics.'+i+'.h.'+j,x,'Topic '+(i+1)+' '+j)}</label>`).join('')}</div></div>`).join('')}`
}
function assessments(){
 let available=[...new Set(form.clos.flatMap(c=>c.assess))]
 return `<div id="totals">${summary()}</div>
 <div class="notice">${icon('info')}<div>Methods from item 8 · ${methods(available,O.assess)||'None selected'}</div>${btn('Item 8','arrow-left','part','secondary',idAttr(1))}</div>`+
 ['Continuous','Final'].map(kind=>`<div class="line"><h3>${kind} assessment</h3>${editable&&form.assessments.filter(a=>a.kind===kind).length<5?btn('Add assessment','plus','assessAdd','soft',idAttr(kind)):''}</div>`+
 form.assessments.map((r,i)=>{
  if(r.kind!==kind)return ''
  let path='assessments.'+i+'.',list=available.filter(x=>kind==='Final'||x!=='F')
  const choices=eligiblePlos(form,r.method)
  const linked=r.plos||[]
  const links=!editable||choices.length===1
   ?'<b class="tag">'+(linked.map(p=>'PLO'+esc(p)).join(', ')||'No recorded PLO')+'</b>'
   :choices.length?checklist(path+'plos',choices.map(p=>[p,'PLO'+p]),linked):'<small>Choose a method first</small>'
  return `<div class="assessment-block"><div class="assess-row">${field(path+'method','Method',pairs(list,O.assess),r.method&&!list.includes(r.method)?'Reselect method':'Select method')}
  <label>Weight %${numInput(path+'weight',r.weight,'Weight %')}</label>
  ${r.h.map((x,j)=>`<label>${['Physical','Online','Independent'][j]} (h)${numInput(path+'h.'+j,x,'Hours '+j)}</label>`).join('')}${editable?ib('trash-2','Remove assessment','assessDel',idAttr(i)):''}</div>
  <div class="plo-links"><small>Mapped PLO · Item 8</small>${links}</div></div>`
 }).join('')).join('')
}
function moreInfo(){
 return `<h3>11 · Special requirements</h3>${textArea('resources','Resources · Optional','Facilities, software or special equipment',2)}
 <h3>12 · References</h3>${textArea('refs','Course references','Enter one reference per line.',4)}
 <h3>13 · Curriculum design</h3><div class="form-grid">${field('future','Future Ready Curriculum',O.future)}${field('excel','EXCEL',O.excel)}</div>
 <h3>14 · Sustainability and AI</h3><div class="form-grid">${field('sdg','Primary SDG',O.sdg)}${field('sdg2','Additional SDG · Optional',O.sdg)}${field('ai','AI component',['Yes','No'])}</div>
 <h3>15 · Approval details</h3><div class="form-grid">${field('faculty','Faculty · Optional',null,'Meeting or date')}${field('senate','Senate · Optional',null,'Meeting or date')}</div>`
}
const canEdit=()=>!admin&&['Not started','Returned','In progress'].includes(detailData.status)
async function openRecord(id,at=0){
 const d=await api('detail',{id})
 detailData=d;academic=d.meta.session;part=at;errors={};dirty=false
 await showVersion(!canEdit()&&d.history.length?d.history[0].v:0)
 window.scrollTo(0,0)
}
async function showVersion(v){
 const d=detailData,request=++selection
 const next=v?await api('version',{id:d.id,v}):d
 if(d!==detailData||request!==selection)return
 record=next;preview=!!v
 version=v;form=record.form;meta=record.meta;editable=canEdit()&&!v
 renderEditor()
 enter($(".record"));enter($(".editor,.workspace main > .guide"),45)
}
function reviewTime(t){
 return t?new Date(t).toLocaleString('en-GB',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false}):'Pending'
}
function renderEditor(){
 const d=detailData,latest=d.history[0],rev=d.history.find(x=>x.v===version),comment=rev?.comment||(!version&&d.status==='Returned'?latest?.comment:'')
 let tools=(form?btn('Save as PDF','file-down','pdf'):'')+
 (editable?btn('Save draft','save','save')+btn('Submit','send','submitAsk','primary'):
 admin&&d.status==='Submitted'&&version===latest.v?btn('Review','clipboard-check','reviewAsk','primary'):
 !admin&&d.status==='Approved'&&version===latest.v?btn('Revise','pencil-line','reviseAsk','primary'):'')
 let top=`<div class="line backline"><button class="back" data-act="nav" data-id="${view}">${icon('arrow-left',16)} Back to ${navs().find(n=>n[0]===view)[2].toLowerCase()}</button><span id="saveState">${preview?'Read only':editable?(dirty?'Unsaved changes':'Draft workspace'):'Read only'}</span></div>
 <div class="heading record"><div><div class="line">${courseIcon(meta)}<h1>${esc(meta.name)}</h1>${version?'<span class="course-state">Course status '+pill(d.status)+'</span>':pill(d.status)}</div>
 <p>${esc(meta.code)} · ${esc(meta.program)} · Semester ${meta.semester} · ${esc(who(meta.owner).name)}</p></div><div class="actions">${tools}</div></div>`
 let pick=d.history.length?`<label class="version-picker">Viewing<select id="version" aria-label="Record version">${canEdit()?opt(0,'Current draft',version):''}${d.history.map(h=>opt(h.v,'Version '+h.v+' · '+h.decision,version)).join('')}</select></label>`:''
 const side=admin&&d.status!=='Submitted'&&(!version||version===latest.v)?btn('Reassign','user-round-pen','assignAsk'):''
 const audit=rev?`<div class="version-meta"><div><small>Version status</small>${pill(rev.decision)}</div><div><small>Submitted at</small>${reviewTime(rev.sent)}</div><div><small>Reviewed at</small>${reviewTime(rev.reviewed)}</div></div>`:''
 const info=`${pick||side?`<div class="versions panel">${pick}${audit}${side}</div>`:''}${comment?`<div class="notice feedback">${icon('message-square-text',18)}<div><b>Reviewer feedback</b><p>${esc(comment)}</p></div></div>`:''}`
 const switcher=form?`<div class="viewbar"><div class="view-tabs" role="group" aria-label="Record view">
 ${['Table 4 preview','Section view'].map((label,i)=>`<button data-act="display" data-id="${i}" aria-pressed="${preview===(i===0)}">${icon(i?'list':'file-spreadsheet',16)}${label}</button>`).join('')}</div>
 ${preview?'<label class="zoom">Zoom<select id="paperScale"><option value="1">Fit width</option><option value="1.25">125%</option><option value="1.5">150%</option><option value="2">200%</option><option value="3">300%</option></select></label>':''}</div>`:''
 let body=preview?`<div class="paper-tray"><p role="status">Preparing Table 4…</p></div>`:form?`<div class="editor"><div class="panel steps">${sections.map(([num,title,ic],i)=>`<button data-act="part" data-id="${i}" class="${part===i?'current':''}">${icon(ic)}<span>${title}</span>${errors[i]?icon('circle-alert',16):`<small>${num}</small>`}</button>`).join('')}</div>
 <section class="panel sheet"><header><h2>${sections[part][1]}</h2><p>${sections[part][3]}</p></header>
 ${errors[part]?`<div class="warning">${errors[part].map(esc).join('<br>')}</div>`:''}
 <fieldset ${editable?'':'disabled'}>${[courseInfo,mapping,skills,learning,assessments,moreInfo][part]()}</fieldset>
 <div class="line bottom">${part?btn('Previous','chevron-left','part','secondary',idAttr(part-1)):'<span></span>'}${part<5?btn('Next section','chevron-right','part','primary',idAttr(part+1)):editable?btn('Submit for review','send','submitAsk','primary'):''}</div></section></div>`:
 `<article class="panel guide"><h2>Course assignment</h2><p>Draft content is private to the assigned coordinator. A submitted version will appear here for review.</p><div class="summary">${read('Course name · English',meta.name)}${read('Bahasa Melayu',meta.bm)}${read('Calculated credits',d.credits)}${read('Classification',meta.category)}</div><div class="person">${avatar(who(meta.owner))}<b>${esc(who(meta.owner).name)}</b><small>Assigned coordinator</small></div></article>`
 el.innerHTML=shell(top+info+switcher+body)
 if(preview)loadPaper($('.paper-tray'),d.id,version)
 document.title=meta.code+' · Table 4'
 $('.steps .current')?.scrollIntoView({block:'nearest',inline:'nearest'})
}
async function loadPaper(tray,id,v){
 try{
  const html=await previewDocument(id,v)
  if(!tray.isConnected)return
  const frame=document.createElement('iframe')
  frame.title='Table 4 · '+meta.code+(v?' · Version '+v:' · Draft')
  frame.className='form-paper'
  const zoom=$('#paperScale')
  frame.style.width=zoom.value*100+'%'
  zoom.onchange=()=>{frame.style.width=zoom.value*100+'%'}
  frame.onload=()=>{
   const doc=frame.contentDocument
   if(!doc?.body)return
   const sync=()=>{frame.style.height=Math.ceil(doc.body.getBoundingClientRect().height)+'px'}
   new ResizeObserver(sync).observe(doc.body)
   sync()
  }
  frame.srcdoc=html
  tray.replaceChildren(frame)
 }catch(e){
  if(tray.isConnected)tray.querySelector('p').textContent='Preview unavailable. '+e.message+' You can still use Section view.'
 }
}
async function previewDocument(id,v){
 return renderForm(meta,form)
}
function changed(){
 if(errors[part]){
  delete errors[part]
  $('.sheet .warning')?.remove()
  $('.steps .current .icon:last-child')?.remove()
 }
 dirty=true;clearTimeout(saveTimer)
 $('#saveState').textContent='Unsaved changes'
 saveTimer=setTimeout(flush,950)
}
async function flush(){
 clearTimeout(saveTimer)
 if(saving&&!(await saving))return false
 if(!dirty||!editable)return true
 const d=detailData;dirty=false
 saving=(async()=>{
 try{
  Object.assign(d,await api('save',{...address(),form}))
  if(!dirty&&$('#saveState'))$('#saveState').textContent='Draft saved'
  if($('.record .pill'))$('.record .pill').outerHTML=pill(d.status)
  return true
 }catch(err){dirty=true;notify(err.message,true);return false}
 finally{saving=null}
 })()
 const ok=await saving
 return ok&&dirty?flush():ok
}
window.addEventListener('beforeunload',e=>{if(dirty||saving){e.preventDefault();e.returnValue=true}})
document.addEventListener('input',e=>{
 const t=e.target,key=t.dataset.key||t.dataset.multi
 if(!editable||!detailData||!key)return
 let path=key.split('.'),k=path.pop(),parent=path.reduce((a,b)=>a[b],form)
 if(t.dataset.multi){
  parent[k]=t.checked?[...parent[k],t.value]:parent[k].filter(v=>v!==t.value)
 }else parent[k]=t.type==='checkbox'?t.checked:t.value
 if(k==='plo'){
  const area=O.areas[t.value-1]
  parent.teach=parent.teach.filter(x=>area?.[3].includes(x))
  parent.assess=parent.assess.filter(x=>area?.[4].includes(x))
  if(!levelsFor(t.value).includes(parent.level))parent.level=''
 }
 if(k==='plo'||k==='assess'||k==='method')syncMethods()
 changed()
 if(k==='plo'||k==='skills'||k==='method')renderEditor()
 if($('#totals'))$('#totals').innerHTML=summary()
})
function syncMethods(){
 for(const a of form.assessments){
  const options=eligiblePlos(form,a.method)
  if(a.method&&!options.length){
   a.method=''
   notify('A method changed in item 8. Select a replacement in Assessments.')
  }
  a.plos=options.length===1?options:(a.plos||[]).filter(p=>options.includes(p))
 }
}
document.addEventListener('change',async e=>{
 if(e.target.id!=='version')return
 try{if(await flush())await showVersion(+e.target.value)}catch(err){notify(err.message,true)}
})
function ask(type,title,body,action){
 show(`<form id="${type}">${dialogTitle(title)}<div class="dialog-body">${body}</div><footer>${btn('Cancel','','close')}<button class="btn primary">${action}</button></footer></form>`)
}
async function editorAction(act,id,b){
 if(!detailData)return
 const d=detailData
 if(act==='display'){
  const next=id==='0'
  if(preview===next||!(await flush()))return
  preview=next;renderEditor()
  return
 }
 if(act==='pdf'){
  if(!(await flush()))return
  printTable4()
  return
 }
 if(act==='part'){
  if(!(await flush()))return
  const direction=Math.sign(+id-part)
  part=+id;renderEditor();window.scrollTo(0,0)
  if(direction)enter($('.sheet'),0,direction*12,0)
  return
 }
 if(act==='assignAsk')return ask('assign','Reassign course',`<label>Coordinator<select name="owner">${options(ownerOptions(),d.meta.owner)}</select></label>`,'Assign')
 if(act==='reviewAsk')return ask('review','Review version '+version,`<label>Decision<select name="decision">${options([['Approved','Approve'],['Returned','Return for changes']])}</select></label><br><label>Comments<textarea rows="4" name="comment" placeholder="Required when returning a record"></textarea></label>`,'Confirm decision')
 if(act==='reviseAsk')return ask('revise','Create a new draft?',`<p>The approved version remains available in the version menu.</p>`,'Create draft')
 if(!editable)return
 switch(act){
 case 'save':if(await flush())notify('Draft saved');return
 case 'submitAsk':
  if(await flush())ask('submit','Submit for review?',`<p>We will check all sections. If complete, this version will be locked and available to the administrator profile in this browser.</p>`,'Check and submit')
  return
 case 'staffAdd':form.staff.push('');break
 case 'staffDel':form.staff.splice(+id,1);break
 case 'cloAdd':form.clos.push({id:crypto.randomUUID(),en:'',bm:'',plo:'',level:'',teach:[],assess:[]});break
 case 'cloDel':{
  const [removed]=form.clos.splice(+id,1)
  syncMethods()
  for(const r of form.topics)if(r.clo===removed.id)r.clo=''
  break
 }
 case 'topicAdd':form.topics.push({title:'',clo:'',h:Array(9).fill('')});break
 case 'topicDel':form.topics.splice(+id,1);break
 case 'assessAdd':form.assessments.push({kind:id,method:'',plos:[],weight:'',h:['','','']});break
 case 'assessDel':form.assessments.splice(+id,1);break
 default:return
 }
 changed();renderEditor()
 if(act.endsWith('Add')){
  const list=$$(({cloAdd:'.subpanel textarea[data-key$=".en"]',staffAdd:'.staff-row input',topicAdd:'.subpanel input[data-key$=".title"]',assessAdd:`[data-key="assessments.${form.assessments.length-1}.method"]`})[act])
  const added=list.at(-1)
  added?.focus()
  enter(added?.closest('.subpanel,.staff-row,.assessment-block'))
 }
}
async function formSubmit(f,b){
 const action=f.id
 if(!(await flush()))return
 const result=await api(action,{...address(),...b,...(action==='submit'?{form}:{})})
 close()
 if(result.errors){
  preview=false;errors=result.errors;part=+Object.keys(errors)[0];renderEditor();window.scrollTo(0,0)
  enter($('.sheet .warning'))
  notify('Check the highlighted sections before submitting.',true);return
 }
 await refresh();await openRecord(detailData.id,part)
 notify(({review:'Review recorded',assign:'Coordinator updated',submit:'Submitted for review',revise:'New draft ready'})[action])
}
