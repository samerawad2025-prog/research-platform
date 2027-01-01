// Hosted runner only. HTTP stub is loopback, contains invented records.
const assert=require('node:assert/strict')
const {createServer}=require('node:http')
const {spawn}=require('node:child_process')
const {mkdirSync}=require('node:fs')
const {chromium}=require('playwright')
const {DISCOVERY_MESSAGES}=require('../lib/i18nDiscovery')
const {DIRECTIONS_MESSAGES}=require('../lib/i18nDirections')
const {COMPARISON_MESSAGES}=require('../lib/i18nComparison')
const {SUBMISSION_UX}=require('../lib/i18nSubmissionUX')
const {KNOWLEDGE_MESSAGES}=require('../lib/i18nKnowledge')
const {SYNTHESIS_MESSAGES}=require('../lib/i18nSynthesis')
const {RELATED_MESSAGES}=require('../lib/i18nRelated')
const {LANDING_MESSAGES}=require('../lib/i18nLanding')
const {DATA_MESSAGES}=require('../lib/i18nData')
const {ABOUT_MESSAGES}=require('../lib/i18nAbout')
const {DEPARTMENTS_MESSAGES}=require('../lib/i18nDepartments')
const {FLYER,INVITE_MESSAGES,SHARE_META}=require('../lib/i18nInvite')
const {PUBLIC_MESSAGES}=require('../lib/i18nPublic')
const APP='http://127.0.0.1:3101',PID='abcdefghjkmn',PAPER='22222222-2222-4222-8222-222222222222'
const rec={public_id:PID,title:'Synthetic water study',title_ar:'دراسة تجريبية للمياه',abstract:'The study surveyed 40 farms.',abstract_ar:'شملت الدراسة 40 مزرعة.',authors:[{name:'Synthetic Author'}],year:2026,setting:'record_abstract',fulltext:null,institution:{name_en:'University of Khartoum'},document_type:'article'}
const json=(route,data,status=200)=>route.fulfill({status,contentType:'application/json',body:JSON.stringify(data)})
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
async function main(){
  mkdirSync('artifacts/ui',{recursive:true})
  const db=createServer(async(req,res)=>{
    let raw='';for await(const chunk of req)raw+=chunk
    const requested=raw?JSON.parse(raw):{}
    const other={...rec,public_id:'abcdefghjkmp',title:'Synthetic follow-up study',title_ar:'دراسة متابعة تجريبية',unit:{text:'Synthetic Department of Hydrology'}}
    let data=null,status=200
    if(req.url.endsWith('/public_record'))data=requested.p_public_id===PID?rec:requested.p_public_id==='abcdefghjkmp'?other:null
    else if(req.url.endsWith('/public_catalogue'))data={ok:true,total:2,page:1,limit:20,items:[{...rec,snippet:rec.abstract},{...other,snippet:other.abstract}],facets:{unit:[],year:[],degree:[],type:[]}}
    else if(req.url.endsWith('/consume_submission_rate_limit'))data=true
    else if(req.url.endsWith('/knowledge_source'))data={public_id:PID,hash:'s1',source:rec}
    else status=503
    res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(data))
  })
  await new Promise(r=>db.listen(3199,'127.0.0.1',r))
  const server=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p','3101'],{stdio:'ignore',env:{...process.env,PUBLIC_SITE_ORIGIN:APP}})
  let browser
  try{
    let ready=false;for(let i=0;i<60;i++){try{if((await fetch(APP)).ok){ready=true;break}}catch{}await sleep(500)}
    assert.ok(ready);browser=await chromium.launch()
    for(const [locale,width]of[['en',1280],['ar',390]]){
      const t=KNOWLEDGE_MESSAGES[locale],ctx=await browser.newContext({viewport:{width,height:900}})
      await ctx.addCookies([{name:'sarp_lang',value:locale,url:APP}])
      await ctx.addInitScript(()=>localStorage.setItem('sarp-admin-auth',JSON.stringify({access_token:'synthetic-access-token-for-ui-only',refresh_token:'synthetic',expires_at:Math.floor(Date.now()/1000)+3600,expires_in:3600,token_type:'bearer',user:{id:'11111111-1111-4111-8111-111111111111'}})))
      let submissionDecision='automatic',noticeFails=false,bundled=false
      let metadataConfirmed=true,confirmationFails=false,permissionFails=false,permissionWrites=0
      let comparisonMode='normal',comparisonCalls=[]
      let holdAnswers=false,pendingAnswers=[]
      let granted=false,actions=[],state={source:{public_id:PID,hash:'s1',source:rec},draft:null,published_version_id:null}
      const page=await ctx.newPage(),errors=[]
      page.on('pageerror',e=>errors.push(e.message))
      await page.route('**/*',async route=>{
        const req=route.request(),u=new URL(req.url())
        if(u.origin==='http://127.0.0.1:3199' && u.pathname.endsWith('/get_paper_for_confirmation')){
          assert.ok(!req.headers().referer,'private URL never sent to database')
          return json(route, req.postDataJSON().p_token==='a'.repeat(64)?{title:'Private synthetic submission',metadata_confirmed_at:metadataConfirmed?'2026-01-01':null,extraction_status:'completed',automatic_processing:false,bundled_knowledge:bundled,manual_entry_at:'2026-01-01',researchers:[{full_name:'Synthetic Submitter'}],abstract:'Private synthetic abstract.'}:null)
        }
        if(u.origin==='http://127.0.0.1:3199' && u.pathname.endsWith('/confirm_researcher_metadata')){
          if(confirmationFails)return json(route,{message:'synthetic failure',code:'TEST'},500)
          metadataConfirmed=true;return json(route,{ok:true})
        }
        if(u.origin!==APP){errors.push('Unexpected browser network '+u.origin);return route.abort()}
        if(u.pathname==='/api/submissions/terms')return json(route,{available:true,agreements:[{id:'synthetic-'+locale,bundledKnowledge:bundled,language:locale,versionLabel:'Synthetic',versionDate:'2026-11-09',text:'# Synthetic agreement',acceptanceSentence:'Accept synthetic terms'}],offer:{token:'synthetic',decision:submissionDecision,expiresAt:new Date(Date.now()+1800000).toISOString()},processing:{terms:'gemini_api_unpaid'}})
        if(u.pathname==='/api/submissions/publication-status')return json(route,{state:'not_public',publicUrl:null})
        if(u.pathname==='/api/admin/me')return json(route,{role:'administrator',confidentiality_required:false})
        if(u.pathname==='/api/admin/metrics-exclusion')return json(route,{ok:true})
        if(u.pathname==='/api/knowledge/compare'){
          const b=req.postDataJSON()
          const other='abcdefghjkmp',partial=comparisonMode==='partial'
          if(b.action==='source')return comparisonMode==='unavailable'?json(route,{reason:'unavailable'},503):json(route,{available:true,count:partial?1:2,blocked:partial?[other]:[]})
          comparisonCalls.push(b)
          if(comparisonMode==='changed')return json(route,{reason:'source_changed'},409)
          if(comparisonMode==='unverified')return json(route,{reason:'no_support'},503)
          const quote={source:locale==='ar'?'abstract_ar':'abstract',quote:locale==='ar'?rec.abstract_ar:rec.abstract}
          const first={publicId:PID,addresses:'yes',text:'Synthetic answer for the first study.',evidence:[{publicId:PID,...quote}]}
          if(comparisonMode==='insufficient')return json(route,{answers:[{...first,addresses:'no',text:'',evidence:[]},{publicId:other,addresses:'no',text:'',evidence:[]}],relations:[],addressed:0,count:2,blocked:[]})
          if(partial)return json(route,{answers:[first],relations:[],addressed:1,count:1,blocked:[other]})
          return json(route,{answers:[first,{publicId:other,addresses:'partly',text:'Synthetic partial answer for the second study.',evidence:[{publicId:other,source:'abstract',quote:rec.abstract}]}],
            relations:[{text:'Synthetic comparison of the selected studies.',evidence:[{publicId:PID,...quote},{publicId:other,source:'abstract',quote:rec.abstract}]}],addressed:2,count:2,blocked:[]})
        }
        if(u.pathname==='/api/knowledge'){
          const b=req.postDataJSON()
          if(b.action==='notice' && noticeFails)return json(route,{reason:'unavailable'},503)
          if(b.action==='notice')return json(route,{text:'Synthetic optional notice',hash:'b'.repeat(64),version:'synthetic'})
          if(b.action==='source')return json(route,{available:true,scope:'abstract',article:state.published_version_id?state.draft:null})
          if(b.action==='ask'&&holdAnswers){
            let release,finish
            const gate=new Promise(resolve=>{release=resolve}),done=new Promise(resolve=>{finish=resolve})
            pendingAnswers.push({release,done})
            await gate
            try{await json(route,{insufficient:false,claims:[{text:'STALE synthetic answer',source:'abstract',quote:rec.abstract}]}).catch(()=>{})}finally{finish()}
            return
          }
          if(b.action==='ask')return json(route,{insufficient:false,claims:[{text:locale==='ar'?'شملت الدراسة 40 مزرعة.':'The study included 40 farms.',source:locale==='ar'?'abstract_ar':'abstract',quote:locale==='ar'?rec.abstract_ar:rec.abstract}]})
          if(b.action==='permission'){
            if(b.granted!==undefined){permissionWrites++;if(permissionFails)return json(route,{reason:'unavailable'},503);granted=b.granted;actions.push(b)}
            return json(route,{granted,text:'Synthetic optional notice',hash:'b'.repeat(64),version:'synthetic'})
          }
        }
        if(u.pathname==='/api/knowledge/admin'){
          const b=req.postDataJSON();actions.push(b.action)
          if(b.action==='load')return json(route,state)
          if(b.action==='generate')state={...state,draft:{id:'v1',version_number:1,source_hash:'s1',headline:'Synthetic article',headline_ar:'مقال تجريبي',body_en:rec.abstract,body_ar:rec.abstract_ar}}
          if(b.action==='save')state={...state,draft:{...state.draft,...b.content,id:'v2',version_number:2}}
          if(b.action==='publish')state={...state,published_version_id:b.versionId}
          if(b.action==='unpublish')state={...state,published_version_id:null}
          return json(route,{ok:true})
        }
        return route.continue()
      })
      await page.goto(APP+'/research')
      await page.getByRole('heading',{name:locale==='ar'?rec.title_ar:rec.title}).waitFor()
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      assert.ok(await page.locator('form[role="search"] section').evaluate(el=>el.getBoundingClientRect().width)>Math.min(width-65,650),'no empty filter column')
      await page.screenshot({path:'artifacts/ui/catalogue-'+locale+'.png',fullPage:true})
      const dt=DISCOVERY_MESSAGES[locale]
      await page.getByRole('link',{name:dt.title,exact:true}).click()
      await page.getByLabel(dt.label,{exact:true}).fill(locale==='ar'?'كيف شملت الدراسة مزرعة؟':'How did the study survey farms?')
      await page.getByRole('button',{name:dt.search,exact:true}).click()
      await page.getByText(dt.matched+':',{exact:false}).first().waitFor()
      assert.ok(await page.locator('blockquote').count()>0)
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      await page.screenshot({path:'artifacts/ui/discovery-'+locale+'.png',fullPage:true})
      const focused=COMPARISON_MESSAGES[locale],st=SYNTHESIS_MESSAGES[locale]
      const searched=locale==='ar'?'كيف شملت الدراسة مزرعة؟':'How did the study survey farms?'
      const checkboxes=page.getByRole('checkbox')
      await checkboxes.nth(0).check();await checkboxes.nth(1).check()
      await page.getByRole('button',{name:focused.clear,exact:true}).click()
      assert.equal(await page.getByRole('checkbox',{checked:true}).count(),0)
      await checkboxes.nth(0).check()
      await page.getByText(focused.count(1),{exact:true}).waitFor()
      assert.ok(await page.getByRole('button',{name:focused.compareNow,exact:true}).isDisabled(),'one study cannot be compared')
      await checkboxes.nth(1).check()
      await page.getByText(focused.count(2),{exact:true}).waitFor()
      await page.getByRole('link',{name:focused.compareNow,exact:true}).click()
      await page.getByRole('table',{name:focused.title,exact:true}).waitFor()
      assert.equal(new URL(page.url()).searchParams.get('q'),searched)
      // Prepared questions only: no free-text box, and only the questions both
      // abstracts address. Quotes answer them at once, without any AI request.
      assert.equal(await page.locator('main input[type="text"], main input[type="search"]').count(),0)
      // The synthetic English abstract names a method ("surveyed"); the Arabic one does not.
      const offered=locale==='ar'?['search','sample']:['search','method','sample']
      const notOffered=['aim','method','findings','limits'].filter(k=>!offered.includes(k))
      const listOf=keys=>keys.join(locale==='ar'?'، ':', ')
      assert.deepEqual(await page.locator('main li[id^="q-"]').evaluateAll(els=>els.map(e=>e.id)),offered.map(k=>'q-'+k))
      await page.getByRole('heading',{name:st.search(searched),exact:true}).waitFor()
      for(const key of offered.slice(1))await page.getByRole('heading',{name:st.questions[key],exact:true}).waitFor()
      assert.equal(await page.getByRole('heading',{name:st.questions.findings,exact:true}).count(),0)
      await page.getByText(st.skipped(listOf(notOffered.map(k=>focused[k]))),{exact:true}).waitFor()
      assert.equal(await page.locator('#q-sample blockquote').count(),2)
      assert.ok(await page.locator('#q-sample').getByText(locale==='ar'?rec.abstract_ar:rec.abstract,{exact:true}).count()>=1)
      assert.equal(comparisonCalls.length,0,'reading the quotes spends no AI request')
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      await page.screenshot({path:'artifacts/ui/focused-comparison-'+locale+'.png',fullPage:true})
      const briefLink=page.getByRole('link',{name:focused.downloadBrief,exact:true})
      const exportUrl=await briefLink.getAttribute('href')
      const downloadResponse=await ctx.request.get(APP+exportUrl)
      assert.equal(downloadResponse.status(),200)
      assert.equal(downloadResponse.headers()['cache-control'],'no-store')
      assert.ok(downloadResponse.headers()['content-disposition'].includes(locale+'.txt'))
      const briefText=await downloadResponse.text()
      assert.ok(briefText.includes(focused.briefTitle))
      assert.ok(briefText.includes(APP+'/research/'+PID))
      assert.ok(!briefText.includes('Private synthetic'))
      const invalidBrief=await ctx.request.get(APP+'/api/public/reading-brief?ids='+PID+',abcdefghjkmq&lang='+locale)
      assert.equal(invalidBrief.status(),404)
      assert.ok(!(await invalidBrief.text()).includes(rec.abstract))
      const downloadEvent=page.waitForEvent('download')
      await briefLink.click()
      assert.equal((await downloadEvent).suggestedFilename(),'sarp-reading-brief-'+locale+'.txt')
      const sample=page.locator('#q-sample')
      await sample.getByRole('button',{name:st.explain,exact:true}).click()
      await sample.getByText(st.coverage(2,2),{exact:true}).waitFor()
      assert.deepEqual(comparisonCalls[0].ids,[PID,'abcdefghjkmp'])
      assert.equal(comparisonCalls[0].question,st.questions.sample)
      assert.equal(comparisonCalls[0].language,locale)
      await sample.getByText(st.yes,{exact:true}).waitFor()
      await sample.getByText(st.partly,{exact:true}).waitFor()
      await sample.getByRole('heading',{name:st.relations,exact:true}).waitFor()
      // The answer stays on the page; asking again would only spend quota.
      assert.equal(await sample.getByRole('button',{name:st.explain,exact:true}).count(),0)
      await sample.getByText(st.evidence,{exact:true}).first().click()
      assert.ok((await sample.locator('figure a[href^="/research/"]').first().getAttribute('href')).includes(PID+'#abstract-'))
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      await page.screenshot({path:'artifacts/ui/multi-study-reader-'+locale+'.png',fullPage:true})
      comparisonMode='insufficient'
      const search=page.locator('#q-search')
      await search.getByRole('button',{name:st.explain,exact:true}).click()
      await search.getByText(st.none,{exact:true}).waitFor()
      assert.equal(await search.getByText('Synthetic comparison of the selected studies.',{exact:true}).count(),0)
      assert.equal(await search.getByText(st.noAnswer,{exact:true}).count(),2)
      assert.equal(await search.getByText(st.caution,{exact:true}).count(),0)
      // A reply that no quotation backs says so, and the question can be asked again.
      comparisonMode='unverified'
      await page.reload()
      await search.getByRole('button',{name:st.explain,exact:true}).click()
      await search.getByRole('alert').getByText(st.unverified,{exact:true}).waitFor()
      assert.equal(await search.getByRole('button',{name:st.explain,exact:true}).count(),1)
      // Each prepared question is answered on its own; another one can fail independently.
      comparisonMode='changed'
      await page.reload()
      await search.getByRole('button',{name:st.explain,exact:true}).click()
      await search.getByText(st.changed,{exact:true}).waitFor()
      assert.equal(await page.getByRole('button',{name:st.explain,exact:true}).count(),0)
      const asksBeforeRetry=comparisonCalls.length
      comparisonMode='unavailable'
      await page.getByRole('button',{name:st.retry,exact:true}).click()
      await page.getByText(st.unavailable,{exact:true}).waitFor()
      assert.equal(await page.getByRole('button',{name:st.explain,exact:true}).count(),0)
      comparisonMode='normal'
      await page.getByRole('button',{name:st.retry,exact:true}).click()
      await search.getByRole('button',{name:st.explain,exact:true}).waitFor()
      assert.equal(comparisonCalls.length,asksBeforeRetry,'availability retry never generates an answer')
      await search.getByRole('button',{name:st.explain,exact:true}).click()
      await search.getByText(st.coverage(2,2),{exact:true}).waitFor()
      assert.equal(comparisonCalls.length,asksBeforeRetry+1)
      assert.equal(comparisonCalls.at(-1).question,searched)
      comparisonMode='partial'
      await page.reload()
      await page.getByText(st.partial(focused.studyLabels[1],focused.studyLabels[0]),{exact:true}).waitFor()
      await page.locator('#q-sample').getByRole('button',{name:st.explain,exact:true}).click()
      await page.getByText(st.coverage(1,1),{exact:true}).waitFor()
      await page.getByText(st.blockedStudy,{exact:true}).waitFor()
      assert.equal(await page.getByText('Synthetic partial answer for the second study.',{exact:true}).count(),0)
      comparisonMode='normal'
      // A search that does not match both abstracts is not offered as a question.
      await page.goto(APP+'/research/compare?ids='+PID+',abcdefghjkmp&q=zzzznomatch')
      await page.getByRole('table',{name:focused.title,exact:true}).waitFor()
      assert.equal(await page.locator('#q-search').count(),0)
      await page.getByText(st.skipped(listOf([st.searchShort,...notOffered.map(k=>focused[k])])),{exact:true}).waitFor()
      await page.getByRole('link',{name:focused.backToQuestion,exact:true}).click()
      await page.getByRole('heading',{name:dt.empty,exact:true}).waitFor()
      await page.goto(APP+'/research/discover?q=zzzznomatch')
      await page.getByRole('heading',{name:dt.empty,exact:true}).waitFor()
      await page.goto(APP+'/research')
      // Launch day 7 audit: the language button's accessible name contains its
      // visible word (WCAG 2.5.3), and standalone links meet the 24px target (2.5.8).
      const toggle=page.locator('header button[lang]')
      assert.ok((await toggle.getAttribute('aria-label')).split(/\s+/).includes((await toggle.innerText()).trim()),'language button name contains its visible word')
      for(const link of await page.locator('a[href="/research/discover"],a[href="/research/directions"]').all())assert.ok((await link.boundingBox()).height>=24,'catalogue shortcut target size')
      await page.getByRole('link',{name:DIRECTIONS_MESSAGES[locale].title,exact:true}).click()
      await page.getByRole('heading',{name:DIRECTIONS_MESSAGES[locale].empty,exact:true}).waitFor()
      assert.equal(await page.locator('main article').count(),0)
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      await page.screenshot({path:'artifacts/ui/directions-'+locale+'.png',fullPage:true})
      // Launch plan day 5: reasons to submit and live counts of public records
      // on the home page (2 synthetic studies, 1 named researcher, no full text).
      const lm=LANDING_MESSAGES[locale]
      await page.goto(APP)
      await page.getByRole('heading',{name:lm.whyHeading,exact:true}).waitFor()
      const statsBand=page.locator('section[aria-labelledby="home-stats"]')
      await statsBand.getByRole('heading',{name:lm.statsHeading,exact:true}).waitFor()
      assert.deepEqual(await statsBand.locator('dd').allInnerTexts(),['2','1','2026'])
      assert.deepEqual(await statsBand.locator('dt').allInnerTexts(),[lm.stats.studies(2),lm.stats.researchers(1),lm.stats.years(true)])
      // One tab per reason; choosing one shows its picture. It may also scroll
      // the page there, so wait for that and the picture before using it: a
      // forced re-scroll by a retried click would move to another reason.
      const why=page.locator('section[aria-labelledby="home-why"]')
      assert.equal(await why.getByRole('tab').count(),lm.reasons.length)
      await why.getByRole('tab',{name:lm.reasons[1].heading}).click()
      await sleep(1500)
      assert.equal(await why.getByRole('tab',{name:lm.reasons[1].heading}).getAttribute('aria-selected'),'true')
      await why.getByRole('button',{name:'BibTeX',exact:true}).click()
      await why.getByText('@mastersthesis').waitFor()
      await why.getByRole('tab',{name:lm.reasons[2].heading}).click()
      await sleep(1500)
      await why.getByRole('radio',{name:lm.demo.fullText,exact:true}).check()
      // The hero describes the public library, the newest public studies are
      // listed, and "How it works" goes on to the team check and the public page.
      await page.getByText(lm.leadPublic,{exact:true}).waitFor()
      const latest=page.locator('section[aria-labelledby="home-latest"]')
      await latest.getByRole('heading',{name:lm.latestHeading,exact:true}).waitFor()
      assert.deepEqual(await latest.locator('h3').allInnerTexts(),locale==='ar'?['دراسة تجريبية للمياه','دراسة متابعة تجريبية']:['Synthetic water study','Synthetic follow-up study'])
      assert.equal(await latest.getByRole('link',{name:locale==='ar'?'دراسة تجريبية للمياه':'Synthetic water study',exact:true}).getAttribute('href'),'/research/'+PID)
      assert.equal(await latest.getByRole('link',{name:lm.latestAll(2),exact:true}).getAttribute('href'),'/research')
      assert.equal(await page.getByText(lm.afterConfirm[0].text,{exact:true}).count(),1)
      assert.equal(await page.locator('ol li h3').count(),5)
      assert.equal(await page.locator('section[aria-labelledby="home-why"]').getByRole('link',{name:lm.submit,exact:true}).getAttribute('href'),'/submit')
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'home fits viewport')
      await page.screenshot({path:'artifacts/ui/home-why-'+locale+'.png',fullPage:true})
      // The scroll-through plays once a visit: once passed, the section takes
      // only its own height and opens on the first reason, also after a reload.
      await page.evaluate(()=>scrollTo({top:document.documentElement.scrollHeight,behavior:'instant'}))
      await why.locator('[data-hold="no"]').waitFor()
      await why.locator('[role="tab"][aria-selected="true"]:first-child').waitFor()
      assert.equal(await why.locator('[data-hold]').evaluate(b=>b.offsetHeight-b.firstElementChild.offsetHeight),0,'no held stretch left')
      await page.reload()
      await why.locator('[data-hold="no"]').waitFor()
      // Launch plan day 4: catalogue downloads with the current filters, and
      // "Use this data". Files come from the public catalogue function only.
      const dm=DATA_MESSAGES[locale]
      await page.goto(APP+'/research?q=water&page=2')
      const csvLink=page.getByRole('link',{name:dm.resultsDownloadAs('CSV'),exact:true})
      assert.equal(await csvLink.getAttribute('href'),'/research/export?format=csv&q=water')
      await page.goto(APP+'/research')
      await page.getByRole('link',{name:dm.nav,exact:true}).click()
      await page.getByRole('heading',{name:dm.title,exact:true,level:1}).waitFor()
      await page.getByText(dm.count(2),{exact:true}).waitFor()
      assert.equal(await page.getByRole('link',{name:dm.downloadAs('BibTeX'),exact:true}).getAttribute('href'),'/research/export?format=bibtex')
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'data page fits viewport')
      await page.screenshot({path:'artifacts/ui/use-data-'+locale+'.png',fullPage:true})
      // "About the platform": reached from the footer on every page, static
      // text in the reader's language, with the public links while enabled.
      const ab=ABOUT_MESSAGES[locale]
      await page.getByRole('contentinfo').getByRole('link',{name:ab.footerLink,exact:true}).click()
      await page.getByRole('heading',{name:ab.title,exact:true,level:1}).waitFor()
      assert.deepEqual(await page.locator('h2').allTextContents(),[ab.whyTitle,ab.coversTitle,ab.howTitle,ab.whoTitle,ab.aiTitle,ab.meansTitle,ab.costTitle,INVITE_MESSAGES[locale].aboutTitle,ab.visitsTitle,ab.contactTitle])
      assert.deepEqual(await page.locator('section[aria-labelledby="about-how"] li').allTextContents(),ab.how)
      const aboutMain=page.getByRole('main')
      assert.equal(await aboutMain.getByRole('link',{name:ab.submit,exact:true}).getAttribute('href'),'/submit')
      assert.equal(await aboutMain.getByRole('link',{name:ab.browse,exact:true}).getAttribute('href'),'/research')
      assert.equal(await aboutMain.getByRole('link',{name:ab.data,exact:true}).getAttribute('href'),'/research/data')
      assert.match(await page.locator('section[aria-labelledby="about-contact"] a[href^="mailto:"]').getAttribute('href'),/^mailto:sarpcontact2026@gmail\.com$/)
      assert.equal(await page.locator('html').getAttribute('lang'),locale)
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'about page fits viewport')
      await page.screenshot({path:'artifacts/ui/about-'+locale+'.png',fullPage:true})
      // Inviting researchers: "Share the call" with the submission address, and
      // the printable bilingual call for research with its QR code.
      const inv=INVITE_MESSAGES[locale],invite=page.locator('section[aria-labelledby="about-invite"]')
      const callWa=new URL(await invite.locator('a[data-share="whatsapp"]').getAttribute('href'))
      assert.equal(callWa.origin,'https://wa.me')
      assert.equal(callWa.searchParams.get('text'),inv.whatsappText+'\n'+APP+'/submit')
      await invite.getByRole('link',{name:inv.flyerLink,exact:true}).click()
      await page.getByRole('heading',{name:inv.heading,exact:true,level:1}).waitFor()
      for(const lang of ['ar','en']){
        const col=page.locator('section[lang="'+lang+'"]')
        await col.getByRole('heading',{name:FLYER[lang].headline,exact:true}).waitFor()
        assert.deepEqual(await col.locator('ol li').allTextContents(),FLYER[lang].steps)
        await page.getByText(FLYER[lang].note,{exact:true}).waitFor()
      }
      // Arabic on the right, English on the left, in either interface language (wide screens).
      if(width>=640){
        const [arBox,enBox]=await Promise.all(['ar','en'].map(l=>page.locator('section[lang="'+l+'"]').boundingBox()))
        assert.ok(arBox.x>enBox.x,'Arabic column on the right')
      }
      await page.getByRole('img',{name:inv.qr,exact:true}).waitFor()
      assert.ok((await page.locator('article').innerText()).includes(APP+'/submit'))
      assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'),'noindex, follow')
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'flyer fits viewport')
      await page.screenshot({path:'artifacts/ui/flyer-'+locale+'.png',fullPage:true})
      await page.emulateMedia({media:'print'})
      assert.equal(await page.locator('header').first().isVisible(),false,'site header hidden in print')
      assert.equal(await page.getByRole('button',{name:inv.print,exact:true}).isVisible(),false,'print button hidden in print')
      assert.equal(await page.locator('[data-share-call]').isVisible(),false,'share row hidden in print')
      await page.emulateMedia({media:'screen'})
      // The site's own link preview: announced on pages without a card of their own.
      await page.goto(APP+'/submit')
      const submitPicture=await page.locator('meta[property="og:image"]').getAttribute('content')
      assert.ok(submitPicture.startsWith(APP+'/share/home.jpg?v='),submitPicture)
      assert.equal(await page.locator('meta[name="twitter:image"]').getAttribute('content'),submitPicture)
      assert.equal(await page.locator('meta[name="twitter:card"]').getAttribute('content'),'summary_large_image')
      assert.equal(await page.locator('meta[property="og:title"]').getAttribute('content'),SHARE_META[locale].submit.title)
      const siteCard=await page.request.get(submitPicture)
      assert.equal(siteCard.status(),200)
      assert.equal(siteCard.headers()['content-type'],'image/jpeg')
      // Addresses announced before the pictures moved still resolve.
      for(const moved of ['/share.png?v=1','/share/submit.jpg?v=1','/share/library.jpg?v=1']){
        const old=await page.request.get(APP+moved)
        assert.equal(old.status(),200,moved)
        assert.equal(old.headers()['content-type'],'image/jpeg',moved)
      }
      // "For departments and supervisors": from the footer, static text, the
      // permission rules and the same not-endorsed note as the data page.
      const dp=DEPARTMENTS_MESSAGES[locale]
      await page.getByRole('contentinfo').getByRole('link',{name:dp.footerLink,exact:true}).click()
      await page.getByRole('heading',{name:dp.title,exact:true,level:1}).waitFor()
      assert.deepEqual(await page.locator('main h2').allTextContents(),[dp.getsTitle,dp.stepsTitle,dp.permissionTitle,dp.helpTitle,dp.meansTitle,dp.contactTitle])
      assert.deepEqual(await page.locator('section[aria-labelledby="dept-steps"] li').allTextContents(),dp.steps)
      await page.getByText(dp.means,{exact:true}).waitFor()
      assert.equal(await page.getByRole('main').getByRole('link',{name:dp.flyer,exact:true}).getAttribute('href'),'/submit/flyer')
      assert.equal(await page.getByRole('main').getByRole('link',{name:dp.submit,exact:true}).getAttribute('href'),'/submit')
      assert.match(await page.locator('section[aria-labelledby="dept-contact"] a[href^="mailto:"]').getAttribute('href'),/^mailto:sarpcontact2026@gmail\.com$/)
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'departments page fits viewport')
      await page.screenshot({path:'artifacts/ui/departments-'+locale+'.png',fullPage:true})
      const exp=await page.request.get(APP+'/research/export?format=csv')
      assert.equal(exp.status(),200)
      assert.equal(exp.headers()['content-type'],'text/csv; charset=utf-8')
      const csvText=await exp.text()
      assert.equal(csvText.trimEnd().split('\r\n').length,3)
      assert.ok(csvText.includes(APP+'/research/'+PID))
      assert.ok(!csvText.includes(rec.abstract),'no abstracts in the export')
      assert.equal((await page.request.get(APP+'/research/export?format=xlsx')).status(),400)
      await page.goto(APP+'/research')
      const ct=COMPARISON_MESSAGES[locale]
      // Comparison is opt-in: no selection checkboxes until the reader asks for it.
      assert.equal(await page.getByRole('checkbox',{name:ct.select+': '+(locale==='ar'?rec.title_ar:rec.title),exact:true}).count(),0)
      await page.getByRole('button',{name:ct.start,exact:true}).click()
      await page.getByRole('checkbox',{name:ct.select+': '+(locale==='ar'?rec.title_ar:rec.title),exact:true}).check()
      await page.getByText(ct.count(1),{exact:true}).waitFor()
      await page.getByRole('checkbox',{name:ct.select+': '+(locale==='ar'?'دراسة متابعة تجريبية':'Synthetic follow-up study'),exact:true}).check()
      await page.getByRole('link',{name:ct.compareNow,exact:true}).click()
      await page.getByRole('table',{name:ct.title,exact:true}).waitFor()
      await page.getByText(ct.scope,{exact:true}).waitFor()
      // A unit typed by the submitter ({text}) is shown, not "not reported".
      assert.ok(await page.getByText('Synthetic Department of Hydrology').count()>=1,'typed academic unit shown in record details')
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      await page.screenshot({path:'artifacts/ui/comparison-'+locale+'.png',fullPage:true})
      await page.goto(APP+'/research/compare?ids='+PID+',abcdefghjkmq')
      await page.getByText(ct.missing,{exact:true}).waitFor()
      assert.equal(await page.getByRole('table').count(),0)
      await page.goto(APP+'/research/'+PID)
      await page.getByRole('heading',{name:t.reader}).waitFor()
      // Launch plan day 6: related studies by shared words (none here: the
      // synthetic catalogue gives every word to every study) with an invitation
      // to submit; no "left open" panel for an abstract that states no limits.
      const rel=RELATED_MESSAGES[locale],related=page.locator('section[aria-labelledby="related-heading"]')
      await related.getByRole('heading',{name:rel.heading,exact:true}).waitFor()
      await related.getByText(rel.empty,{exact:true}).waitFor()
      assert.equal(await related.getByRole('link',{name:rel.invite,exact:true}).getAttribute('href'),'/submit')
      assert.equal(await page.locator('#leaves-open-heading').count(),0)
      // Launch plan day 3: the printable deposit record, public fields only,
      // with a QR code of the permanent address and the not-a-credential note.
      const dep=PUBLIC_MESSAGES[locale].record.deposit
      assert.equal(await page.getByRole('link',{name:dep.link,exact:true}).getAttribute('href'),'/research/'+PID+'/deposit')
      await page.goto(APP+'/research/'+PID+'/deposit')
      await page.getByRole('heading',{name:dep.heading,exact:true}).waitFor()
      await page.getByText(dep.notCredential,{exact:true}).waitFor()
      await page.getByRole('img',{name:dep.qr,exact:true}).waitFor()
      await page.getByRole('button',{name:dep.print,exact:true}).waitFor()
      assert.equal(await page.locator('meta[name="robots"]').getAttribute('content'),'noindex, follow')
      assert.ok((await page.locator('main').innerText()).includes(APP+'/research/'+PID))
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'deposit record fits viewport')
      await page.emulateMedia({media:'print'})
      assert.equal(await page.locator('header').first().isVisible(),false,'site header hidden in print')
      assert.equal(await page.getByRole('button',{name:dep.print,exact:true}).isVisible(),false,'print button hidden in print')
      await page.emulateMedia({media:'screen'})
      assert.equal((await page.request.get(APP+'/research/abcdefghjkmz/deposit')).status(),404)
      await page.goto(APP+'/research/'+PID)
      await page.getByRole('heading',{name:t.reader}).waitFor()
      // Launch plan day 2: share links to each service's own page, and the
      // share image announced to link previews and served as a JPEG small
      // enough for WhatsApp.
      const share=PUBLIC_MESSAGES[locale].record.share
      await page.getByRole('heading',{name:share.title,exact:true}).waitFor()
      const wa=new URL(await page.locator('a[data-share="whatsapp"]').getAttribute('href'))
      assert.equal(wa.origin,'https://wa.me')
      // Each share button tags its link, so arrivals can be counted by kind.
      assert.ok(wa.searchParams.get('text').endsWith('\n'+APP+'/research/'+PID+'?via=wa'))
      assert.ok(wa.searchParams.get('text').startsWith(locale==='ar'?'*دراسة تجريبية للمياه*\n':'*Synthetic water study*\n'))
      assert.equal(new URL(await page.locator('a[data-share="linkedin"]').getAttribute('href')).searchParams.get('url'),APP+'/research/'+PID+'?via=li')
      assert.equal(await page.locator('link[rel="canonical"]').getAttribute('href'),APP+'/research/'+PID,'the canonical address carries no tag')
      const ogImage=await page.locator('meta[property="og:image"]').getAttribute('content')
      assert.ok(ogImage.startsWith(APP+'/research/'+PID+'/share.jpg?v='),ogImage)
      assert.equal(await page.locator('meta[name="twitter:card"]').getAttribute('content'),'summary_large_image')
      const img=await page.request.get(ogImage)
      assert.equal(img.status(),200)
      assert.equal(img.headers()['content-type'],'image/jpeg')
      assert.deepEqual([...(await img.body()).subarray(0,2)],[0xff,0xd8])
      assert.ok((await img.body()).length<600_000,'WhatsApp ignores a preview over 600 KB')
      // An address a service kept from before still leads to the picture.
      assert.equal((await page.request.get(APP+'/research/'+PID+'/share.png?v=old')).headers()['content-type'],'image/jpeg')
      assert.equal((await page.request.get(APP+'/research/abcdefghjkmz/share.jpg')).status(),404)
      // A subject without a photograph: the card with the two Niles draws too.
      const plain=await page.request.get(APP+'/research/abcdefghjkmp/share.jpg')
      assert.equal(plain.status(),200)
      assert.equal(plain.headers()['content-type'],'image/jpeg')
      assert.equal(await page.getByRole('heading',{name:DIRECTIONS_MESSAGES[locale].buildOn,exact:true}).count(),0,'unrelated or unavailable directions stay absent')
      // Found from the top of the page, and one tap asks a suggested question.
      assert.equal(await page.getByRole('link',{name:t.askTop,exact:true}).getAttribute('href'),'#ask')
      await page.getByRole('button',{name:t.presets[0],exact:true}).click()
      await page.getByText(t.askCaution,{exact:true}).waitFor()
      assert.equal(await page.getByLabel(t.question,{exact:true}).inputValue(),'','a suggested question leaves the box free')
      await page.getByLabel(t.question,{exact:true}).fill('How many farms?')
      await page.getByLabel(t.question,{exact:true}).press('Enter')
      await page.getByText('How many farms?',{exact:true}).last().waitFor()
      await page.getByText(t.askCaution,{exact:true}).waitFor()
      // The supporting sentence opens from the mark at the end of the point.
      assert.equal(await page.getByRole('link',{name:t.askSee,exact:true}).isVisible(),false)
      await page.getByRole('button',{name:t.askBacked,exact:true}).click()
      await page.getByRole('link',{name:t.askSee,exact:true}).click()
      assert.equal(new URL(page.url()).hash,locale==='ar'?'#abstract-ar':'#abstract-en')
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      await page.screenshot({path:'artifacts/ui/reader-'+locale+'.png',fullPage:true})
      async function heldAsk(){
        holdAnswers=true
        await page.getByRole('button',{name:t.ask,exact:true}).click()
        for(let i=0;i<100&&!pendingAnswers.length;i++)await sleep(10)
        assert.ok(pendingAnswers.length,'request reached the stub')
        return pendingAnswers.shift()
      }
      // Cancellation retains the typed question and ignores a late answer.
      let held=await heldAsk()
      await page.getByRole('button',{name:t.cancel,exact:true}).click()
      await page.getByText(t.cancelled,{exact:true}).waitFor()
      held.release();await held.done
      assert.equal(await page.getByText('STALE synthetic answer',{exact:true}).count(),0)
      assert.equal(await page.getByLabel(t.question,{exact:true}).inputValue(),'How many farms?')
      // Advance browser time rather than delaying the hosted job for 35 seconds.
      await page.clock.install()
      held=await heldAsk()
      await page.clock.fastForward(35001)
      await page.getByText(t.timedOut,{exact:true}).waitFor()
      held.release();await held.done
      assert.equal(await page.getByText('STALE synthetic answer',{exact:true}).count(),0)
      assert.ok(await page.getByRole('button',{name:t.ask,exact:true}).isEnabled())
      // A language switch creates a fresh reader while preserving the question.
      held=await heldAsk()
      const otherLocale=locale==='en'?'ar':'en',otherText=KNOWLEDGE_MESSAGES[otherLocale]
      await page.locator('header button[lang="'+otherLocale+'"]').click()
      await page.getByRole('heading',{name:otherText.reader,exact:true}).waitFor()
      assert.equal(await page.getByLabel(otherText.question,{exact:true}).inputValue(),'How many farms?')
      held.release();await held.done
      assert.equal(await page.getByText('STALE synthetic answer',{exact:true}).count(),0)
      await page.locator('header button[lang="'+locale+'"]').click()
      await page.getByRole('heading',{name:t.reader,exact:true}).waitFor()
      holdAnswers=false
      await page.getByRole('button',{name:t.ask,exact:true}).click()
      await page.getByText(t.askCaution,{exact:true}).waitFor()
      const readySource=state.source
      state={...state,source:null,readiness:{reasons:['permission_missing']}}
      await page.goto(APP+'/admin/review/'+PAPER+'/article')
      await page.getByText(t.articleSteps.permission_missing,{exact:true}).waitFor()
      assert.equal(await page.getByRole('button',{name:t.generate,exact:true}).count(),0)
      assert.ok(!actions.includes('generate'),'opening a blocked workspace never generates')
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      await page.screenshot({path:'artifacts/ui/article-readiness-'+locale+'.png',fullPage:true})
      state={...state,readiness:{reasons:['not_public','permission_withdrawn']}}
      await page.getByRole('button',{name:t.checkReadiness,exact:true}).click()
      await page.getByText(t.articleSteps.not_public,{exact:true}).waitFor()
      await page.getByText(t.articleSteps.permission_withdrawn,{exact:true}).waitFor()
      assert.equal(await page.getByText(t.articleSteps.permission_missing,{exact:true}).count(),0)
      state={...state,source:readySource,readiness:{reasons:[]}}
      await page.getByRole('button',{name:t.checkReadiness,exact:true}).click()
      await page.getByRole('button',{name:t.generate,exact:true}).click()
      await page.getByLabel(t.headline,{exact:true}).waitFor()
      const publish=page.getByRole('button',{name:t.publish,exact:true})
      assert.equal(await publish.isEnabled(),false)
      await page.getByLabel(t.body,{exact:true}).fill('Edited synthetic explanation.')
      await page.getByLabel(t.review,{exact:true}).check()
      assert.equal(await publish.isEnabled(),false,'unsaved edits cannot publish')
      await page.getByRole('button',{name:t.save,exact:true}).click()
      await page.waitForFunction(()=>document.querySelector('input[type="checkbox"]')?.checked===false)
      await page.getByLabel(t.review,{exact:true}).check()
      await publish.click()
      await page.getByRole('button',{name:t.unpublish,exact:true}).waitFor()
      assert.ok(actions.includes('publish'))
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      await page.screenshot({path:'artifacts/ui/editor-'+locale+'.png',fullPage:true})
      await page.getByText(t.endingPreview,{exact:true}).click()
      assert.equal(await page.getByRole('link',{name:t.originalResearch,exact:true}).getAttribute('href'),'/research/'+PID)
      assert.equal(await page.getByRole('link',{name:t.submitResearch,exact:true}).getAttribute('href'),'/submit')
      await page.goto(APP+'/research/'+PID)
      await page.getByRole('heading',{name:locale==='ar'?'مقال تجريبي':'Synthetic article',exact:true}).waitFor()
      await page.getByText(t.contribute,{exact:true}).waitFor()
      assert.equal(await page.getByRole('link',{name:t.submitResearch,exact:true}).getAttribute('href'),'/submit')
      // Without a published file there is nothing to open, so no button that leads back to this page.
      assert.equal(await page.getByRole('link',{name:t.originalResearch}).count(),0)
      // The article and its source abstract share one place; switching stays put.
      const explainer=page.getByRole('region',{name:t.article,exact:true}),source=locale==='ar'?rec.abstract_ar:rec.abstract
      await explainer.getByRole('button',{name:t.source,exact:true}).click()
      await explainer.getByText(source,{exact:true}).waitFor()
      assert.equal(await explainer.getByRole('heading',{level:2}).count(),0)
      await explainer.getByRole('button',{name:t.viewPlain,exact:true}).click()
      await explainer.getByRole('heading',{name:locale==='ar'?'مقال تجريبي':'Synthetic article',exact:true}).waitFor()
      rec.fulltext={format:'pdf',size:1887436}
      await page.reload()
      assert.equal(await page.getByRole('link',{name:t.originalResearch}).getAttribute('href'),'/research/'+PID+'/file?mode=read')
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      await page.screenshot({path:'artifacts/ui/article-ending-'+locale+'.png',fullPage:true})
      rec.fulltext=null
      await page.goto(APP+'/confirm/'+'a'.repeat(64)+'/preview')
      await page.getByRole('heading',{name:'Private synthetic submission',exact:true}).waitFor()
      await page.getByRole('heading',{name:locale==='ar'?rec.title_ar:rec.title,exact:true}).waitFor()
      await page.getByText(t.pending,{exact:true}).waitFor()
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      await page.screenshot({path:'artifacts/ui/catalogue-with-private-preview-'+locale+'.png',fullPage:true})
      await page.goto(APP+'/research')
      assert.equal(await page.getByRole('heading',{name:'Private synthetic submission',exact:true}).count(),0,'normal catalogue never exposes pending paper')
      await page.goto(APP+'/confirm/'+'b'.repeat(64)+'/preview')
      await page.getByText(t.previewUnavailable,{exact:true}).waitFor()
      assert.equal(await page.locator('#own-research-title').count(),0,'unknown private credential reveals no paper')
      const ux=SUBMISSION_UX[locale]
      await page.goto(APP+'/submit')
      await page.getByRole('combobox',{name:ux.role,exact:true}).waitFor()
      // Onboarding: what happens after submitting, above the form.
      const steps=page.getByRole('region',{name:ux.steps.heading,exact:true})
      await steps.waitFor()
      // Each step is a short label and its detail.
      assert.deepEqual(await steps.locator('ol > li').allTextContents(),ux.steps.list.map(([label,text])=>label+' '+text))
      const tops=await steps.locator('ol > li').evaluateAll((li)=>li.map((l)=>Math.round(l.getBoundingClientRect().top)))
      assert.equal(new Set(tops).size===1,(page.viewportSize().width>=640),'side by side only when there is room')
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      await page.getByRole('checkbox',{name:ux.optionalLabel,exact:true}).waitFor()
      assert.equal(await page.getByRole('checkbox').count(),2,'terms and optional AI choice sit together on the first page')
      assert.equal(await page.getByRole('checkbox',{name:ux.optionalLabel,exact:true}).isChecked(),false)
      assert.equal(await page.getByRole('checkbox',{name:ux.terms,exact:true}).isChecked(),false)
      assert.equal(await page.locator('input[value="record_abstract_fulltext"]').isChecked(),true)
      await page.locator('input[value="record_abstract"]').check()
      await page.getByText(ux.abstractHint+' '+ux.review,{exact:true}).waitFor()
      assert.equal(await page.getByRole('combobox',{name:ux.processing,exact:true}).count(),0)
      assert.equal(await page.locator('form details').count(),1,'one terms disclosure')
      await page.getByText(ux.allTerms,{exact:true}).click()
      await page.getByText('Synthetic optional notice',{exact:true}).waitFor()
      await page.locator('[data-agreement-language]').waitFor()
      await page.getByText(ux.allTerms,{exact:true}).click()
      await page.getByRole('checkbox',{name:ux.terms,exact:true}).check()
      await page.getByRole('button',{name:ux.manual,exact:true}).click()
      assert.equal(await page.getByRole('checkbox',{name:ux.manualTerms,exact:true}).isChecked(),false,'processing change requires fresh acceptance')
      await page.getByText(ux.manualHint,{exact:true}).waitFor()
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      await page.screenshot({path:'artifacts/ui/short-submission-'+locale+'.png',fullPage:true})
      await page.getByRole('button',{name:ux.auto,exact:true}).click()
      await page.getByRole('checkbox',{name:ux.terms,exact:true}).waitFor()
      assert.equal(await page.getByRole('checkbox',{name:ux.terms,exact:true}).isChecked(),false)
      // Missing optional notice must not hide the required agreement or invent permission.
      noticeFails=true
      await page.reload()
      await page.getByRole('checkbox',{name:ux.terms,exact:true}).waitFor()
      await page.getByText(ux.later,{exact:true}).last().waitFor()
      assert.equal(await page.getByRole('checkbox').count(),1)
      assert.equal(permissionWrites,0)
      noticeFails=false;submissionDecision='manual'
      await page.reload()
      await page.getByRole('checkbox',{name:ux.manualTerms,exact:true}).waitFor()
      assert.equal(await page.getByRole('button',{name:ux.manual,exact:true}).count(),0)
      assert.equal(await page.getByRole('button',{name:ux.auto,exact:true}).count(),0)
      submissionDecision='automatic'
      const confirmLabel=locale==='ar'?'تأكيد هذه التفاصيل':'Confirm these details'
      // A choice from submission survives reload without another checkbox or early permission write.
      metadataConfirmed=false;granted=false;permissionWrites=0
      await page.evaluate(async language=>{
        const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('a'.repeat(64)))
        const key='sarp-reader-choice:'+Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('')
        sessionStorage.setItem(key,JSON.stringify({choice:{language,hash:'b'.repeat(64)},expiresAt:Date.now()+86400000}))
      },locale)
      await page.goto(APP+'/confirm/'+'a'.repeat(64))
      await page.getByText(ux.selected,{exact:false}).waitFor()
      assert.equal(await page.getByRole('checkbox',{name:ux.optionalLabel,exact:true}).count(),0)
      assert.equal(permissionWrites,0)
      await page.reload();await page.getByText(ux.selected,{exact:false}).waitFor()
      await page.getByRole('button',{name:confirmLabel,exact:true}).click()
      await page.getByText(ux.saved,{exact:true}).waitFor();assert.equal(permissionWrites,1)
      // The optional grant happens after successful metadata confirmation only.
      metadataConfirmed=false;granted=false;permissionWrites=0;confirmationFails=true
      await page.goto(APP+'/confirm/'+'a'.repeat(64))
      const opt=page.getByRole('checkbox',{name:ux.optionalLabel,exact:true})
      await opt.waitFor();assert.equal(await opt.isChecked(),false)
      await opt.check()
      await page.getByRole('button',{name:confirmLabel,exact:true}).click()
      // Next.js keeps its own empty route announcer with role="alert"; once
      // it is mounted an unscoped alert locator matches two elements. Wait
      // for the alert that has text: the confirmation error.
      await page.getByRole('alert').filter({hasText:/\S/}).waitFor()
      assert.equal(permissionWrites,0)
      confirmationFails=false
      await page.getByRole('button',{name:confirmLabel,exact:true}).click()
      await page.getByText(ux.saved,{exact:true}).waitFor()
      assert.equal(permissionWrites,1)
      await page.screenshot({path:'artifacts/ui/integrated-permission-'+locale+'.png',fullPage:true})
      // A skipped optional choice never grants or revokes anything.
      metadataConfirmed=false;permissionWrites=0
      await page.reload()
      await opt.waitFor()
      await page.getByRole('button',{name:confirmLabel,exact:true}).click()
      await page.getByRole('link',{name:t.viewResearch,exact:true}).waitFor()
      assert.equal(permissionWrites,0)
      // Failure is honest, and the research still reaches completion.
      metadataConfirmed=false;permissionFails=true
      await page.reload();await opt.waitFor();await opt.check()
      await page.getByRole('button',{name:confirmLabel,exact:true}).click()
      await page.getByText(ux.failed,{exact:true}).waitFor()
      await page.getByRole('link',{name:t.viewResearch,exact:true}).waitFor()
      assert.equal(permissionWrites,1)

      // The new combined agreement needs one explicit checkbox, no optional fetch.
      bundled=true;noticeFails=true;permissionFails=false;permissionWrites=0
      await page.goto(APP+'/submit')
      const single=page.getByRole('checkbox',{name:ux.bundledTerms,exact:true})
      await single.waitFor()
      assert.equal(await page.getByRole('checkbox').count(),1)
      assert.equal(await single.isChecked(),false)
      await single.check()
      await page.getByRole('button',{name:ux.manual,exact:true}).click()
      assert.equal(await page.getByRole('checkbox',{name:ux.bundledManualTerms,exact:true}).isChecked(),false)
      await page.getByText(ux.allTerms,{exact:true}).click()
      await page.locator('[data-agreement-language]').waitFor()
      assert.equal(await page.getByText('Synthetic optional notice',{exact:true}).count(),0)
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      await page.screenshot({path:'artifacts/ui/single-consent-'+locale+'.png',fullPage:true})
      metadataConfirmed=false
      await page.evaluate(()=>sessionStorage.clear())
      await page.goto(APP+'/confirm/'+'a'.repeat(64))
      await page.getByRole('button',{name:confirmLabel,exact:true}).waitFor()
      assert.equal(await page.getByRole('checkbox',{name:ux.optionalLabel,exact:true}).count(),0,'server bundle evidence works without browser storage')
      await page.getByRole('button',{name:confirmLabel,exact:true}).click()
      await page.getByRole('link',{name:t.viewResearch,exact:true}).waitFor()
      assert.equal(permissionWrites,0,'confirmation never recreates a bundled grant')

      assert.deepEqual(errors,[])
      await ctx.close();console.log('PASS knowledge browser '+locale)
    }
  }finally{if(browser)await browser.close();server.kill('SIGTERM');db.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1})
