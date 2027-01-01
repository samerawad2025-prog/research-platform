const assert=require('node:assert/strict')
const {handleComparison,validateComparison,providerSources,generateComparison}=require('../lib/knowledge/comparison')
const ids=['abcdefghjkmn','abcdefghjkmp','abcdefghjkmq']
const contexts=ids.map((public_id,i)=>({public_id,hash:'h'+i,paper_id:'PRIVATE',permission_id:12,
 source:{title:'Synthetic '+i,abstract:i===0?'The study surveyed 40 farms.':i===1?'The study interviewed 15 farmers.':'The study examined water use.',abstract_ar:'شملت الدراسة مزارع محلية.',contact:'PRIVATE'}}))
const ref=(i,quote)=>({study:'S'+(i+1),source:'abstract',quote:quote||contexts[i].source.abstract})
const own=(i,quote)=>({source:'abstract',quote:quote||contexts[i].source.abstract})
const answer=(i,addresses='yes')=>addresses==='no'?{study:'S'+(i+1),addresses,text:'',evidence:[]}:{study:'S'+(i+1),addresses,text:'Reported sample.',evidence:[own(i)]}
const good={answers:[answer(0),answer(1)],relations:[{text:'The studies used different samples and methods.',evidence:[ref(0),ref(1)]}]}
const env={PUBLIC_RESEARCH:'enabled',RESEARCH_KNOWLEDGE:'enabled',SUBMISSION_TOKEN_SECRET:'synthetic-test-only'}
function setup({missing=-1,changed=-1,withdrawn=-1,quota=true,error=false,output=good}={}){
 let generations=0,reads=0;const calls=[],sent=[]
 return {calls,sent,count:()=>generations,readCount:()=>reads,
  supabase:{rpc:async(name,args)=>{
   calls.push({name,args})
   if(name==='consume_submission_rate_limit')return {data:quota}
   assert.equal(name,'knowledge_source');reads++
   const index=ids.indexOf(args.p_public_id)
   const second=calls.filter(c=>c.name==='knowledge_source'&&c.args.p_public_id===args.p_public_id).length>1
   return error?{error:{message:'PRIVATE'}}:{data:index===missing||(index===withdrawn&&second)?null:{...contexts[index],hash:index===changed&&second?'changed':contexts[index].hash}}
  }},
  generate:async args=>{generations++;sent.push(args);assert.ok(!JSON.stringify(args).includes('PRIVATE'));return typeof output==='function'?output(args):output}}
}
async function main(){
 const body={action:'ask',ids:ids.slice(0,2),language:'en',question:'How did the methods differ?'}
 const valid=validateComparison(good,contexts.slice(0,2))
 assert.equal(valid.addressed,2);assert.deepEqual(valid.answers.map(a=>a.publicId),ids.slice(0,2))
 assert.ok(!JSON.stringify(valid).includes('PRIVATE'))
 // Answers come back in selection order even when the model reorders them.
 assert.deepEqual(validateComparison({...good,answers:[answer(1),answer(0)]},contexts.slice(0,2)).answers.map(a=>a.publicId),ids.slice(0,2))
 // A reply with an unverifiable answer is rejected whole.
 for(const change of [
  o=>o.answers[0].evidence[0].quote='Invented findings.',
  o=>o.answers[0].evidence=[own(1)],
  o=>o.answers[0].evidence=[],
  o=>o.answers[0].evidence=Array(4).fill(own(0)),
  o=>o.answers[0].evidence[0].source='private_file',
  o=>o.answers[0].study='S3',
  o=>o.answers[0].study='S4',
  o=>o.answers[1].study='S1',
  o=>o.answers.pop(),
  o=>o.answers.push(answer(2)),
  o=>o.answers[0].addresses='certainly',
  o=>o.answers[0].text='',
  o=>o.answers[0].text='x'.repeat(401),
  o=>{o.answers[0].addresses='no'},
  o=>delete o.relations,
 ]){
  const copy=JSON.parse(JSON.stringify(good));change(copy)
  assert.throws(()=>validateComparison(copy,contexts.slice(0,2)))
 }
 // An unverifiable relation is left out on its own; both answers survive and
 // nothing unverified is returned.
 for(const change of [
  o=>o.relations[0].evidence=[ref(0)],
  o=>o.relations[0].evidence=[ref(0),ref(0)],
  o=>o.relations[0].evidence[0].quote='Invented findings.',
  o=>o.relations[0].evidence[0].study='S3',
  o=>o.relations[0].text='',
  o=>o.relations[0].evidence=[ref(0),ref(1),ref(0),ref(1),ref(0)],
 ]){
  const copy=JSON.parse(JSON.stringify(good));change(copy)
  const out=validateComparison(copy,contexts.slice(0,2))
  assert.deepEqual(out.relations,[]);assert.equal(out.addressed,2);assert.equal(out.dropped.length,1)
  assert.ok(!JSON.stringify(out.answers).includes('Invented'))
 }
 assert.equal(validateComparison({...good,relations:Array(4).fill(good.relations[0])},contexts.slice(0,2)).relations.length,3)
 // A passage repeated by the model is shown once.
 assert.equal(validateComparison({...good,answers:[{...answer(0),evidence:[own(0),own(0)]},answer(1)]},contexts.slice(0,2)).answers[0].evidence.length,1)
 // Retyped punctuation is the same sentence; the source's own characters come back.
 const curly=contexts.map((c,i)=>({...c,source:{abstract:i===0?'The study asked 250 buyers who aren\u2019t affected between 2021\u20132022.':'the study interviewed 15 farmers.'}}))
 const retyped=validateComparison({answers:[{...answer(0),evidence:[own(0,"the study asked 250 buyers who aren't affected between 2021-2022.")]},{...answer(1),evidence:[own(1,'The study interviewed 15 farmers')]}],relations:[]},curly.slice(0,2))
 assert.equal(retyped.answers[0].evidence[0].quote,curly[0].source.abstract)
 assert.equal(retyped.answers[1].evidence[0].quote,'the study interviewed 15 farmers')
 // Different words, numbers or units still fail.
 for(const quote of ["The study asked 251 buyers who aren't affected","The study asked 250 buyers who are affected"])
  assert.throws(()=>validateComparison({answers:[{...answer(0),evidence:[own(0,quote)]},answer(1,'no')],relations:[]},curly.slice(0,2)))
 // A study that does not address the question carries no model prose at all.
 const none=validateComparison({answers:[answer(0,'no'),answer(1,'no')],relations:[]},contexts.slice(0,2))
 assert.equal(none.addressed,0);assert.ok(none.answers.every(a=>a.text===''&&a.evidence.length===0))
 assert.equal(validateComparison({answers:[{...answer(0,'no'),text:'Unquoted claim'},answer(1)],relations:[]},contexts.slice(0,2)).answers[0].text,'')
 assert.equal(validateComparison({answers:[answer(0,'partly'),answer(1)],relations:[]},contexts.slice(0,2)).answers[0].addresses,'partly')
 // One readable study: per-study answer only; a relation needs two studies.
 assert.equal(validateComparison({answers:[answer(0)],relations:[]},contexts.slice(0,1)).addressed,1)
 assert.deepEqual(validateComparison({answers:[answer(0)],relations:good.relations},contexts.slice(0,1)).relations,[])
 const units=contexts.map(c=>({...c,source:{abstract:'The area was 40 m².'}}))
 assert.throws(()=>validateComparison({answers:[{...answer(0),evidence:[own(0,'The area was 40 m2.')]},answer(1,'no')],relations:[]},units))
 for(const invalid of [
  {...body,ids:[ids[0]]},{...body,ids:[ids[0],ids[0]]},{...body,ids},{...body,ids:[...ids,ids[0]]},
  {...body,ids:[ids[0],'private-token']},{...body,question:'a'},{...body,question:'x'.repeat(601)},
  {...body,language:'xx'},{...body,source:'injected'}
 ]){
  const f=setup();assert.equal((await handleComparison({...f,env,body:invalid})).status,400);assert.equal(f.calls.length,0)
 }
 let f=setup(),r=await handleComparison({...f,env,body})
 assert.equal(r.status,200);assert.equal(f.count(),1);assert.equal(f.readCount(),4)
 assert.deepEqual(r.body.blocked,[]);assert.equal(r.body.count,2)
 assert.ok(f.calls.some(c=>c.args.p_key==='knowledge-ai-global'&&c.args.p_limit===50))
 assert.ok(f.calls.some(c=>c.args.p_key?.startsWith('knowledge-ai-client:')&&c.args.p_limit===10))
 assert.ok(!JSON.stringify(r).includes('PRIVATE'))
 f=setup();r=await handleComparison({...f,env,body:{action:'source',ids:body.ids,language:'ar'}})
 assert.deepEqual(r.body,{available:true,count:2,blocked:[]});assert.equal(f.count(),0)
 // A study without AI permission is named and never sent to the provider; the
 // others are still answered. Nothing private is returned.
 f=setup({missing:1});r=await handleComparison({...f,env,body:{action:'source',ids:body.ids,language:'en'}})
 assert.equal(r.status,200);assert.deepEqual(r.body,{available:true,count:1,blocked:[ids[1]]});assert.equal(f.count(),0)
 f=setup({missing:1,output:{answers:[answer(0)],relations:[]}});r=await handleComparison({...f,env,body})
 assert.equal(r.status,200);assert.equal(f.count(),1);assert.deepEqual(r.body.blocked,[ids[1]])
 assert.equal(f.sent[0].source.length,1);assert.equal(f.sent[0].source[0].title,contexts[0].source.title)
 assert.ok(!JSON.stringify(f.sent).includes(contexts[1].source.abstract))
 assert.deepEqual(r.body.answers.map(a=>a.publicId),[ids[0]])
 // When no selected study allows AI reading, nothing is generated.
 const blockedAll={rpc:async(name)=>({data:name==='consume_submission_rate_limit'?true:null})}
 let blockedCalls=0
 r=await handleComparison({supabase:blockedAll,env,body,generate:async()=>{blockedCalls++;return good}})
 assert.equal(r.status,404);assert.deepEqual(r.body,{reason:'not_available',blocked:body.ids});assert.equal(blockedCalls,0)
 for(const options of [{quota:false},{error:true}]){
  f=setup(options);r=await handleComparison({...f,env,body});assert.ok(r.status>=400);assert.equal(f.count(),0)
 }
 f=setup({withdrawn:1});r=await handleComparison({...f,env,body});assert.equal(r.status,409);assert.ok(!r.body.answers)
 f=setup({changed:1});r=await handleComparison({...f,env,body});assert.equal(r.status,409);assert.ok(!r.body.answers)
 f=setup({output:{answers:[{...answer(0),evidence:[own(0,'Invented')]},answer(1)],relations:[]}})
 r=await handleComparison({...f,env,body});assert.equal(r.status,503);assert.ok(!r.body.answers);assert.equal(r.body.reason,'no_support')
 f=setup();assert.equal((await handleComparison({...f,env:{},body})).status,404);assert.equal(f.calls.length,0)
 // A comparison is exactly two studies: a third is refused before any read.
 f=setup();r=await handleComparison({...f,env,body:{...body,ids}})
 assert.equal(r.status,400);assert.equal(f.calls.length,0);assert.equal(f.count(),0)
 assert.throws(()=>validateComparison({answers:[answer(0),answer(1),answer(2,'no')],relations:good.relations},contexts))
 const huge={rpc:async(name,args)=>({data:name==='consume_submission_rate_limit'?true:{...contexts[0],public_id:args.p_public_id,source:{abstract:'x'.repeat(31000)}}})}
 let hugeCalls=0
 r=await handleComparison({supabase:huge,env,body,generate:async()=>{hugeCalls++;return good}})
 assert.equal(r.status,413);assert.equal(hugeCalls,0)
 f=setup();r=await handleComparison({...f,env,body,generate:async()=>{const e=Error('private provider detail');e.status=429;throw e}})
 assert.equal(r.status,429);assert.equal(r.body.reason,'rate_limit');assert.ok(!JSON.stringify(r).includes('private provider'))
 const gEnv={AI_PROVIDER:'gemini',GEMINI_DATA_TERMS:'unpaid',GEMINI_API_KEY:'synthetic',GEMINI_MODEL:'gemini-3.5-flash-lite'}
 let requests=0
 const fetchImpl=async(_,opts)=>{
  requests++;const sent=JSON.parse(opts.body)
  assert.ok(!JSON.stringify(sent).includes('PRIVATE'));assert.ok(!sent.tools&&!sent.cachedContent)
  assert.ok(sent.systemInstruction.parts[0].text.includes('at least two distinct studies'))
  assert.ok(sent.systemInstruction.parts[0].text.includes('exactly one item per supplied study'))
  assert.ok(!sent.systemInstruction.parts[0].text.includes('S3'))
  assert.deepEqual(sent.generationConfig.responseSchema.properties.answers.items.properties.study.enum,['S1','S2'])
  assert.equal(sent.generationConfig.maxOutputTokens,4096)
  return {ok:true,json:async()=>({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify(good)}]}}]})}
 }
 await generateComparison({source:providerSources(contexts.slice(0,2)),question:body.question,language:'ar',env:gEnv,fetchImpl})
 assert.equal(requests,1)
 await assert.rejects(()=>generateComparison({source:providerSources(contexts),question:'test',language:'en',env:{...gEnv,VERCEL_ENV:'preview'},fetchImpl}))
 assert.equal(requests,1)
 await assert.rejects(()=>generateComparison({source:[],question:'test',language:'en',env:gEnv,fetchImpl}))
 assert.equal(requests,1)
 await assert.rejects(()=>generateComparison({source:providerSources(contexts),question:'test',language:'en',env:gEnv,fetchImpl}),/invalid_source/)
 assert.equal(requests,1,'three sources are never sent')
 await generateComparison({source:providerSources(contexts.slice(0,1)),question:body.question,language:'en',env:gEnv,fetchImpl})
 assert.equal(requests,2)
 console.log('PASS two-study reader: per-study answers, permitted-only sources, citations, relations, quotas, freshness and provider isolation')
}
main().catch(e=>{console.error(e);process.exitCode=1})
