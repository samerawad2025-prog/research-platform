// Card pictures: which drawing or photograph a public study shows.
// Run: node scripts/test-topic-art.js
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { topicArtFor, RULES } = require('../lib/public/topicArt')
const { studyPhotoFor, STUDY_PHOTOS } = require('../lib/public/studyPhotos')
const { PHOTOS, TOPIC_PHOTO, PAGE_PHOTO, sharePhotoFor } = require('../lib/public/sharePhotos')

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

check('every subject and page has a link preview photograph with a caption in both languages', () => {
  for (const topic of [...RULES.map(([t]) => t), 'confluence']) assert.ok(PHOTOS[TOPIC_PHOTO[topic]], `no preview photograph for ${topic}`)
  for (const name of Object.values(PAGE_PHOTO)) assert.ok(PHOTOS[name], name)
  for (const [name, photo] of Object.entries(PHOTOS)) {
    const jpg = fs.readFileSync(path.join(__dirname, '..', 'assets', 'share-photos', `${name}.jpg`))
    assert.deepEqual([jpg[0], jpg[1]], [0xff, 0xd8], `${name} is a JPEG`)
    // The study card draws the file at its own size, so the size is fixed.
    let at = 2
    while (!(jpg[at + 1] >= 0xc0 && jpg[at + 1] <= 0xc2)) at += 2 + jpg.readUInt16BE(at + 2)
    assert.deepEqual([jpg.readUInt16BE(at + 7), jpg.readUInt16BE(at + 5)], [1200, 345], `${name} size`)
    assert.ok(jpg.length < 200_000, `${name} is ${jpg.length} bytes`)
    // Every language states what the picture shows, who made it and on what terms.
    for (const lang of ['en', 'ar']) {
      assert.ok(photo[lang] && photo.caption[lang].startsWith(photo[lang]), `${name} needs a caption in ${lang}`)
      assert.ok(photo.caption[lang].endsWith(photo.credit), `${name} credits its source in ${lang}`)
    }
    // Only public domain, CC0, CC BY, CC BY-SA and NASA's pictures are used.
    assert.match(photo.credit, /^(NASA ISS\d{3}-E-\d+|.+, (CC0|CC BY(-SA)? \d\.\d|public domain))$/, `${name} licence`)
    assert.match(photo.source, /^https:\/\/(commons\.wikimedia\.org\/wiki\/File:|images\.nasa\.gov\/details\/)[^\s]+$/, `${name} source`)
  }
})

check('a study’s preview photograph follows its subject, or shows the bookshelf', () => {
  assert.equal(sharePhotoFor({ title: 'Irrigation Water Use Efficiency in Gezira Sorghum Farms' }), 'fields')
  assert.equal(sharePhotoFor({ title: 'Financial Dynamics, Technology, and Sustainability in African Economies' }), 'port')
  assert.equal(sharePhotoFor({ title: 'Designing an Integrated Recovery Ecosystem for Industrial SMEs in Khartoum' }), 'brickyard')
  assert.equal(sharePhotoFor({ title: 'Malaria Case Management in Rural Clinics' }), 'lab')
  assert.equal(sharePhotoFor({ title: 'Customers in Banking Services' }), 'finance')
  assert.equal(sharePhotoFor({ title: 'Software Defect Prediction Using Machine Learning' }), 'night')
  assert.equal(sharePhotoFor({ title: 'Teaching Methods in Khartoum Secondary Schools' }), 'classroom')
  assert.equal(sharePhotoFor({ title: 'Judicial Review under the Sudanese Constitution' }), 'palace')
  assert.equal(sharePhotoFor({ title: 'Solar Energy Adoption in Omdurman' }), 'dam')
  assert.equal(sharePhotoFor({ title: 'Oral Poetry of the Butana Region' }), 'books')
  assert.equal(sharePhotoFor(), 'books')
})

console.log(`\n${passed} checks passed.`)
