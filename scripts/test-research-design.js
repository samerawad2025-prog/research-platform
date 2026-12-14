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
