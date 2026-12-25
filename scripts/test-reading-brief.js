const assert=require('node:assert/strict')
const {readingBrief}=require('../lib/public/readingBrief')
const ids=['abcdefghjkmn','abcdefghjkmp'],env={PUBLIC_RESEARCH:'enabled',PUBLIC_SITE_ORIGIN:'https://example.invalid'}
let reads=0,missing=false,broken=false
const sb={rpc:async(_,args)=>{reads++;return broken?{error:{}}:{data:missing?null:{public_id:args.p_public_id,title:'Synthetic study',title_ar:'دراسة تجريبية',year:2026,abstract:'Water use was measured on 40 farms.',abstract_ar:'شملت الدراسة 40 مزرعة.',private_token:'PRIVATE',email:'PRIVATE'}}}}
async function main(){
 const params=new URLSearchParams({ids:ids.join(','),q:'water farms',lang:'en'}),now=new Date('2026-11-17T00:00:00Z')
 let r=await readingBrief({sb,params,env,now})
 assert.equal(r.status,200);assert.equal(reads,2)
 assert.ok(r.body.includes('Water use was measured on 40 farms.'));assert.ok(r.body.includes(env.PUBLIC_SITE_ORIGIN+'/research/'+ids[0]+'#abstract-en'))
 assert.ok(!r.body.includes('PRIVATE'));assert.ok(r.body.includes(now.toISOString()))
 // Design rows are quoted verbatim and labelled; an unstated limitation stays unstated.
 const {COMPARISON_MESSAGES:cm}=require('../lib/i18nComparison')
 assert.ok(r.body.includes(cm.en.briefDesign));assert.ok(r.body.includes('- '+cm.en.findings+': '))
 assert.ok(r.body.includes('- '+cm.en.limits+': '+cm.en.limitsAbsent))
 assert.equal(r.headers['Cache-Control'],'no-store');assert.ok(r.headers['Content-Disposition'].endsWith('en.txt"'))
 const ar=new URLSearchParams({ids:ids.join(','),q:'مزرعة',lang:'ar'})
 r=await readingBrief({sb,params:ar,env,now});assert.equal(r.status,200);assert.ok(r.body.includes('دراسة تجريبية'));assert.ok(r.body.includes('#abstract-ar'))
 assert.ok(r.body.includes(require('../lib/i18nComparison').COMPARISON_MESSAGES.ar.briefDesign))
 assert.ok(r.body.includes('الدراسة أ: دراسة تجريبية'),'two studies keep the page labels')
 r=await readingBrief({sb,params:new URLSearchParams({ids:ids.join(',')}),env,now});assert.equal(r.status,200);assert.ok(r.body.includes('No question specified.'))
 assert.ok(r.body.includes('Study B: Synthetic study'))
 // Two studies, no more and no fewer, and nothing is read otherwise.
 const before=reads
 for(const some of [ids[0],ids[0]+','+ids[0],ids.join(',')+',abcdefghjkmq']){
  assert.equal((await readingBrief({sb,params:new URLSearchParams({ids:some,lang:'en'}),env,now})).status,400)
 }
 assert.equal(reads,before)
 const mismatch={rpc:async()=>({data:{public_id:ids[1],title:'Wrong source'}})}
 assert.equal((await readingBrief({sb:mismatch,params,env,now})).status,404)
 missing=true;r=await readingBrief({sb,params,env,now});assert.equal(r.status,404);assert.ok(!r.body.includes('Synthetic'));assert.ok(!r.headers['Content-Disposition'])
 missing=false;broken=true;assert.equal((await readingBrief({sb,params,env,now})).status,503);broken=false
 for(const bad of ['ids=',params+'&lang=ar',params+'&token=private','ids=private&lang=en',params+'&q=other',params+'&unknown=x']){
  assert.equal((await readingBrief({sb,params:new URLSearchParams(bad),env,now})).status,400)
 }
 assert.equal((await readingBrief({sb,params,env:{},now})).status,404)
 assert.equal((await readingBrief({sb,params,env:{PUBLIC_RESEARCH:'enabled'},now})).status,503)
 console.log('PASS reading brief: bilingual evidence, safe links, no private fields, fresh eligibility and unavailable sources')
}
main().catch(e=>{console.error(e);process.exitCode=1})
