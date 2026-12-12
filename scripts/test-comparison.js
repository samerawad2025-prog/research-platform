const assert=require('node:assert/strict')
const {comparisonIds,loadComparison,loadReadingSources}=require('../lib/public/comparison')
const a='abcdefghjkmn',b='abcdefghjkmp',c='abcdefghjkmq'
async function main(){
 assert.deepEqual(comparisonIds([a,b]),[])
 assert.deepEqual(comparisonIds(a+','+a),[a])
 for(const raw of [a+',private-token',a+','+b+','+c+','+a,'',null])assert.deepEqual(comparisonIds(raw),[])
 let calls=0,hidden=false,failed=false
 const sb={rpc:async(name,args)=>{calls++;assert.equal(name,'public_record');return failed?{error:{}}:{data:hidden?null:{public_id:args.p_public_id,title:'Synthetic',abstract:'Reported evidence.',private_token:'never render',email:'never render'}}}}
 assert.equal((await loadComparison(sb,a)).state,'choose');assert.equal(calls,0)
 let r=await loadComparison(sb,a+','+b);assert.equal(r.state,'ready');assert.equal(calls,2)
 assert.ok(!JSON.stringify(r).includes('never render'))
 hidden=true;r=await loadComparison(sb,a+','+b);assert.equal(r.state,'missing');assert.deepEqual(r.records,[])
 hidden=false;failed=true;r=await loadComparison(sb,a+','+b);assert.equal(r.state,'unavailable');assert.deepEqual(r.records,[])
 const mismatch={rpc:async()=>({data:{public_id:c,title:'Wrong record'}})}
 assert.equal((await loadComparison(mismatch,a+','+b)).state,'missing')
 const evidence={rpc:async(_,args)=>({data:{public_id:args.p_public_id,title:'Water study',
   abstract:args.p_public_id===a?'Water use was measured on 40 farms.':'Employment was measured.',
   abstract_ar:'شملت الدراسة 40 مزرعة.'}})}
 r=await loadComparison(evidence,a+','+b,'How is water used on farms?')
 assert.equal(r.question,'How is water used on farms?')
 assert.equal(r.records[0].excerpts.length,1)
 assert.equal(r.records[0].excerpts[0].text,'Water use was measured on 40 farms.')
 assert.equal(r.records[1].excerpts.length,0,'missing evidence stays missing')
 r=await loadComparison(evidence,a+','+b,'كيف شملت الدراسة مزرعة؟')
 assert.ok(r.records.every(p=>p.excerpts.some(e=>e.field==='abstract_ar')))
 r=await loadComparison(evidence,a+','+b,'how can the')
 assert.deepEqual(r.terms,[])
 assert.ok(r.records.every(p=>p.excerpts.length===0))
 r=await loadComparison(evidence,a+','+b,'x'.repeat(250))
 assert.equal(r.question.length,200)
 // An older three-study link names the studies so the reader can pick a pair,
 // and carries no abstract, passage or design row until they do.
 r=await loadComparison(evidence,a+','+b+','+c,'water')
 assert.equal(r.state,'pick');assert.equal(r.records.length,3);assert.equal(r.question,'water')
 assert.deepEqual(Object.keys(r.records[0]).sort(),['public_id','title','title_ar','year'])
 assert.equal((await loadComparison(mismatch,a+','+b+','+c)).state,'missing','a withdrawn study is never named')
 assert.equal((await loadReadingSources(evidence,a+','+b+','+c)).state,'choose','a brief holds at most two studies')
 assert.equal((await loadReadingSources(evidence,a)).state,'ready','a reading plan may start from one study')
 r=await loadComparison(mismatch,a+','+b,'water')
 assert.equal(r.state,'missing');assert.equal(r.question,undefined)
 // Prepared questions: offered only when both abstracts address them, no AI.
 const {sharedQuestions}=require('../lib/public/comparisonQuestions')
 const {designProfile}=require('../lib/public/researchDesign')
 const study=(abstract,excerpts=[])=>({design:designProfile({abstract}),excerpts})
 const pair=[study('This study aimed to assess pump costs. A survey of 40 farms was used. The results show costs fell by 38%.',[{text:'40 farms',field:'abstract'}]),
  study('This research investigates why farmers adopt pumps. Interviews were conducted with 25 farmers. Findings indicate cost was the main barrier.')]
 let q=sharedQuestions(pair,'en','farms')
 assert.deepEqual(q.offered.map(x=>x.key),['aim','method','sample','findings'])
 assert.deepEqual(q.skipped.map(x=>[x.key,x.missing]),[['search',[1]],['limits',[0,1]]])
 assert.ok(q.offered.every(x=>x.items.length===2&&x.items.every(list=>list.length&&list.every(e=>e.field==='abstract'))))
 pair[1].excerpts=[{text:'25 farmers',field:'abstract'}]
 assert.equal(sharedQuestions(pair,'en','farms').offered[0].key,'search','a search matching both abstracts is offered first')
 assert.equal(sharedQuestions(pair,'en','').skipped.some(x=>x.key==='search'),false,'no search, nothing to skip')
 assert.deepEqual(sharedQuestions([pair[0]],'en').offered,[],'one study offers no comparison question')
 assert.deepEqual(sharedQuestions([pair[0],study('')],'en').offered,[],'an abstract with nothing to quote offers nothing')
 console.log('PASS comparison: bounded public identifiers, eligibility recheck, no partial result, field allowlist')
}
main().catch(e=>{console.error(e);process.exitCode=1})
