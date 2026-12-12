// The questions a two-study comparison offers. No AI and no free text: a
// question is offered only when BOTH approved abstracts have a quoted sentence
// for it, so every question shown can be answered from both studies and the
// reader never reaches a question neither study addresses.
//
// The sentences come from the research-design rows (lib/public/researchDesign),
// which quote each abstract verbatim. A reader's own search question, carried
// over from question search, is offered the same way: only when its words
// match a passage in both abstracts.
const {ROWS,designFor}=require('./researchDesign')
function sharedQuestions(records,locale,question=''){
  const topics=[]
  if(question)topics.push({key:'search',items:records.map(p=>(p.excerpts||[]).map(e=>({text:e.text,before:e.before,after:e.after,field:e.field})))})
  for(const key of ROWS)topics.push({key,items:records.map(p=>{
    const d=designFor(p.design,locale)
    return (d?.rows[key]||[]).map(e=>({...e,field:d.field}))
  })})
  const offered=[],skipped=[]
  for(const topic of topics){
    const missing=topic.items.map((list,i)=>list.length?-1:i).filter(i=>i>=0)
    if(records.length===2&&!missing.length)offered.push(topic)
    else skipped.push({key:topic.key,missing})
  }
  return {offered,skipped}
}
module.exports={sharedQuestions}
