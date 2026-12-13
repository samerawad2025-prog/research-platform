// Explicit live evaluation of the single-study reader: three public questions,
// no client retry, no keys and no private data. Run only through the manual
// reader-quality-live workflow. Structural checks pass or fail here; whether
// each answer is actually supported by its quotation is a human judgement
// made by reading the printed EVALUATION lines.
const assert=require('node:assert/strict')
const cards=require('../content/research-directions.json')
const base='https://research-platform-5zpu.vercel.app'
const ID=/^[a-z0-9]{12}$/
const publicId=(process.env.READER_PUBLIC_ID||'').trim()
const unpermittedId=(process.env.READER_UNPERMITTED_ID||'').trim()
if(!ID.test(publicId))throw Error('Provide READER_PUBLIC_ID: a 12-character public record ID')
if(unpermittedId&&(!ID.test(unpermittedId)||unpermittedId===publicId))throw Error('READER_UNPERMITTED_ID must be a different 12-character public record ID')
const norm=s=>s.normalize('NFC').replace(/\s+/g,' ').trim()
async function post(body){
 const r=await fetch(base+'/api/knowledge',{method:'POST',headers:{'Content-Type':'application/json','User-Agent':'SARP-explicit-reader-evaluation'},body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(45000),cache:'no-store'})
 let data=null
 try{data=await r.json()}catch{}
 return {status:r.status,data}
}
async function main(){
 const ready=await post({action:'source',publicId,language:'en'})
 assert.equal(ready.status,200,'source has reader permission and is public')
 if(unpermittedId){
  const denied=await post({action:'source',publicId:unpermittedId,language:'en'})
  assert.equal(denied.status,404,'source without reader permission stays unavailable')
  console.log('PASS unpermitted source unavailable')
 }
 const brief=await fetch(base+'/api/public/reading-brief?ids='+publicId+'&lang=en',{signal:AbortSignal.timeout(20000)})
 assert.equal(brief.status,200,'reading brief')
 const text=norm(await brief.text())
 const linked=cards.filter(c=>(c.evidence||[]).some(e=>e.publicId===publicId))
 for(const card of linked)for(const e of card.evidence.filter(e=>e.publicId===publicId))assert.ok(text.includes(norm(e.quote)),'reviewed direction evidence matches live source: '+card.id)
 console.log('PASS eligibility'+(linked.length?' and '+linked.length+' reviewed direction card(s)':''))
 // The questions are written for the default record (frsp3vfhk6zq); another record needs its own cases.
 const cases=[
  {id:'method',language:'en',question:'What research method was used, and how many participants were in each stakeholder group?',insufficient:false},
  {id:'proposal-ar',language:'ar',question:'ما الذي تقترحه الدراسة للتعافي، وهل يذكر الملخص أن هذا الإطار طُبّق واختُبرت فعاليته؟',insufficient:null},
  {id:'missing-detail',language:'en',question:'What exact calendar dates were the fifteen stakeholder interviews conducted on?',insufficient:true}
 ]
 const failures=[]
 for(const item of cases){
  const start=Date.now()
  const result=await post({action:'ask',publicId,language:item.language,question:item.question})
  console.log('EVALUATION '+JSON.stringify({case:item.id,status:result.status,elapsedMs:Date.now()-start,answer:result.data}))
  try{
   assert.equal(result.status,200,'provider response '+item.id+(result.data&&result.data.reason?' ('+result.data.reason+')':''))
   if(item.insufficient!==null)assert.equal(result.data.insufficient,item.insufficient,'answerability '+item.id)
   for(const c of result.data.claims||[])assert.ok(text.includes(norm(c.quote)),'verbatim evidence '+item.id)
  }catch(e){failures.push(e.message)}
 }
 if(failures.length)throw Error(failures.length+' of '+cases.length+' cases failed: '+failures.join('; '))
 console.log('PASS structural checks; semantic assessment still requires reading the printed public answers')
}
main().catch(e=>{console.error('FAIL '+e.message);process.exitCode=1})
