const { createHash } = require('node:crypto')
const { PUBLIC_ID, isPublicEnabled } = require('../public/server')
const { authenticate } = require('../admin/handlers')
const { clientHash } = require('../public/activity')
const { logFailure } = require('./gemini')
const { numbered } = require('../public/researchDesign')
const { KNOWLEDGE_MESSAGES } = require('../i18nKnowledge')
const { loadArticleInsights } = require('../admin/articleInsights')
const { SECTIONS, composeBody, paragraphKey, numbersIn } = require('../public/articleFormat')

const enabled = (env) => env.RESEARCH_KNOWLEDGE === 'enabled'
const reply = (status, body) => ({ status, body })
function sources(context) {
  return ['abstract', 'abstract_ar'].filter(k => context?.source?.[k]).map(k => ({
    id: k, text: context.source[k], anchor: k === 'abstract' ? 'abstract-en' : 'abstract-ar',
  }))
}
// Normalize each source once per response. NFC preserves meaningful distinctions
// such as superscript units; whitespace differences alone are harmless.
const tidy = (text) => text.normalize('NFC').replace(/\s+/g, ' ').trim()
function evidenceIndex(context) {
  return new Map(sources(context).map(s => [s.id, tidy(s.text)]))
}
// A model retyping a sentence often swaps curly and straight quotation marks, or
// a dash for a hyphen, capitalizes its first letter or closes it with a full
// stop. Those are the same words. Matching runs on a copy folded one character
// for one, so positions line up, and the reader is always shown the source's own
// characters, never the model's retyping.
const fold = (text) => text.replace(/[\u2018\u2019\u201B\u02BC]/g, "'").replace(/[\u201C\u201D]/g, '"').replace(/[\u2010-\u2015\u2212]/g, '-')
const flipFirst = (text) => {
  const c = text[0], other = c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()
  return other.length === 1 ? other + text.slice(1) : text
}
function sourcePassage(claim, index) {
  if (!claim || typeof claim !== 'object' || Array.isArray(claim) ||
      typeof claim.text !== 'string' || !claim.text.trim() || claim.text.length > 3000 ||
      typeof claim.quote !== 'string' || claim.quote.length > 3000) return null
  const text = index.get(claim.source)
  if (!text) return null
  const quote = tidy(claim.quote), unstopped = quote.replace(/[.!?\u061F]+$/, '')
  const haystack = fold(text)
  for (const candidate of [quote, unstopped]) {
    if (candidate.length < 8) continue
    for (const variant of [candidate, flipFirst(candidate)]) {
      const at = haystack.indexOf(fold(variant))
      if (at >= 0) return text.slice(at, at + variant.length)
    }
  }
  return null
}
// A reader's claim names one sentence of the abstract by number, and the page
// shows that sentence as the abstract writes it. Article drafts still quote.
function citedSentence(claim, context) {
  if (!claim || typeof claim !== 'object' || typeof claim.text !== 'string' || !claim.text.trim() || claim.text.length > 3000 ||
      !['abstract', 'abstract_ar'].includes(claim.source) || !Number.isInteger(claim.sentence)) return null
  return numbered(context?.source?.[claim.source])[claim.sentence - 1]?.text || null
}
function validateOutput(output, context, article = false) {
  if (!output || typeof output !== 'object' || Array.isArray(output)) throw new Error('invalid_output')
  const index = evidenceIndex(context)
  // Each claim comes back with the source's own words; one unverifiable claim
  // still rejects the whole answer.
  const verified = (claims, { most = 4, passage = c => sourcePassage(c, index) } = {}) => {
    if (!Array.isArray(claims) || claims.length < 1 || claims.length > most) return null
    const out = claims.map(c => { const quote = passage(c); return quote && { ...c, quote } })
    return out.every(Boolean) ? out : null
  }
  if (article) {
    if (typeof output.headline !== 'string' || !output.headline.trim() || output.headline.length > 250 ||
        typeof output.headline_ar !== 'string' || !output.headline_ar.trim() || output.headline_ar.length > 250) throw new Error('invalid_output')
    // An article in sections holds more paragraphs than a plain one or an answer.
    const article_ = claims => {
      const sectioned = Array.isArray(claims) && claims.some(c => c?.section !== undefined)
      const out = verified(claims, { most: sectioned ? 9 : 4 })
      if (!out || !sectioned) return out
      const once = name => out.filter(c => c.section === name).length <= 1
      return out.every(c => c.section === 'standfirst' || SECTIONS.includes(c.section)) && once('standfirst') && once('takeaway') ? out : null
    }
    const en = article_(output.en), ar = article_(output.ar)
    if (!en || !ar) throw new Error('invalid_evidence')
    const figure = keyFigure(output.figure, index)
    const body_en = composeBody(en, figure && { value: figure.value, caption: figure.caption }, 'en')
    const body_ar = composeBody(ar, figure && { value: figure.value, caption: figure.caption_ar }, 'ar')
    const backing = claims => claims.map(({ source, quote, text }) => ({ source, quote, key: paragraphKey(text) }))
    return { headline: output.headline, headline_ar: output.headline_ar, body_en, body_ar,
      evidence: { en: backing(en), ar: backing(ar) }, is_ai_generated: true }
  }
  if (typeof output.insufficient !== 'boolean' || !Array.isArray(output.claims)) throw new Error('invalid_output')
  if (output.insufficient) {
    if (output.claims.length !== 0) throw new Error('invalid_output')
    return { insufficient: true, claims: [] }
  }
  const claims = verified(output.claims, { passage: c => citedSentence(c, context) })
  if (!claims) throw Object.assign(new Error('invalid_evidence'), { detail: 'sentence_not_found' })
  return { insufficient: false, claims: claims.map(({ text, source, quote }) => ({ text, source, quote })) }
}
// The key figure is shown large, so it is kept only when every number in it is
// in the sentence it quotes. Without that it is left out, not corrected.
function keyFigure(figure, index) {
  const short = (v, n) => typeof v === 'string' && !!v.trim() && v.trim().length <= n
  if (!figure || !short(figure.value, 16) || !short(figure.caption, 200) || !short(figure.caption_ar, 200)) return null
  const quote = sourcePassage({ ...figure, text: figure.value }, index)
  if (!quote) return null
  const stated = new Set(numbersIn(quote)), used = numbersIn(figure.value)
  return used.length && used.every(n => stated.has(n)) ? { value: figure.value.trim(), caption: figure.caption.trim(), caption_ar: figure.caption_ar.trim() } : null
}
async function rpc(sb, name, args) {
  const r = await sb.rpc(name, args)
  if (r.error) {
    const code = /admin:(forbidden|not_found|conflict|invalid_input)/.exec(r.error.message || '')?.[1]
    const err = new Error(code || 'unavailable')
    err.status = { forbidden: 403, not_found: 404, conflict: 409, invalid_input: 400 }[code] || 503
    throw err
  }
  return r.data
}
async function limited(sb, key, limit, seconds, reason = 'rate_limit') {
  if (await rpc(sb, 'consume_submission_rate_limit', { p_key: key, p_limit: limit, p_window_seconds: seconds }) !== true) {
    const e = new Error(reason); e.status = 429; throw e
  }
}
// Answers to the suggested questions only, so a repeat is instant and spends
// none of the free daily allowance. Nothing a reader typed is ever kept. The
// key holds the abstract's hash, and the permission check runs before every
// lookup. The route passes a cache shared by all server instances; this one,
// in memory, is the default.
const PRESET_MAX = 200
const presetAnswers = new Map()
async function keepInMemory(key, produce) {
  if (presetAnswers.has(key)) return presetAnswers.get(key)
  const answer = await produce()
  if (presetAnswers.size >= PRESET_MAX) presetAnswers.delete(presetAnswers.keys().next().value)
  presetAnswers.set(key, answer)
  return answer
}
function safeBody(body, allowed) {
  return body && typeof body === 'object' && !Array.isArray(body) && Object.keys(body).every(k => allowed.includes(k))
}
async function handleKnowledge({ body, supabase: sb, env = process.env, headers, clientKey, generate, keep = keepInMemory }) {
  if (!enabled(env)) return reply(404, { reason: 'not_available' })
  if (!safeBody(body, ['action','token','language','granted','hash','publicId','question']) || !['en','ar'].includes(body.language)) return reply(400, { reason: 'invalid_request' })
  if (!sb) return reply(503, { reason: 'unavailable' })
  try {
    const key = clientHash(env, clientKey, headers).slice(0, 32)
    await limited(sb, 'knowledge-request:' + key, 60, 600)
    if (body.action === 'notice') {
      if (!safeBody(body, ['action','language'])) return reply(400, { reason:'invalid_request' })
      const { data, error } = await sb.from('knowledge_notices').select('version,text_en,text_ar').eq('version','knowledge-v1-2026-10-21').maybeSingle()
      const text = data?.[body.language === 'ar' ? 'text_ar' : 'text_en']
      if (error || typeof text !== 'string' || !text) return reply(503, { reason:'unavailable' })
      return reply(200, { version:data.version, text, hash:createHash('sha256').update(text).digest('hex') })
    }
    if (body.action === 'permission') {
      if (typeof body.token !== 'string' || !/^[0-9a-f]{64}$/.test(body.token) ||
          (body.granted !== undefined && typeof body.granted !== 'boolean') ||
          (body.granted !== undefined && !/^[0-9a-f]{64}$/.test(body.hash || ''))) return reply(400, { reason: 'invalid_request' })
      const result = await rpc(sb, 'knowledge_permission', {
        p_token_hash: createHash('sha256').update(body.token).digest('hex'), p_language: body.language,
        p_granted: body.granted ?? null, p_notice_hash: body.hash ?? null,
      })
      return reply(200, result)
    }
    if (!isPublicEnabled(env) || !PUBLIC_ID.test(body.publicId || '')) return reply(404, { reason: 'not_available' })
    if (!['source','ask'].includes(body.action)) return reply(400, { reason: 'invalid_request' })
    const context = await rpc(sb, 'knowledge_source', { p_public_id: body.publicId })
    if (!context) return reply(404, { reason: 'not_available' })
    if (body.action === 'source') return reply(200, { available: true, scope: 'abstract', sources: sources(context).map(({ id, anchor }) => ({ id, anchor })), article: await rpc(sb, 'knowledge_article', { p_public_id: body.publicId }) })
    if (typeof body.question !== 'string' || body.question.trim().length < 3 || body.question.length > 600) return reply(400, { reason: 'invalid_request' })
    const question = body.question.trim()
    const preset = KNOWLEDGE_MESSAGES[body.language].presets.includes(question)
    const produce = async () => {
      await limited(sb, 'knowledge-ai-client:' + key, 10, 86400, 'daily_limit')
      // Shared cap protects the existing submission extraction quota.
      await limited(sb, 'knowledge-ai-global', 50, 86400, 'site_limit')
      const output = await generate({ context, question, language: body.language, article: false, env })
      const answer = validateOutput(output, context)
      const fresh = await rpc(sb, 'knowledge_source', { p_public_id: body.publicId })
      if (!fresh || fresh.hash !== context.hash) { const e = new Error('source_changed'); e.status = 409; throw e }
      return answer
    }
    const answer = preset ? await keep([body.publicId, context.hash, body.language, question].join('|'), produce) : await produce()
    return reply(200, { ...answer, scope: 'abstract', sources: sources(context).map(({ id, anchor }) => ({ id, anchor })) })
  } catch (err) {
    if (!err.status || err.status === 503) logFailure('knowledge_reader', err)
    // The reader is told apart: an answer we could not back with a quotation,
    // a used-up allowance and a service that is down need different next steps.
    const reason = ['invalid_evidence','invalid_output','provider_invalid_json','incomplete'].includes(err.message) ? 'no_support'
      : ['rate_limit','daily_limit','site_limit','forbidden','not_found','conflict','source_changed'].includes(err.message) ? err.message : 'unavailable'
    return reply(err.status || 503, { reason })
  }
}

// Called only after knowledge_admin has verified administrator role and paper access.
// These diagnostics do not grant permission and never enable generation.
async function articleReadiness(sb,paperId) {
  try {
    const [record,permission]=await Promise.all([
      sb.from('public_records').select('public_id').eq('paper_id',paperId).maybeSingle(),
      sb.from('knowledge_permissions').select('granted').eq('paper_id',paperId).order('id',{ascending:false}).limit(1).maybeSingle(),
    ])
    if(record.error||permission.error)throw Error('unavailable')
    const publicPaper=record.data?.public_id?await rpc(sb,'public_record',{p_public_id:record.data.public_id}):null
    const reasons=[]
    if(!publicPaper)reasons.push('not_public')
    if(permission.data?.granted!==true)reasons.push(permission.data?.granted===false?'permission_withdrawn':'permission_missing')
    if(publicPaper && !publicPaper.abstract && !publicPaper.abstract_ar)reasons.push('abstract_missing')
    // Concurrent eligibility changes or unrecognized states must remain unavailable.
    return {reasons:reasons.length?reasons:['unavailable']}
  } catch { return {reasons:['unavailable']} }
}

function articleFailure(err, stage) {
  if (['forbidden','not_found','conflict','rate_limit'].includes(err.message)) return err.message
  if (stage === 'validate') return 'invalid_evidence'
  if (stage === 'save') return 'draft_save_failed'
  if (stage === 'generate') return err.name === 'AbortError' ? 'generation_timeout' : ['incomplete','provider_request_invalid','provider_access_denied','provider_model_unavailable','provider_invalid_json'].includes(err.message) ? err.message : 'provider_unavailable'
  return 'unavailable'
}
async function handleKnowledgeAdmin({ body, token, supabase: sb, env = process.env, generate, getUser }) {
  if (!enabled(env) || env.ADMIN_REVIEW !== 'enabled') return reply(404, { reason: 'not_available' })
  if (!sb) return reply(503, { reason: 'unavailable' })
  const actor = await authenticate(token, getUser || ((t) => sb.auth.getUser(t)))
  if (!actor) return reply(401, { reason: 'unauthenticated' })
  if (!safeBody(body,['action','paperId','hash','content','versionId','reviewed']) || !/^[0-9a-f-]{36}$/.test(body.paperId || '')) return reply(400, { reason: 'invalid_request' })
  let stage = 'load'
  try {
    const state = await rpc(sb, 'knowledge_admin', { p_actor: actor, p_paper: body.paperId })
    if (body.action === 'load') return reply(200, {...state,readiness:state.source?{reasons:[]}:await articleReadiness(sb,body.paperId)})
    if (body.action === 'unpublish') return reply(200, await rpc(sb,'knowledge_publish',{p_actor:actor,p_paper:body.paperId,p_version:null,p_publish:false}))
    if (!state.source) return reply(409, { reason: 'permission_or_publication_required' })
    if (body.action === 'publish') {
      if (body.reviewed !== true || body.versionId !== state.draft?.id) return reply(400,{reason:'review_required'})
      return reply(200,await rpc(sb,'knowledge_publish',{p_actor:actor,p_paper:body.paperId,p_version:body.versionId,p_publish:true}))
    }
    let content
    if (body.action === 'generate') {
      await limited(sb, 'knowledge-article:' + actor, 5, 86400)
      await limited(sb, 'knowledge-ai-global', 50, 86400)
      // What reader feedback says to do differently; drafting goes ahead without it.
      let guidance = []
      try { guidance = (await loadArticleInsights(sb)).guidance } catch { guidance = [] }
      stage = 'generate'
      const output = await generate({ context:state.source, article:true, language:'en', guidance, env })
      stage = 'validate'
      content = validateOutput(output, state.source, true)
    } else if (body.action === 'save') {
      if (body.hash !== state.source.hash || !safeBody(body.content,['headline','headline_ar','body_en','body_ar'])) return reply(409,{reason:'source_changed'})
      for (const k of ['headline','headline_ar','body_en','body_ar']) if (typeof body.content[k] !== 'string' || !body.content[k].trim() || body.content[k].length > (k.startsWith('headline') ? 250 : 12000)) return reply(400,{reason:'invalid_request'})
      content = { ...body.content, is_ai_generated:false, evidence:state.draft?.source_evidence || null }
    } else return reply(400,{reason:'invalid_request'})
    stage = 'save'
    return reply(200,await rpc(sb,'knowledge_save_draft',{p_actor:actor,p_paper:body.paperId,p_hash:state.source.hash,p_content:content}))
  } catch(err) { if (!err.status || err.status === 503) logFailure('knowledge_article', err); return reply(err.status || 503,{reason:articleFailure(err, stage)}) }
}
module.exports = { rpc, limited, safeBody, enabled, sources, validateOutput, handleKnowledge, handleKnowledgeAdmin }
