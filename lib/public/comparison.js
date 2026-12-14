const {PUBLIC_ID,getRecord}=require('./server')
const {cleanQuestion,queryTerms,passage}=require('./discovery')
const {designProfile}=require('./researchDesign')
// A comparison is exactly two studies. Links made before December 2026 could
// hold three; those are still parsed (never more), so the page can offer the
// three possible pairs instead of failing.
const MAX_STUDIES=2,LEGACY_MAX=3
function comparisonIds(raw,max=LEGACY_MAX) {
  if(typeof raw!=='string'||raw.length>80)return []
  const parts=raw.split(',')
  if(parts.length>max||parts.some(id=>!PUBLIC_ID.test(id)))return []
  return [...new Set(parts)]
}
async function loadSelection(sb,raw,rawQuestion,minimum) {
  const ids=comparisonIds(raw)
  if(ids.length<minimum)return {records:[],state:'choose'}
  const results=await Promise.all(ids.map(id=>getRecord(sb,id)))
  // Never render a stale or partial comparison when eligibility changes.
  if(results.some(r=>r.error))return {records:[],state:'unavailable'}
  if(results.some((r,i)=>!r.data||r.data.public_id!==ids[i]))return {records:[],state:'missing'}
  const question=cleanQuestion(rawQuestion),terms=queryTerms(question)
  // An older three-study link: name the studies so the reader can pick a pair.
  // Nothing is compared, quoted or sent anywhere until they do.
  if(ids.length>MAX_STUDIES)return {question,terms:[],state:'pick',records:results.map(({data:p})=>({
    public_id:p.public_id,title:p.title,title_ar:p.title_ar,year:p.year}))}
  return {question,terms,records:results.map(r=>{
    const p=r.data
    return {public_id:p.public_id,title:p.title,title_ar:p.title_ar,abstract:p.abstract,abstract_ar:p.abstract_ar,
      excerpts:terms.length?['abstract','abstract_ar'].flatMap(field=>{
        const excerpt=passage(p[field],terms)
        return excerpt?[{...excerpt,field}]:[]
      }):[],
      design:designProfile(p),
      year:p.year,document_type:p.document_type,degree_type:p.degree_type,institution:p.institution,unit:p.unit}
  }),state:'ready'}
}
// A comparison needs two studies. A reading plan may start from one.
const loadComparison=(sb,raw,question)=>loadSelection(sb,raw,question,2)
async function loadReadingSources(sb,raw,question){
  if(comparisonIds(raw).length>MAX_STUDIES)return {records:[],state:'choose'}
  return loadSelection(sb,raw,question,1)
}
module.exports={MAX_STUDIES,comparisonIds,loadComparison,loadReadingSources}
