const assert=require('node:assert/strict')
const {ROWS,sentences,classify,designProfile,designFor}=require('../lib/public/researchDesign')
const {loadComparison}=require('../lib/public/comparison')
// Synthetic abstracts in the shape of real submissions; no real record is used.
const en=`Access to clean water remains uneven in rural Sudan. This study aims to measure how household water use differed between dry and rainy seasons in Gezira State. Using a cross-sectional survey and semi-structured interviews, data were collected from 240 households in six villages, e.g. Wad Rawa. The findings reveal a 31.5% decline in daily water use during the dry season (p < 0.05). Results should be interpreted cautiously because the sample was limited to one locality. Future research should examine urban households.`
const ar='تهدف هذه الدراسة إلى معرفة أثر التمويل الأصغر على دخل الأسر الريفية في ولاية الجزيرة. استخدمت الدراسة المنهج الوصفي التحليلي، وجمعت البيانات عن طريق استبانة وزعت على عينة من 120 أسرة. أظهرت النتائج وجود علاقة ذات دلالة إحصائية بين التمويل وارتفاع الدخل. من حدود الدراسة صغر حجم العينة، وتوصي الدراسة بإجراء دراسات مستقبلية في ولايات أخرى.'
const verbatim=(items,source)=>items.every(e=>source.includes(e.text))
async function main(){
 // Abbreviations, decimals and p-values do not split sentences.
 assert.equal(sentences(en).length,6)
 assert.ok(sentences(en)[2].endsWith('Wad Rawa.'))
 assert.equal(sentences(ar).length,4)
 const rows=classify(en)
 assert.deepEqual(Object.keys(rows),ROWS)
 for(const row of ROWS){assert.ok(rows[row].length<=2,row);assert.ok(verbatim(rows[row],en),row+' is quoted verbatim')}
 assert.ok(rows.aim[0].text.startsWith('This study aims'))
 assert.ok(rows.method[0].text.startsWith('Using a cross-sectional survey'))
 assert.ok(rows.sample.some(e=>e.text.includes('240 households')))
 assert.ok(rows.findings[0].text.startsWith('The findings reveal a 31.5% decline'))
 assert.ok(rows.limits.some(e=>e.text.includes('interpreted cautiously')))
 assert.ok(rows.limits.some(e=>e.text.includes('Future research')))
 // The same sentence never fills two of aim, method and findings.
 const main=[...rows.aim,...rows.method,...rows.findings].map(e=>e.text)
 assert.equal(new Set(main).size,main.length)
 const arRows=classify(ar)
 for(const row of ROWS)assert.ok(verbatim(arRows[row],ar),row+' Arabic is verbatim')
 assert.ok(arRows.aim[0].text.startsWith('تهدف'))
 assert.ok(arRows.method[0].text.startsWith('استخدمت'))
 assert.ok(arRows.findings[0].text.startsWith('أظهرت'))
 assert.ok(arRows.limits[0].text.includes('حدود الدراسة'))
 assert.ok(arRows.sample.some(e=>e.text.includes('عينة من 120')))
 // A stray "constraint" or a proposal is not a stated limitation.
 const proposal='This study examines recovery barriers in Khartoum. Drawing on interviews with fifteen stakeholders, the study identifies six barriers. The study proposes a framework addressing the principal recovery constraint domains.'
 assert.deepEqual(classify(proposal).limits,[])
 assert.ok(classify(proposal).sample[0].text.includes('fifteen stakeholders'))
 // Results outrank aim and method wording that merely says "impact", and the
 // significance of a change is quoted with it.
 const late='This study investigates the impacts of price and trust on saving. The two aspects split into price impact and trust impact. Depositors were grouped by the impact of religion and the impact of society. The study was conducted on a number of (180) current and prospective investors. Stratified random sampling was used to divide the sample. The results can be summarized that 61.5% preferred the first option. Respondents, respondents and respondents were checked again. The final results stated that respondents tend to the first option.'
 assert.deepEqual(classify(late).findings.map(e=>e.text.slice(0,22)),['The results can be sum','The final results stat'])
 assert.ok(classify(late).sample[0].text.includes('(180) current and prospective investors'))
 assert.ok(classify(late).sample[1].text.startsWith('Stratified'))
 const changes='Findings reveal a -22.2% fall in mean return. The cash ratio showed a fall of -6.4%. The loss ratio showed a change of +0.4%. The tests indicated that the differences were not statistically significant (p > 0.05).'
 assert.deepEqual(classify(changes).findings.map(e=>e.text.slice(0,9)),['Findings ','The tests'])
 // A stated purpose stays the aim; a significance level stays method.
 assert.equal(classify('This study aims to report findings on water use in two towns.').findings.length,0)
 assert.equal(classify('هدفت الدراسة إلى تحليل نتائج السياسة الزراعية الجديدة.').findings.length,0)
 assert.equal(classify('Statistical significance was set at p < 0.05 for all tests.').findings.length,0)
 assert.equal(classify('استخدمت الدراسة المنهج الوصفي لتحليل بيانات الفئة المستهدفة.').aim.length,0)
 assert.equal(classify('وتهدف الدراسة إلى قياس أثر التمويل على الدخل.').aim.length,1)
 // Years, percentages and "one of the" are not counts of a sample.
 for(const text of ['Lending rose between 2019 and 2023 as banks expanded credit.','Some 45 percent of firms closed during the period.','It remains one of the largest banks in the region.'])
  assert.deepEqual(classify(text).sample,[],text)
 // Long sentences are shortened only at the edges, with the cut marked.
 const long='The study used '+Array.from({length:120},(_,i)=>'variable'+i).join(', ')+' and the sample size was small.'
 const cut=classify(long)
 assert.ok(cut.method[0].after&&long.startsWith(cut.method[0].text))
 assert.ok(cut.limits[0].before&&long.includes(cut.limits[0].text)&&cut.limits[0].text.includes('sample size'))
 // Nothing to quote stays empty rather than guessed.
 assert.deepEqual(classify('Short.'),Object.fromEntries(ROWS.map(r=>[r,[]])))
 // The reader's language comes first; the other abstract is the fallback.
 const both=designProfile({abstract:en,abstract_ar:ar})
 assert.equal(designFor(both,'ar').field,'abstract_ar');assert.equal(designFor(both,'en').field,'abstract')
 const englishOnly=designProfile({abstract:en,abstract_ar:null})
 assert.equal(designFor(englishOnly,'ar').field,'abstract');assert.equal(englishOnly.abstract_ar,null)
 assert.equal(designFor(designProfile({}),'en'),null)
 // Public comparison records carry the profile; no AI or permission is involved.
 const sb={rpc:async(name,args)=>{assert.equal(name,'public_record');return {data:{public_id:args.p_public_id,title:'Synthetic',abstract:en,abstract_ar:null}}}}
 const r=await loadComparison(sb,'abcdefghjkmn,abcdefghjkmp')
 assert.equal(r.state,'ready');assert.ok(r.records.every(p=>p.design.abstract.aim.length===1&&p.design.abstract_ar===null))
 console.log('PASS research design rows: verbatim sentences, EN/AR wording, no duplicate main rows, honest gaps, language fallback')
}
main().catch(e=>{console.error(e);process.exitCode=1})
