// Card pictures: which drawing or photograph a public study shows.
// Run: node scripts/test-topic-art.js
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { topicArtFor, RULES } = require('../lib/public/topicArt')
const { studyPhotoFor, STUDY_PHOTOS } = require('../lib/public/studyPhotos')

let passed = 0
function check(name, fn) {
  fn()
  passed++
  console.log(`ok     ${name}`)
}

const cases = [
  ['insurance', 'A Comparative Study of Financial Performance Stability in Selected Sudanese Insurance Companies'],
  ['africa-economy', 'Financial Dynamics, Technology, and Sustainability in African Economies'],
  ['industry', 'Designing an Integrated Recovery Ecosystem for Industrial SMEs in Post-Conflict Khartoum State'],
  ['health', 'Prevalence of Malaria among Patients Attending Omdurman Hospital'],
  ['health', 'Health Information Systems in Sudanese Public Health Facilities'],
  ['agriculture', 'Irrigation Water Use Efficiency in Gezira Sorghum Farms'],
  ['environment', 'Water Quality and Pollution along the Blue Nile'],
  ['education', 'Students’ Attitudes towards Online Teaching in Sudanese Universities'],
  ['energy', 'Design of a Solar Powered Pumping Station'],
  ['computing', 'Machine Learning for Intrusion Detection in Computer Networks'],
  ['law', 'The Protection of Human Rights under the Sudanese Constitution'],
  ['finance', 'The Effect of Inflation on Bank Profitability'],
  ['confluence', 'Oral Poetry of the Butana Region'],
]

check('each subject gets its own drawing', () => {
  for (const [topic, title] of cases) assert.equal(topicArtFor({ title }), topic, title)
})

check('Arabic titles are read too', () => {
  const ar = [
    ['insurance', 'دور التأمين التكافلي في الاقتصاد السوداني'],
    ['health', 'انتشار الملاريا بين المرضى بمستشفى أمدرمان'],
    ['agriculture', 'كفاءة الري في مشروع الجزيرة الزراعي'],
    ['environment', 'تلوث مياه النيل الأزرق'],
    ['education', 'اتجاهات الطلاب نحو التعليم الإلكتروني'],
    ['computing', 'استخدام الذكاء الاصطناعي في نظم المعلومات'],
    ['law', 'الحماية القانونية لحقوق الإنسان'],
    ['industry', 'تعافي المنشآت الصغيرة والمتوسطة الصناعية في الخرطوم'],
    ['finance', 'أثر التضخم على أرباح المصارف'],
    ['confluence', 'الشعر الشعبي في البطانة'],
  ]
  for (const [topic, title_ar] of ar) assert.equal(topicArtFor({ title_ar }), topic, title_ar)
})

check('figures of speech do not pick the wrong drawing', () => {
  assert.equal(topicArtFor({ title: 'Financial Health of Listed Companies' }), 'finance')
  assert.equal(topicArtFor({ title: 'The Business Environment and Firm Survival' }), 'confluence')
  assert.equal(topicArtFor({ title: 'Financial Engineering in Islamic Banks' }), 'finance')
  assert.equal(topicArtFor({ title_ar: 'أثر الصحة المالية على أداء الشركات' }), 'finance')
  assert.equal(topicArtFor({ title_ar: 'البيئة الاستثمارية في السودان' }), 'finance')
})

check('every rule has a title in the tests', () => {
  const tested = new Set(cases.map(([t]) => t))
  for (const [topic] of RULES) assert.ok(tested.has(topic), `no test title for ${topic}`)
})

check('a study with no title still gets a drawing', () => {
  assert.equal(topicArtFor(), 'confluence')
  assert.equal(topicArtFor({ title: null, title_ar: null }), 'confluence')
})

check('each chosen photograph has both sizes, a small weight, a credit and a source', () => {
  for (const [id, photo] of Object.entries(STUDY_PHOTOS)) {
    assert.match(id, /^[a-hjkmnp-z2-9]{12}$/, `not a public id: ${id}`)
    for (const [width, limit] of [[720, 60_000], [1200, 130_000]]) {
      const file = path.join(__dirname, '..', 'public', `${photo.file}-${width}.webp`)
      assert.ok(fs.existsSync(file), `missing ${file}`)
      assert.ok(fs.statSync(file).size < limit, `${file} is too heavy for a slow connection`)
    }
    // The link preview reads a JPEG copy (it cannot read WebP).
    const share = path.join(__dirname, '..', 'public', `${photo.file}-share.jpg`)
    assert.ok(fs.existsSync(share), `missing ${share}`)
    assert.ok(fs.statSync(share).size < 150_000, `${share} is too heavy`)
    assert.ok(photo.focus >= 0 && photo.focus <= 1, `${id} needs a focus between 0 and 1`)
    assert.ok(photo.credit.en && photo.credit.ar, `${id} needs a credit in both languages`)
    assert.match(photo.source, /^https:\/\//)
  }
})

check('only a listed study gets a photograph', () => {
  assert.equal(studyPhotoFor({ public_id: 'k2yv2v9p69bn' }).file, '/research-art/khartoum-nile')
  assert.equal(studyPhotoFor({ public_id: 'abcdefghjkmn' }), null)
  assert.equal(studyPhotoFor({ public_id: 'constructor' }), null)
  assert.equal(studyPhotoFor(), null)
})

console.log(`\n${passed} checks passed.`)
