const assert = require('node:assert/strict')
const {handleKnowledge,handleKnowledgeAdmin,validateOutput}=require('../lib/knowledge/core')
const {generate,generationProfile,requestJson}=require('../lib/knowledge/gemini')
const env={RESEARCH_KNOWLEDGE:'enabled',PUBLIC_RESEARCH:'enabled',ADMIN_REVIEW:'enabled',SUBMISSION_TOKEN_SECRET:'synthetic-test-secret'}
const publicId='abcdefghjkmn',paperId='22222222-2222-4222-8222-222222222222',actor='11111111-1111-4111-8111-111111111111'
const context={public_id:publicId,paper_id:paperId,permission_id:1,hash:'source-hash',source:{title:'Synthetic study',abstract:'The study surveyed 40 farms. Water use fell by 12 percent.'}}
// A reader's claim cites a sentence by number; an article draft quotes it.
const good={insufficient:false,claims:[{text:'The study included 40 farms.',source:'abstract',sentence:1}]}
const quoted=[{text:'The study included 40 farms.',source:'abstract',quote:'The study surveyed 40 farms.'}]
function fixture(overrides={}){
  const calls=[];let generated=0
  const sb={auth:{getUser:async()=>({data:{user:{id:actor}}})},rpc:async(name,args)=>{
    calls.push({name,args})
    if(overrides[name])return overrides[name](args)
    return {data:name==='consume_submission_rate_limit'?true:name==='knowledge_source'?context:name==='knowledge_admin'?{source:context,draft:{id:'v1',source_hash:context.hash}}:name==='knowledge_permission'?{granted:true}:{ok:true},error:null}
  }}
  return{calls,supabase:sb,generate:async()=>{generated++;return good},count:()=>generated}
}
async function run(){
  // Public notice returns only immutable permission wording, never paper data.
  const noticeText='Synthetic notice', noticeCalls=[]
  const noticeDb={rpc:async()=>({data:true}),from:name=>{noticeCalls.push(name);return {select:()=>({eq:()=>({maybeSingle:async()=>({data:{version:'knowledge-v1-2026-10-21',text_en:noticeText,text_ar:'إذن تجريبي'}})})})}}}
  const notice=await handleKnowledge({supabase:noticeDb,env,body:{action:'notice',language:'en'}})
  assert.equal(notice.status,200);assert.equal(notice.body.text,noticeText)
  assert.equal(notice.body.hash,require('node:crypto').createHash('sha256').update(noticeText).digest('hex'))
  assert.deepEqual(noticeCalls,['knowledge_notices'])
  assert.equal((await handleKnowledge({supabase:noticeDb,env,body:{action:'notice',language:'en',granted:true}})).status,400)
  const {saveKnowledgeChoice}=require('../lib/submission/knowledgeChoice')
  let writes=0
  const fetchChoice=async(_,opts)=>{writes++;assert.equal(opts.referrerPolicy,'no-referrer');assert.equal(JSON.parse(opts.body).granted,true);return {ok:true,json:async()=>({granted:true})}}
  const choice={language:'en',hash:'b'.repeat(64)}
  assert.equal(await saveKnowledgeChoice({token:'a'.repeat(64),language:'en',choice:null,fetchImpl:fetchChoice}),'skipped')
  assert.equal(await saveKnowledgeChoice({token:'a'.repeat(64),language:'ar',choice,fetchImpl:fetchChoice}),'skipped')
  assert.equal(writes,0)
  assert.equal(await saveKnowledgeChoice({token:'a'.repeat(64),language:'en',choice,fetchImpl:fetchChoice}),'saved')
  assert.equal(writes,1)
  assert.equal(await saveKnowledgeChoice({token:'a'.repeat(64),language:'en',choice,fetchImpl:async()=>{throw Error('offline')}}),'unavailable')
  assert.equal(await saveKnowledgeChoice({token:'a'.repeat(64),language:'en',choice,fetchImpl:async()=>({ok:false,json:async()=>({reason:'conflict'})})}),'unavailable')
  assert.deepEqual(validateOutput(good,context).claims,[{text:'The study included 40 farms.',source:'abstract',quote:'The study surveyed 40 farms.'}])
  assert.deepEqual(validateOutput({insufficient:true,claims:[]},context),{insufficient:true,claims:[]})
  const cite=over=>({insufficient:false,claims:[{...good.claims[0],...over}]})
  for (const invalid of [
    cite({sentence:3}), cite({sentence:0}), cite({sentence:'1'}), cite({sentence:1.5}), cite({sentence:undefined}),
    cite({sentence:undefined,quote:'The study surveyed 40 farms.'}), cite({source:'private_file'}), cite({source:'abstract_ar'}), cite({text:' '}),
    {claims:good.claims}, {insufficient:'false',claims:good.claims},
    {insufficient:true,claims:good.claims}, {insufficient:false,claims:[]},
    {insufficient:false,claims:Array(5).fill(good.claims[0])},
  ]) assert.throws(()=>validateOutput(invalid,context))
  // The page shows the abstract's own sentence, with its mistakes, in both languages.
  const rough={source:{abstract:'Banks, e.g. Islamic banks, were compared. The study was conducted on number of (250) current and prospect investors.\n\nPlots covered 40 m².',abstract_ar:'شملت الدراسة 250 مستثمراً. استخدمت العينة الطبقية.'}}
  const shown=validateOutput({insufficient:false,claims:[{text:'Claim',source:'abstract',sentence:2},{text:'Claim',source:'abstract',sentence:3},{text:'Claim',source:'abstract_ar',sentence:2}]},rough).claims.map(c=>c.quote)
  assert.deepEqual(shown,['The study was conducted on number of (250) current and prospect investors.','Plots covered 40 m².','استخدمت العينة الطبقية.'])
  // Article drafts still quote: units and accents are kept, and a retyped
  // apostrophe, dash, first capital or closing stop gives the source's own characters.
  const draft=(claims,from)=>validateOutput({headline:'Study',headline_ar:'دراسة',en:claims,ar:claims},from,true)
  const units={source:{abstract:'The sampled area was 40 m². Café observations were recorded.'}}
  const unitClaim={text:'The area was 40 m².',source:'abstract',quote:'The sampled area was 40 m².'}
  assert.equal(draft([unitClaim],units).evidence.en.length,1)
  assert.throws(()=>draft([{...unitClaim,quote:'The sampled area was 40 m2.'}],units))
  assert.equal(draft([{...unitClaim,quote:'Cafe\u0301 observations were recorded.'}],units).evidence.en.length,1)
  const typed={source:{abstract:'Buyers who aren\u2019t affected were counted. the study ran 2021\u20132022, in one town.'}}
  for(const [quote,kept] of [
    ["Buyers who aren't affected were counted.",'Buyers who aren\u2019t affected were counted.'],
    ['The study ran 2021-2022','the study ran 2021\u20132022'],
    ['the study ran 2021\u20132022.','the study ran 2021\u20132022'],
  ])assert.equal(draft([{text:'Claim',source:'abstract',quote}],typed).evidence.en[0].quote,kept)
  for(const quote of ['Buyers who are affected were counted.','the study ran 2021-2023','in one city.'])
    assert.throws(()=>draft([{text:'Claim',source:'abstract',quote}],typed))
  const article={headline:'Farm study',headline_ar:'دراسة المزارع',en:quoted,ar:quoted}
  assert.equal(validateOutput(article,context,true).evidence.en.length,1)
  assert.throws(()=>validateOutput({...article,ar:[{...quoted[0],quote:'Invented evidence'}]},context,true))
  assert.throws(()=>validateOutput({...article,en:Array(5).fill(quoted[0])},context,true))
  let f=fixture()
  let r=await handleKnowledge({...f,env:{},body:{}})
  assert.equal(r.status,404);assert.equal(f.calls.length,0)
  f=fixture({knowledge_source:()=>({data:null})})
  r=await handleKnowledge({...f,env,body:{action:'ask',publicId,question:'What did it study?',language:'en'}})
  assert.equal(r.status,404);assert.equal(f.count(),0)
  f=fixture({consume_submission_rate_limit:()=>({data:false})})
  r=await handleKnowledge({...f,env,body:{action:'ask',publicId,question:'What did it study?',language:'en'}})
  assert.equal(r.status,429);assert.equal(f.count(),0)
  f=fixture()
  r=await handleKnowledge({...f,env,body:{action:'ask',publicId,question:'What did it study?',language:'ar'}})
  assert.equal(r.status,200);assert.equal(f.count(),1)
  assert.ok(!JSON.stringify(r.body).includes('paper_id'));assert.ok(!JSON.stringify(r.body).includes('permission_id'))
  let reads=0
  f=fixture({knowledge_source:()=>({data:++reads===1?context:null})})
  r=await handleKnowledge({...f,env,body:{action:'ask',publicId,question:'What did it study?',language:'en'}})
  assert.equal(r.status,409);assert.ok(!r.body.claims)
  f=fixture()
  r=await handleKnowledge({...f,env,body:{action:'permission',token:'a'.repeat(64),language:'en',granted:true,hash:'b'.repeat(64)}})
  assert.equal(r.status,200)
  assert.ok(!JSON.stringify(f.calls).includes('a'.repeat(64)),'raw credential never sent to DB')
  f=fixture({knowledge_admin:()=>({error:{message:'admin:forbidden'}})})
  r=await handleKnowledgeAdmin({...f,env,token:'valid-synthetic-token-long-enough',body:{action:'generate',paperId}})
  assert.equal(r.status,403);assert.equal(f.count(),0)
  f=fixture()
  r=await handleKnowledgeAdmin({...f,env,token:'valid-synthetic-token-long-enough',body:{action:'publish',paperId,versionId:'v1',reviewed:false}})
  assert.equal(r.status,400);assert.equal(f.calls.filter(c=>c.name==='knowledge_publish').length,0)
  f=fixture()
  r=await handleKnowledgeAdmin({...f,generate:async()=>({headline:'Bad'}),env,token:'valid-synthetic-token-long-enough',body:{action:'generate',paperId}})
  assert.equal(r.body.reason,'invalid_evidence')
  assert.equal(f.calls.some(c=>c.name==='knowledge_save_draft'),false)
  f=fixture({knowledge_save_draft:()=>({error:{message:'private database detail'}})})
  r=await handleKnowledgeAdmin({...f,generate:async()=>({headline:'Study',headline_ar:'دراسة',en:quoted,ar:quoted}),env,token:'valid-synthetic-token-long-enough',body:{action:'generate',paperId}})
  assert.equal(r.body.reason,'draft_save_failed')
  assert.ok(!JSON.stringify(r).includes('private database detail'))
  const gEnv={AI_PROVIDER:'gemini',GEMINI_DATA_TERMS:'unpaid',GEMINI_API_KEY:'synthetic-never-valid',GEMINI_MODEL:'gemini-3.5-flash-lite'}
  let requests=0
  const fetchImpl=async(url,opts)=>{requests++;assert.ok(!url.includes(gEnv.GEMINI_API_KEY));assert.equal(opts.headers['x-goog-api-key'],gEnv.GEMINI_API_KEY);return{ok:true,json:async()=>({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify(good)}]}}]})}}
  await assert.rejects(()=>generate({context,question:'test',language:'en',env:{...gEnv,VERCEL_ENV:'preview'},fetchImpl}))
  assert.equal(requests,0)
  assert.deepEqual(await generate({context,question:'test',language:'en',env:gEnv,fetchImpl}),good)
  assert.equal(requests,1)
  assert.equal(generationProfile(gEnv,false).model,'gemini-3.5-flash-lite')
  assert.equal(generationProfile(gEnv,true).thinkingLevel,'medium')
  assert.equal(generationProfile(gEnv,false).thinkingLevel,'low')
  const split={...gEnv,GEMINI_READER_MODEL:'gemini-3.8-flash',GEMINI_ARTICLE_MODEL:'gemini-3.6-flash'}
  assert.equal(generationProfile(split,false).model,'gemini-3.8-flash')
  assert.equal(generationProfile({...gEnv,GEMINI_READER_MODEL:'gemini-4-hydrogen'},false).model,'gemini-4-hydrogen')
  assert.throws(()=>generationProfile({...gEnv,GEMINI_READER_MODEL:'gemini-4-carbon'},false),'paid models stay excluded')
  assert.equal(generationProfile(split,true).model,'gemini-3.6-flash')
  assert.equal(gEnv.GEMINI_MODEL,'gemini-3.5-flash-lite','extraction setting is independent')
  const bodies=[]
  for(const article of [false,true]){
    await generate({context,question:'What is reported?',language:'ar',article,env:split,fetchImpl:async(url,opts)=>{
      const body=JSON.parse(opts.body);bodies.push(body)
      assert.ok(url.includes(article?'gemini-3.6-flash':'gemini-3.8-flash'))
      assert.equal(body.generationConfig.thinkingConfig.thinkingLevel,article?'medium':'low')
      assert.equal('temperature' in body.generationConfig,false)
      // A sectioned article is longer than the old four paragraphs.
      assert.equal(body.generationConfig.maxOutputTokens,article?16384:4096)
      assert.ok(!body.tools && !body.cachedContent,'no search, external storage or tools added')
      assert.ok(body.systemInstruction.parts[0].text.includes('proposed framework'))
      const sent=JSON.parse(body.contents[0].parts[0].text).source, shape=body.generationConfig.responseSchema.properties[article?'en':'claims'].items
      // An article paragraph also names its section (docs/article-identity.md).
      assert.deepEqual(shape.required,article?['section','text','source','quote']:['text','source','sentence'])
      if(article){assert.equal(sent.abstract,context.source.abstract);assert.ok(body.systemInstruction.parts[0].text.includes('exact supporting quotation'))}
      else{
        assert.deepEqual(sent.abstract,[{sentence:1,text:'The study surveyed 40 farms.'},{sentence:2,text:'Water use fell by 12 percent.'}]);assert.deepEqual(sent.abstract_ar,[])
        assert.equal(shape.properties.sentence.type,'INTEGER');assert.ok(body.systemInstruction.parts[0].text.includes('"sentence"'))
        assert.ok(!body.systemInstruction.parts[0].text.includes('quotation'))
      }
      return {ok:true,json:async()=>({candidates:[{finishReason:'STOP',content:{parts:[{thought:true,text:'not output'},{text:JSON.stringify(good)}]}}]})}
    }})
  }
  let rejectedCalls=0
  for(const override of [{GEMINI_READER_MODEL:'gemini-4-argon'},{GEMINI_READER_MODEL:'typo'},{GEMINI_READER_THINKING_LEVEL:'minimal'}]){
    await assert.rejects(()=>generate({context,question:'test',language:'en',env:{...gEnv,...override},fetchImpl:async()=>{rejectedCalls++}}))
  }
  assert.equal(rejectedCalls,0)
  await assert.rejects(()=>generate({context,question:'test',env:gEnv,fetchImpl:async()=>({ok:true,json:async()=>({candidates:[{finishReason:'MAX_TOKENS'}]})})}),/incomplete/)
  for (const [status,reason] of [[400,'provider_request_invalid'],[401,'provider_access_denied'],[403,'provider_access_denied'],[404,'provider_model_unavailable'],[429,'rate_limit'],[503,'provider_unavailable']]) {
    const fx=fixture()
    const result=await handleKnowledgeAdmin({...fx,env,token:'valid-synthetic-token-long-enough',body:{action:'generate',paperId},
      generate:args=>generate({...args,env:gEnv,fetchImpl:async()=>({ok:false,status,json:async()=>{throw Error('must not read provider details')}})})})
    assert.equal(result.body.reason,reason)
    assert.equal(fx.calls.some(c=>c.name==='knowledge_save_draft'),false)
  }
  await assert.rejects(()=>generate({context,article:true,env:gEnv,fetchImpl:async()=>({ok:true,json:async()=>({candidates:[{finishReason:'STOP',content:{parts:[{text:'not JSON'}]}}]})})}),/provider_invalid_json/)
  // A first model that never answers: one retry on the extraction model, inside the overall deadline.
  {
    const logged=[],orig=console.error;console.error=m=>logged.push(String(m))
    try{
      assert.equal(generationProfile({...gEnv,GEMINI_READER_MODEL:'gemini-4-hydrogen'},false).primaryTimeoutMs,10000)
      assert.ok(generationProfile(gEnv,false).timeoutMs>10000&&generationProfile(gEnv,false).timeoutMs<35000,'inside the browser and route limits')
      const urls=[]
      const hang=(url,{signal})=>new Promise((_,no)=>signal.addEventListener('abort',()=>no(Object.assign(new Error('aborted'),{name:'AbortError'}))))
      const ok={ok:true,status:200,json:async()=>({candidates:[{finishReason:'STOP',content:{parts:[{text:'{"a":1}'}]}}]})}
      const run=(behaviour,over={})=>{urls.length=0;return requestJson({profile:{model:'first',fallback:'second',thinkingLevel:'low',timeoutMs:400,primaryTimeoutMs:30,...over},env:gEnv,system:'',payload:{},schema:{},stage:'knowledge_reader',fetchImpl:(url,opts)=>{urls.push(url);return behaviour[urls.length-1](url,opts)}})}
      assert.deepEqual(await run([hang,async()=>ok]),{a:1})
      assert.equal(urls.length,2);assert.ok(urls[1].includes('second'))
      assert.deepEqual(JSON.parse(logged.pop()),{stage:'knowledge_reader',outcome:'provider_slow_fallback',httpStatus:null,finishReason:null,model:'first'})
      // Headers can arrive while the body hangs: the same limit covers both.
      assert.deepEqual(await run([async(url,opts)=>({ok:true,status:200,json:()=>hang(url,opts)}),async()=>ok]),{a:1})
      await assert.rejects(()=>run([hang,hang]),{name:'AbortError'});assert.equal(urls.length,2,'at most two requests')
      await assert.rejects(()=>run([hang,async()=>ok],{fallback:null}),{name:'AbortError'});assert.equal(urls.length,1,'no fallback without a distinct model')
      await assert.rejects(()=>run([async()=>{throw new Error('network')},async()=>ok]),/network/);assert.equal(urls.length,1,'a quick failure that is not overload is not retried')
    }finally{console.error=orig}
  }
  // Overload fallback: only HTTP 500/503 from the chosen model gets one retry on the extraction model.
  {
    const logged=[],orig=console.error;console.error=m=>logged.push(String(m))
    try{
      const hEnv={...gEnv,GEMINI_READER_MODEL:'gemini-4-hydrogen'}
      assert.equal(generationProfile(hEnv,false).fallback,'gemini-3.5-flash-lite')
      assert.equal(generationProfile(gEnv,false).fallback,null,'no fallback to the same model')
      assert.equal(generationProfile({...hEnv,GEMINI_MODEL:'gemini-4-carbon'},false).fallback,null,'never a paid fallback')
      const seq=(statuses)=>{const urls=[];return{urls,fetchImpl:async url=>{urls.push(url);const st=statuses[urls.length-1];return st===200?{ok:true,status:200,json:async()=>({candidates:[{finishReason:'STOP',content:{parts:[{text:JSON.stringify(good)}]}}]})}:{ok:false,status:st,json:async()=>{throw Error('must not read provider details')}}}}}
      let f=seq([503,200])
      assert.deepEqual(await generate({context,question:'test',language:'en',env:hEnv,fetchImpl:f.fetchImpl}),good)
      assert.equal(f.urls.length,2);assert.ok(f.urls[0].includes('gemini-4-hydrogen'));assert.ok(f.urls[1].includes('gemini-3.5-flash-lite'))
      assert.deepEqual(JSON.parse(logged.pop()),{stage:'knowledge_reader',outcome:'provider_overloaded_fallback',httpStatus:503,finishReason:null,model:'gemini-4-hydrogen'})
      f=seq([500,200]);await generate({context,question:'test',language:'en',env:hEnv,fetchImpl:f.fetchImpl});assert.equal(f.urls.length,2)
      for(const st of [400,404,429]){f=seq([st,200]);await assert.rejects(()=>generate({context,question:'test',language:'en',env:hEnv,fetchImpl:f.fetchImpl}));assert.equal(f.urls.length,1,'no fallback on '+st)}
      f=seq([503,503]);await assert.rejects(()=>generate({context,question:'test',language:'en',env:hEnv,fetchImpl:f.fetchImpl}),err=>err.model==='gemini-3.5-flash-lite'&&err.message==='provider_unavailable');assert.equal(f.urls.length,2,'at most two requests')
      // With no distinct model, an overload gets the same model once more.
      f=seq([503,200]);assert.deepEqual(await generate({context,question:'test',language:'en',env:gEnv,fetchImpl:f.fetchImpl}),good)
      assert.equal(f.urls.length,2);assert.equal(f.urls[0],f.urls[1])
      assert.equal(JSON.parse(logged.pop()).outcome,'provider_overloaded_retry')
      f=seq([503,503,200]);await assert.rejects(()=>generate({context,question:'test',language:'en',env:gEnv,fetchImpl:f.fetchImpl}));assert.equal(f.urls.length,2,'at most two requests')
      f=seq([429,200]);await assert.rejects(()=>generate({context,question:'test',language:'en',env:gEnv,fetchImpl:f.fetchImpl}));assert.equal(f.urls.length,1,'no retry on a used-up quota')
    }finally{console.error=orig}
  }
  // Suggested questions: a repeat costs nothing; typed questions are never kept.
  {
    const { KNOWLEDGE_MESSAGES } = require('../lib/i18nKnowledge')
    assert.equal(KNOWLEDGE_MESSAGES.en.presets.length, KNOWLEDGE_MESSAGES.ar.presets.length)
    const answer = { insufficient: true, claims: [] }
    let runs = 0
    const ask = (question, over = {}) => { const fx = fixture(over); return handleKnowledge({ ...fx, env, body: { action: 'ask', publicId, question, language: 'en' }, generate: async () => { runs++; return answer } }).then(r => ({ r, fx })) }
    const preset = KNOWLEDGE_MESSAGES.en.presets[0]
    assert.equal((await ask(preset)).r.status, 200)
    const again = await ask(preset)
    assert.equal(again.r.status, 200); assert.equal(runs, 1)
    assert.ok(!again.fx.calls.some(c => c.args?.p_key?.startsWith('knowledge-ai')), 'a kept answer spends no allowance')
    await ask('A typed question'); await ask('A typed question'); assert.equal(runs, 3)
    const withdrawn = await ask(preset, { knowledge_source: () => ({ data: null }) })
    assert.equal(withdrawn.r.status, 404, 'a kept answer never outlives the permission')
    // Each used-up allowance says which one it is.
    for (const [full, reason] of [['knowledge-ai-client', 'daily_limit'], ['knowledge-ai-global', 'site_limit'], ['knowledge-request', 'rate_limit']]) {
      const out = await ask('Another typed question', { consume_submission_rate_limit: (args) => ({ data: !args.p_key.startsWith(full) }) })
      assert.equal(out.r.status, 429); assert.equal(out.r.body.reason, reason)
    }
    const fx = fixture()
    const bad = await handleKnowledge({ ...fx, env, body: { action: 'ask', publicId, question: 'Unsupported question', language: 'en' }, generate: async () => ({ insufficient: false, claims: [{ text: 'x', source: 'abstract', sentence: 9 }] }) })
    assert.equal(bad.status, 503); assert.equal(bad.body.reason, 'no_support')
    // A failed attempt keeps nothing, and the route's shared cache is asked by study, abstract and language.
    const seen = [], kept = new Map()
    const keep = async (k, produce) => { seen.push(k); if (!kept.has(k)) kept.set(k, await produce()); return kept.get(k) }
    const shared = (generate) => handleKnowledge({ ...fixture(), env, keep, body: { action: 'ask', publicId, question: KNOWLEDGE_MESSAGES.en.presets[1], language: 'en' }, generate })
    assert.equal((await shared(async () => { throw new Error('provider_unavailable') })).status, 503)
    assert.equal(kept.size, 0)
    assert.equal((await shared(async () => answer)).status, 200)
    assert.equal((await shared(async () => { throw new Error('must not be called') })).status, 200)
    for (const part of [publicId, context.hash, 'en']) assert.ok(seen[0].split('|').includes(part))
  }
  // A reader provider failure logs fixed diagnostic fields only, never the question or source.
  {
    const logged=[],orig=console.error;console.error=m=>logged.push(String(m))
    try{
      const fx=fixture(),secretQuestion='Unique private reader question text'
      const r=await handleKnowledge({...fx,env,clientKey:'198.51.100.7',body:{action:'ask',language:'en',publicId,question:secretQuestion},
        generate:args=>generate({...args,env:gEnv,fetchImpl:async()=>({ok:false,status:503,json:async()=>{throw Error('must not read provider details')}})})})
      assert.equal(r.status,503);assert.equal(r.body.reason,'unavailable')
      assert.deepEqual(logged.map(JSON.parse),['provider_overloaded_retry','provider_unavailable'].map(outcome=>({stage:'knowledge_reader',outcome,httpStatus:503,finishReason:null,model:generationProfile(gEnv).model})))
      for(const text of [secretQuestion,context.source.abstract,gEnv.GEMINI_API_KEY])for(const line of logged)assert.ok(!line.includes(text))
    }finally{console.error=orig}
  }

  // Readiness diagnostics are administrator-only, fail closed, and do not write or generate.
  for(const [record,permission,expected] of [
    [context.source,{granted:true},['unavailable']],
    [context.source,null,['permission_missing']],
    [context.source,{granted:false},['permission_withdrawn']],
    [null,null,['not_public','permission_missing']],
    [{title:'Synthetic'}, {granted:true},['abstract_missing']],
  ]){
    const fx=fixture({knowledge_admin:()=>({data:{source:null,draft:null}}),public_record:()=>({data:record})})
    let reads=0
    fx.supabase.from=name=>{
      reads++;assert.ok(['public_records','knowledge_permissions'].includes(name))
      const q={select:()=>q,eq:()=>q,order:()=>q,limit:()=>q,maybeSingle:async()=>({data:name==='public_records'?{public_id:publicId}:permission})}
      return q
    }
    const result=await handleKnowledgeAdmin({...fx,env,token:'valid-synthetic-token-long-enough',body:{action:'load',paperId}})
    assert.deepEqual(result.body.readiness.reasons,expected)
    assert.equal(reads,2);assert.equal(fx.count(),0)
    assert.ok(!fx.calls.some(c=>/save|publish|rate_limit/.test(c.name)))
    assert.ok(!JSON.stringify(result.body.readiness).includes(publicId))
  }
  {
    const fx=fixture({knowledge_admin:()=>({data:{source:null,draft:null}})})
    fx.supabase.from=()=>{throw Error('private diagnostic detail')}
    const result=await handleKnowledgeAdmin({...fx,env,token:'valid-synthetic-token-long-enough',body:{action:'load',paperId}})
    assert.deepEqual(result.body.readiness,{reasons:['unavailable']})
    assert.ok(!JSON.stringify(result).includes('private diagnostic'))
  }
  {
    const fx=fixture({knowledge_admin:()=>({error:{message:'admin:forbidden'}})})
    fx.supabase.from=()=>{throw Error('must not query before authorization')}
    const result=await handleKnowledgeAdmin({...fx,env,token:'valid-synthetic-token-long-enough',body:{action:'load',paperId}})
    assert.equal(result.status,403);assert.equal(result.body.readiness,undefined)
  }

  console.log('PASS knowledge: permissions, quotation checks, withdrawal during generation, quotas, auth, explicit review and provider isolation')
}
run().catch(e=>{console.error(e);process.exitCode=1})
