const {isPublicEnabled,siteOrigin}=require('./server')
const {loadReadingSources}=require('./comparison')
const {RESEARCH_PLAN_MESSAGES}=require('../i18nResearchPlan')
const {COMPARISON_MESSAGES}=require('../i18nComparison')
const {ROWS,designFor}=require('./researchDesign')
const line=value=>String(value||'').replace(/[\r\n\t]+/g,' ').trim()
async function readingBrief({sb,params,env=process.env,now=new Date()}){
 const lang=params.get('lang')||'en',t=COMPARISON_MESSAGES[lang]||COMPARISON_MESSAGES.en
 const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Content-Type':'text/plain; charset=utf-8'}
 const fail=status=>({status,headers,body:t.briefError})
 if(!isPublicEnabled(env))return fail(404)
 if(!['en','ar'].includes(lang)||params.toString().length>1500||
   [...params.keys()].some(k=>!['ids','q','lang'].includes(k)||params.getAll(k).length!==1))return fail(400)
 const origin=siteOrigin(env)
 if(!sb||!origin)return fail(503)
 const result=await loadReadingSources(sb,params.get('ids'),params.get('q'))
 if(result.state!=='ready')return fail(result.state==='choose'?400:result.state==='missing'?404:503)
 const lines=[t.briefTitle,t.prepared+': '+now.toISOString(),'',t.briefSnapshot,'',t.briefQuestion+': '+(line(result.question)||t.briefNoQuestion),'',t.briefSources]
 const single=result.records.length===1
 if(single)lines.push(RESEARCH_PLAN_MESSAGES[lang].singleScope)
 result.records.forEach((p,i)=>{
  const title=lang==='ar'?p.title_ar||p.title:p.title||p.title_ar
  // Two studies carry the same A/B labels as the comparison page.
  lines.push('',(single?'1. ':t.study(t.studyLabels[i])+': ')+line(title||t.absent),t.year+': '+line(p.year||t.absent),origin+'/research/'+p.public_id)
  // Verbatim sentences only, labelled as picked by wording, never rewritten.
  const design=designFor(p.design,lang)
  if(design){
   lines.push(t.briefDesign+' ('+t.designNote+')',origin+'/research/'+p.public_id+'#'+(design.field==='abstract_ar'?'abstract-ar':'abstract-en'))
   for(const row of ROWS){
    const items=design.rows[row]
    lines.push('- '+t[row]+': '+(items.length?items.map(e=>'“'+(e.before?'…':'')+line(e.text)+(e.after?'…':'')+'”').join(' '):row==='limits'?t.limitsAbsent:t.designAbsent))
   }
  }
  // A one-study plan has no comparison question. Include the approved
  // abstracts verbatim, rather than inventing a finding to build upon.
  if(single){
   for(const field of ['abstract','abstract_ar']){
    if(p[field])lines.push(t.abstract+':',p[field],origin+'/research/'+p.public_id+'#'+(field==='abstract_ar'?'abstract-ar':'abstract-en'))
   }
   if(!p.abstract&&!p.abstract_ar)lines.push(t.absent)
  }
  if(p.excerpts.length){
   lines.push(t.passages+':')
   for(const e of p.excerpts)lines.push((e.before?'…':'')+e.text+(e.after?'…':''),origin+'/research/'+p.public_id+'#'+(e.field==='abstract_ar'?'abstract-ar':'abstract-en'))
  }else if(!single)lines.push(t.briefNoExcerpt)
 })
 lines.push('',t.questions,...(single?RESEARCH_PLAN_MESSAGES[lang].singlePrompts:t.prompts).map((p,i)=>(i+1)+'. '+p),'',t.narrow)
 return {status:200,headers:{...headers,'Content-Disposition':'attachment; filename="sarp-reading-brief-'+lang+'.txt"'},body:lines.join('\n')+'\n'}
}
module.exports={readingBrief}
