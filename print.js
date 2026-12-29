'use strict'
// Static Pages has no PDF service. Render the complete current version for Save as PDF.
function printTable4(){
 const d=form,m=meta,t=totals()
 const label=(codes,dict)=>codes.map(c=>dict[c]).join('\n')
 const val=x=>esc(x==null||x===''?'—':x)
 const text=(en,bm)=>`<i>${val(en)}</i><br>${val(bm)}`
 const row=(name,html)=>`<tr><th style="width:30%">${name}</th><td>${html}</td></tr>`
 const table=(head,rows)=>`<table><thead><tr>${head.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(x=>`<td>${val(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`
 const title=`<header><strong>${val(m.code)} · ${val(m.name)}</strong><span>${val(m.session)} · ${version?'Version '+version:'Draft'} · Demo</span></header>`
 const clos=d.clos.map((c,i)=>row('CLO'+(i+1)+' / HPK'+(i+1),text(c.en,c.bm)+`<br><b>${val(c.level)} · ${c.plo?'PLO'+val(c.plo):'—'}</b>`)).join('')
 const ticks=d.clos.map((c,i)=>[i+1,...O.areas.map((a,j)=>+c.plo===j+1?'✓':' '),O.areas[c.plo-1]?.[1]])
 const topic=r=>d.clos.findIndex(c=>c.id===r.clo)+1||'—'
 const hours=r=>+total([r]).toFixed(4)
 const article=document.createElement('article')
 article.id='printout'
 article.innerHTML=`<section>${title}
 <h2>Table 4 · Summary of Course Information / Ringkasan Maklumat Kursus</h2>
 <table>${row('1 · Course / Kursus',text(m.name,m.bm)+'<br>'+val(m.code)+' · '+val(m.category)+' · '+val(m.program))}
 ${row('2 · Synopsis / Sinopsis',text(d.en,d.bm))}
 ${row('3 · Academic staff / Staf akademik',val(d.staff.join('\n')))}
 ${row('4 · Offering / Penawaran','Year '+val(d.year)+' · Semester '+val(m.semester)+(d.remarks?' · '+val(d.remarks):''))}
 ${row('5 · Credits / Nilai kredit',`<b>${t.credits}</b> · ${t.hours} SLT hours · ${t.base} hours per credit`)}
 ${row('6 · Prerequisites / Prasyarat',val(d.pre))}</table>
 <h3>7 · Course learning outcomes / Hasil pembelajaran kursus</h3><table>${clos}</table>
 <h3>8 · CLO–PLO mapping / Pemetaan HPK–HPP</h3>
 <div class="ticks-print">${table(['CLO',...O.areas.map((_,i)=>'PLO'+(i+1)),'MQF'],ticks)}</div>
 ${table(['CLO','Teaching methods / Kaedah pengajaran','Assessment methods / Kaedah pentaksiran'],d.clos.map((c,i)=>[i+1,label(c.teach,O.teach),label(c.assess,O.assess)]))}
 </section><section>${title}
 <table>${row('9 · Transferable skills / Kemahiran boleh pindah',val([...d.skills,d.other].filter(Boolean).join('\n')))}</table>
 <h3>10 · Student learning time / Masa pembelajaran pelajar</h3>
 Physical and online hours are shown in the order Lecture / Tutorial / Practical / Other.
 ${table(['Course content / Kandungan','CLO','Physical','Online','Self','SLT'],d.topics.map(r=>[r.title,topic(r),r.h.slice(0,4).map(Number).join(' / '),r.h.slice(4,8).map(Number).join(' / '),+r.h[8],hours(r)]))}
 ${table(['Assessment','Method / Kaedah','PLO','Weight %','Physical','Online','Self','SLT'],['Continuous','Final'].flatMap(k=>d.assessments.filter(r=>r.kind===k).map(r=>[k,O.assess[r.method],r.plos.map(p=>'PLO'+p).join(', '),r.weight,...r.h.map(Number),hours(r)])))}
 <strong>Teaching ${t.topics} h · Assessments ${t.assess} h · Weight ${t.weight}% · Total SLT ${t.hours} h · Credits ${t.credits}</strong>
 <table>${row('11 · Special requirements / Keperluan khas',val(d.resources))}
 ${row('12 · References / Rujukan',val(d.refs))}
 ${row('13 · Curriculum / Kurikulum',val(d.future)+'<br>EXCEL · '+val(d.excel))}
 ${row('14 · SDG / AI',val([d.sdg,d.sdg2].filter(Boolean).join('\n'))+'<br>AI · '+val(d.ai))}
 ${row('15 · Approval / Kelulusan','Faculty · '+val(d.faculty)+'<br>Senate · '+val(d.senate))}</table></section>`
 document.querySelector('#printout')?.remove()
 document.body.append(article)
 window.addEventListener('afterprint',()=>article.remove(),{once:true})
 window.print()
}
