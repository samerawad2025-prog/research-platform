// lib/public/sharePhotos.js
//
// The photograph on each link preview: a real, openly licensed picture of
// Sudan or of research that fits the subject, with its caption and credit
// drawn on it the way a journal figure carries them. No stock photography. The files are assets/share-photos/NAME.jpg (cut by
// scripts/share-art/photos.py); sources and terms of use are also listed in
// docs/card-art.md. Plain CommonJS so it can be tested without Next.js.

const { topicArtFor } = require('./topicArt')

const commons = (file) => `https://commons.wikimedia.org/wiki/File:${file}`
const nasa = (id) => `https://images.nasa.gov/details/${id}`

const PHOTOS = {
  books: { source: commons('Buchregal_18_jh_italien.jpg'), credit: 'Zintosch7, CC BY-SA 4.0', en: 'Bound volumes on a shelf', ar: 'مجلدات على رف' },
  office: { source: commons('Wellcome_Tropical_Research_Laboratories,_Khartoum;_office_us_Wellcome_V0029339.jpg'), credit: 'Wellcome Collection, CC BY 4.0', en: 'A research director’s office, Khartoum, about 1920', ar: 'مكتب مدير معامل الأبحاث، الخرطوم، نحو 1920' },
  catalog: { source: commons('2011_Library_of_Congress_USA_5466194725_card_catalog.jpg'), credit: 'Ted Eytan, CC BY-SA 2.0', en: 'Card catalogue, Library of Congress, 2011', ar: 'فهرس البطاقات، مكتبة الكونغرس، 2011' },
  finance: { source: commons('Sudan_1_pound_1987_reverse.jpg'), credit: 'Bank of Sudan, public domain', en: 'Bank of Sudan on a one-pound note, 1987', ar: 'بنك السودان على ورقة الجنيه، 1987' },
  port: { source: commons('PortSudan_center_harbour.jpg'), credit: 'Bertramz, CC BY 3.0', en: 'Port Sudan harbour, 2008', ar: 'ميناء بورتسودان، 2008' },
  lab: { source: commons('Wellcome_Tropical_Research_Laboratories,_Khartoum;_main_labo_Wellcome_V0029341.jpg'), credit: 'Wellcome Collection, CC BY 4.0', en: 'A research laboratory in Khartoum, about 1920', ar: 'معمل أبحاث في الخرطوم، نحو 1920' },
  fields: { source: commons('Organized_green_crop_basins_under_sunlight_Sudan.jpg'), credit: 'Hosam Badraldin, CC BY-SA 4.0', en: 'Irrigated crop basins, Sudan, 2026', ar: 'أحواض زراعية مروية، السودان، 2026' },
  nile: { source: nasa('iss010e23451'), credit: 'NASA ISS010-E-23451', en: 'The two Niles at Khartoum, 2005', ar: 'ملتقى النيلين في الخرطوم، 2005' },
  dam: { source: commons('Merowedam.jpg'), credit: 'Sudani, public domain', en: 'Merowe Dam, 2008', ar: 'سد مروي، 2008' },
  night: { source: nasa('iss064e004061'), credit: 'NASA ISS064-E-004061', en: 'Khartoum at night from orbit, 2020', ar: 'الخرطوم ليلاً من الفضاء، 2020' },
  classroom: { source: commons('Classroom,_before_and_after,_in_Sudan.jpg'), credit: 'Mohamed Elnourani, CC BY-SA 4.0', en: 'A repaired classroom, Sudan, 2016', ar: 'فصل دراسي بعد الصيانة، السودان، 2016' },
  palace: { source: commons('Sudan_Khartoum_Palace_from_across_Blue_Nile_1936.jpg'), credit: 'Matson Photo Service, public domain', en: 'The Palace from across the Blue Nile, 1936', ar: 'القصر من الضفة الأخرى للنيل الأزرق، 1936' },
  brickyard: { source: commons('BrickMaking-TutiIslandKhartoumSudan_RomanDeckert07022016-02.jpg'), credit: 'Roman Deckert, CC BY-SA 4.0', en: 'Brickworks on Tuti Island, Khartoum, 2016', ar: 'صناعة الطوب في جزيرة توتي، الخرطوم، 2016' },
}
for (const photo of Object.values(PHOTOS)) photo.caption = { en: `${photo.en} · ${photo.credit}`, ar: `${photo.ar} · ${photo.credit}` }

// A study's picture follows its subject (the same rules as the site's cards).
// A subject with no picture of its own, and a title that matches no rule, get
// the shelf of bound volumes, which says only that this is research.
const TOPIC_PHOTO = {
  insurance: 'finance',
  'africa-economy': 'port',
  health: 'lab',
  agriculture: 'fields',
  environment: 'nile',
  education: 'classroom',
  energy: 'dam',
  computing: 'night',
  law: 'palace',
  industry: 'brickyard',
  finance: 'finance',
  confluence: 'books',
}

// The home, submission and library pictures.
const PAGE_PHOTO = { home: 'books', submit: 'office', library: 'catalog' }

function sharePhotoFor(study = {}) {
  return TOPIC_PHOTO[topicArtFor(study)] || 'books'
}

module.exports = { PHOTOS, TOPIC_PHOTO, PAGE_PHOTO, sharePhotoFor }
