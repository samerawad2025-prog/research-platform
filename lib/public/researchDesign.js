// Research-design rows for comparison: exact sentences from an approved
// abstract, grouped by the common wording researchers use to describe an aim,
// a method, a sample or setting, a finding, or a stated limitation.
// No AI call, no permission needed, no rewriting: every item is a verbatim
// sentence of the public abstract. Matching wording can miss or misplace a
// sentence, so the page says so and keeps the full abstract one click away.
const ROWS=['aim','method','sample','findings','limits']
const PER_ROW=2,MAX_SENTENCE=700,WINDOW=300,REPEAT_WINDOW=200
// Each cue is [pattern, weight]. Arabic patterns avoid \b, which JavaScript
// treats as ASCII-only. A heavier cue names the thing itself (a sample, an
// interview); a lighter one only hints at it (a company, a country).
const GROUPS='participants|respondents|interviewees|informants|stakeholders|students|pupils|teachers|patients|nurses|doctors|households|women|men|children|mothers|farmers|farms|firms|companies|enterprises|smes|owners|managers|officers|employees|experts|banks|schools|hospitals|clinics|cases|countries|villages|localities|investors|consumers|customers|clients|users|workers|residents|graduates|lecturers|accountants'
const COUNT='\\d[\\d,]*|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred'
const CUES={
  aim:[
    [/\b(aims?|aimed|aiming|objectives?|purpose|seeks? to|sought to|research questions?|hypothes[ie]s|investigat(es|ed|ing)|examin(es|ed|ing)|explor(es|ed|ing))\b/i,1],
    [/\bthis (study|research|thesis|paper|dissertation|project) (addresses|assesses|evaluates|analy[sz]es|measures|asks|focuses|considers|studies|looks)\b/i,1],
    [/\bto (measure|determine|assess|evaluate|investigate|examine|explore|identify|analy[sz]e|understand|compare)\b/i,1],
    [/(يهدف|تهدف|هدف|أهداف|اهداف|يسعى|تسعى|سؤال|أسئلة|اسئلة|تساؤل|فرضي|تبحث|يبحث|تتناول|يتناول|إلى معرفة|الى معرفة|إلى تحديد|الى تحديد|إلى قياس|الى قياس)/,1],
  ],
  method:[
    [/\b(methodolog\w*|methods?|qualitative|quantitative|mixed[- ]methods?|research design|exploratory|descriptive|cross[- ]sectional|longitudinal|case stud(y|ies)|experiment\w*|randomi[sz]ed|surveys?|surveyed|questionnaires?|interviews?|focus groups?|observations?|thematic|content analysis|regression|estimat(ion|or|ed)|model(l)?ing|panel|time[- ]series|statistic(s|al)|tests?|t-test|anova|chi-square|correlation|wilcoxon|ardl|spss|stata)\b/i,1],
    [/\b(using|uses|used|employs?|employed|applies|applying|applied|utili[sz]es|utili[sz]ed|drawing on|based on)\b/i,1],
    [/(منهج|المنهج|استبان|استبيان|مقابل|تحليل|إحصائ|احصائ|نموذج|انحدار|وصفي|تجريبي|كمي|كيفي|نوعي|دراسة حالة|اختبار|استخدم|باستخدام)/,1],
  ],
  sample:[
    [/\b(samples?|sampled|sampling|participants|respondents|interviewees|informants|study population|data(sets?)? (from|on|covering|collected)|datasets?|collected (from|in)|drawn from|n\s*=\s*\d+)\b/i,2],
    // A counted group ("(250) investors") says most about a sample. Years,
    // percentages and "one of the" are not counts.
    [new RegExp('\\b(?!one\\s+of\\b)(?!(?:19|20)\\d\\d\\b)('+COUNT+')\\b(?!\\s*(?:%|per\\s?cent))\\)?\\s+([\\w-]+\\s+){0,3}('+GROUPS+')\\b','i'),5],
    [/\b(compan(y|ies)|firms|enterprises|smes|countries|households|hospitals?|schools?|villages?|localit(y|ies))\b/i,1],
    [/\b(sudan|khartoum|omdurman|bahri|darfur|kordofan|gezira|kassala|port sudan|africa|african)\b/i,1],
    [/(عينة|العينة|مجتمع الدراسة|المشاركين|المبحوثين|المستجيبين|جمعت البيانات|بيانات)/,2],
    [/[0-9٠-٩]+\)?\s+(مزرعة|مزارع|مزارعين|أسرة|اسرة|أسر|اسر|طالب|طالبة|طلاب|مريض|مريضة|مرضى|شركة|شركات|مشارك|مشاركين|مستجيب|مبحوث|مبحوثين|مدرسة|مدارس|مستشفى|مصرف|مصارف|بنك|بنوك|معلم|معلمة|معلمين|منشأة|منشآت|قرية|قرى|دولة|دول|مستثمر|عميل|عملاء|زبون|زبائن|مستهلك|موظف|عامل|عمال)/,5],
    [/(ولاية|محلية|مستشف|مدارس|طلاب|شركات|مصارف|بنوك|السودان|الخرطوم|أم درمان|ام درمان|دارفور|كردفان|الجزيرة|أفريقيا|افريقيا)/,1],
  ],
  // Wording that reports a result outweighs words that aims and methods share
  // with results, such as "impact" or "relationship".
  findings:[
    [/\b(findings?|found|results? (shows?|showed|indicate[ds]?|reveal(s|ed)?|suggest(s|ed)?|confirm(s|ed)?|demonstrate[ds]?|stated|can|were|was|are|is)|reveals?|revealed|showed|(shows|shown|indicates?|indicated) that|demonstrat(es|ed)|conclud(es|ed))\b/i,3],
    [/\b(finds?|results?|shows?|shown|indicat(es|ed|ing)|suggest(s|ed|ing)?|confirm(s|ed)?|identif(ies|ied)|emerg(es|ed)|associated|significant(ly)?|effect|impact|relationship|positive(ly)?|negative(ly)?|increase[sd]?|decrease[sd]?|declin(e|ed)|improv(e|ed|ement))\b/i,1],
    [/(النتائج|نتائج|توصل|توصلت|أظهرت|اظهرت|كشفت|بينت|بيّنت|أثبتت|اثبتت|خلصت)/,3],
    [/(علاقة|دالة|أثر|اثر|ارتفاع|انخفاض)/,1],
  ],
  limits:[
    [/\b(limitations?|limited by|small sample|sample size|generali[sz](e|ed|ability|able)|caution(ary)?|cautiously|future (research|studies|work|investigations?)|further (research|study|studies|work|investigation)|more research|remains? unclear|should be (interpreted|explored|investigated|examined))\b/i,1],
    [/\brecommend(s|ed|ations?)? .{0,40}\b(research|studies|study|investigation)\b/i,1],
    [/(محدودي|حدود الدراسة|قيود الدراسة|صعوبات الدراسة|واجهت الدراسة|الدراسات المستقبلية|دراسات مستقبلية|بحوث مستقبلية|مزيد من البحث|مزيد من الدراسات|دراسات لاحقة|بإجراء دراسات|باجراء دراسات|بإجراء بحوث|حجم العينة|تعميم النتائج)/,1],
  ],
}
const GLOBAL=Object.fromEntries(Object.entries(CUES).map(([row,list])=>[row,list.map(([re,w])=>[new RegExp(re.source,re.flags+'g'),w])]))
// The part of a long sentence around its most specific cue, never rewritten.
function focus(sentence,row,width=WINDOW){
  if(sentence.length<=width)return {text:sentence,before:false,after:false}
  let at=-1,weight=0
  for(const [re,w] of GLOBAL[row]){
    re.lastIndex=0
    const m=re.exec(sentence)
    if(m&&(w>weight||(w===weight&&m.index<at))){at=m.index;weight=w}
  }
  if(at<0)at=0
  let start=Math.max(0,at-60)
  // Begin at a clause boundary when one is close, so the excerpt reads cleanly.
  const clause=/.*[,;:]\s/s.exec(sentence.slice(Math.max(0,at-90),at))
  if(clause)start=Math.max(0,at-90)+clause[0].length
  let end=Math.min(sentence.length,start+width)
  while(start>0&&!/\s/.test(sentence[start-1]))start++
  while(end<sentence.length&&!/\s/.test(sentence[end]))end--
  return {text:sentence.slice(start,end).trim(),before:start>0,after:end<sentence.length}
}
function whole(sentence){
  if(sentence.length<=MAX_SENTENCE)return {text:sentence,before:false,after:false}
  return {text:sentence.slice(0,MAX_SENTENCE).replace(/\s+\S*$/,''),before:false,after:true}
}
function score(sentence,row,repeats=Infinity){
  return GLOBAL[row].reduce((n,[re,w])=>n+w*Math.min(repeats,(sentence.match(re)||[]).length),0)
}
// Words that end with a full stop but do not end a sentence.
const ABBREVIATIONS=/(?:\b(?:e\.g|i\.e|et al|etc|vs|cf|approx|dr|prof|mr|mrs|ms|no|fig|eq|st|inc|ltd|co)|\b[A-Z])\.$/i
function sentences(text){
  const source=String(text||'').normalize('NFC')
  const out=[];let start=0
  const boundary=/[.!?؟。]+["'”’)]*\s+|\n\s*\n|\n/g
  let m
  while((m=boundary.exec(source))){
    const piece=source.slice(start,m.index+m[0].trimEnd().length)
    if(/^[.!?؟]/.test(m[0])&&ABBREVIATIONS.test(piece.trim()))continue
    if(piece.trim())out.push(piece.trim())
    start=m.index+m[0].length
  }
  if(source.slice(start).trim())out.push(source.slice(start).trim())
  return out
}
// Abstracts state their main results with figures, tests of significance and
// summing-up words. These only rank results; they never make a sentence one.
const HEADLINE=[
  [/\d\s*(%|per\s?cent\b|٪)/i,1],
  [/\bstatistically (in)?significant\b|\bp\s*[<>=]\s*0?\.\d|دلالة إحصائية|دالة إحصائي/i,2],
  [/\b(final|overall|in summary|in conclusion|summari[sz]ed|conclud(es|ed)|main (finding|result)s?)\b|خلصت|الخلاصة|أهم النتائج/i,1],
]
const headline=sentence=>HEADLINE.reduce((n,[re,w])=>n+(re.test(sentence)?w:0),0)
// Whole words only: "المستهدفة" (targeted) is not a statement of purpose. No
// lookbehind, which older phone browsers cannot parse.
const STATED_PURPOSE=/\b(aims?|aimed|aiming|seeks? to|sought to|objectives? (of|is|are|was|were))\b|(^|[^\u0600-\u06FF])[وف]?(يهدف|تهدف|هدفت|هدف|الهدف|أهداف|الأهداف|اهداف|يسعى|تسعى)/i
// The best ranked of a row, shown in the order the abstract gives them.
const top=list=>list.slice().sort((a,b)=>b.rank-a.rank||a.position-b.position).slice(0,PER_ROW).sort((a,b)=>a.position-b.position)
// Each sentence fills at most one of aim, method and findings: the row whose
// wording it matches most, preferring the earlier row on a tie. Samples,
// settings and stated limitations are usually described inside a method or a
// finding sentence, so those two rows may repeat a sentence shown above.
// Sample and result sentences are ranked, not just taken in order.
function classify(text){
  const rows=Object.fromEntries(ROWS.map(r=>[r,[]]))
  const samples=[]
  sentences(text).forEach((sentence,position)=>{
    if(sentence.length<20)return
    // Naming respondents three times describes a sample no better than twice.
    const scores=Object.fromEntries(ROWS.map(r=>[r,score(sentence,r,r==='sample'?2:Infinity)]))
    // An opening sentence that states a purpose is almost always the aim.
    if(position<3&&scores.aim)scores.aim+=STATED_PURPOSE.test(sentence)?3:1
    let best=null
    for(const row of ['aim','method','findings'])if(scores[row]&&(best===null||scores[row]>scores[best]))best=row
    if(best)rows[best].push({sentence,position,rank:scores[best]+headline(sentence),item:whole(sentence)})
    if(scores.sample>=2)samples.push({sentence,position,rank:scores.sample})
    if(scores.limits)rows.limits.push({sentence})
  })
  rows.findings=top(rows.findings)
  rows.sample=top(samples)
  for(const row of ROWS)rows[row]=rows[row].slice(0,PER_ROW)
  // A sentence already shown in full above is repeated only around its cue.
  const shown=new Set(['aim','method','findings'].flatMap(r=>rows[r].map(x=>x.sentence)))
  for(const row of ['sample','limits'])rows[row]=rows[row].map(x=>({item:focus(x.sentence,row,shown.has(x.sentence)?REPEAT_WINDOW:WINDOW)}))
  for(const row of ROWS)rows[row]=rows[row].map(x=>x.item)
  return rows
}
// One profile per abstract language, so the page can follow the reader's
// language without ever mixing two languages in one row.
function designProfile(record){
  return Object.fromEntries(['abstract','abstract_ar'].map(f=>[f,typeof record?.[f]==='string'&&record[f].trim()?classify(record[f]):null]))
}
// The profile to show: the reader's language first, then the other abstract.
function designFor(design,locale){
  const field=(locale==='ar'?['abstract_ar','abstract']:['abstract','abstract_ar']).find(f=>design?.[f])
  return field?{field,rows:design[field]}:null
}
// An abstract as the model sees it: numbered sentences. A citation by number
// always returns the abstract's own sentence, which copying did not: asked to
// copy, the model corrects an author's grammar and the copy matches nothing.
const numbered=text=>sentences(text).map((s,i)=>({sentence:i+1,text:s.replace(/\s+/g,' ')}))
module.exports={ROWS,sentences,numbered,classify,designProfile,designFor}
