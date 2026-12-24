// lib/public/topicArt.js
//
// Which drawing a study shows on its card when it has no chosen photograph
// (studyPhotos.js). A plain rule over words in the title, in either
// language: free, immediate, and the same answer every time. No AI call.
// A title that matches no rule gets the confluence drawing, which claims
// nothing about the subject.
// Order matters: the narrower subject comes first.
// Plain CommonJS so it can be tested without Next.js.

// Phrases whose words would otherwise match a subject they are not about:
// "financial health" is not medicine, "business environment" is not the
// natural one, "financial engineering" is not engineering. The ambiguous
// word is dropped and the rest stays.
const FIGURES_OF_SPEECH = [
  [/\b(financial|business|investment|economic|work|regulatory) (health|environment|engineering)\b/gi, '$1'],
  [/(الصحة|السلامة|الهندسة) المالية/g, 'المالية'],
  [/البيئة (الاستثمارية|التنظيمية|المصرفية)/g, '$1'],
  [/بيئة (الأعمال|العمل|الاستثمار)/g, '$1'],
]

const RULES = [
  ['insurance', /insur|takaful|تأمين|التكافل/i],
  ['africa-economy', /(?=.*(africa|أفريقي|إفريقي|افريقي))(?=.*(financ|econom|bank|مالي|اقتصاد|مصرف))/i],
  ['health', /\b(health ?care|medical|medicine|clinic(al)?|hospitals?|diseases?|patients?|nursing|pharmac\w*|malaria|cholera|epidemi\w*|diabet\w*|cancer|vaccin\w*|public health|health (service|sector|system|facilit|worker)\w*)\b|الصحة|الصحية|طبي|الطبية|مستشفى|المستشفيات|أمراض|الأمراض|المرضى|التمريض|صيدل|ملاريا|اللقاح/i],
  ['agriculture', /\b(agricultur\w*|farm(s|ers?|ing)?|crops?|irrigat\w*|sorghum|sesame|gum arabic|livestock|veterinar\w*|food security)\b|زراع|محاصيل|(^|\s)(و|ل|ب)?الري(\s|$)|الثروة الحيوانية|الأمن الغذائي|الصمغ العربي|بيطر/i],
  ['environment', /\b(water|drought|desertification|climate|pollut\w*|floods?|ecolog\w*|environmental (impact|pollution|protection|management|degradation|sustainability|accounting|law)|the environment)\b|المياه|مياه|التصحر|الجفاف|المناخ|البيئة|البيئي|التلوث|الفيضان/i],
  ['education', /\b(education\w*|teach(ers?|ing)|curricul\w*|students?|pupils?|schools|learning (outcome|method|style)s?|higher education)\b|التعليم|تعليم|الطلاب|الطلبة|المدارس|المناهج|التربوي/i],
  ['energy', /\b(energy|solar|electric\w*|renewable\w*|engineering|concrete|bridges?|construction (materials?|projects?|industry)|civil works)\b|الطاقة|الكهرباء|الشمسية|هندس|الخرسانة|التشييد/i],
  ['computing', /\b(software|artificial intelligence|machine learning|algorithms?|databases?|cyber\w*|network security|information (systems?|technology)|e-?government|digital transformation|blockchain|cryptocurrenc\w*)\b|البرمجيات|الذكاء الاصطناعي|الحاسوب|تقنية المعلومات|تكنولوجيا المعلومات|نظم المعلومات|التحول الرقمي|الأمن السيبراني|سلسلة الكتل|العملات المشفرة/i],
  ['law', /\b(laws?|legal|constitution\w*|judicia\w*|courts?|legislat\w*|human rights|governance|corruption)\b|القانون|قانوني|الدستور|القضاء|المحكمة|التشريع|حقوق الإنسان|الحوكمة|الفساد/i],
  ['industry', /\b(industr\w*|manufactur\w*|smes?)\b|صناع|المنشآت الصغيرة|المشروعات الصغيرة/i],
  ['finance', /\b(banks?|banking|financ\w*|account(s|ing)|audit\w*|tax(es|ation)?|econom\w*|invest\w*|inflation|exchange rates?|microfinance|zakat|stock (market|exchange))\b|البنك|البنوك|المصرف|المصارف|التمويل|المالي|المالية|المحاسب|المراجعة|الضرائب|الضريب|الاقتصاد|اقتصادي|الاستثمار|التضخم|سعر الصرف|الزكاة/i],
]

function topicArtFor(study = {}) {
  const title = [study.title, study.title_ar].filter(Boolean).join(' ')
  const words = FIGURES_OF_SPEECH.reduce((t, [re, keep]) => t.replace(re, keep), title)
  const hit = RULES.find(([, re]) => re.test(words))
  return hit ? hit[0] : 'confluence'
}

module.exports = { topicArtFor, RULES }
