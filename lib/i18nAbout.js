// lib/i18nAbout.js
//
// English and Arabic wording for "About the platform" (/about): what the
// platform is for, how a study becomes public, how AI is used and its
// limits, and what appearing here does and does not mean. Built from the
// founding brief (docs/vision.md) and limited to what is running now:
// nothing here may promise a feature that is not live.

const EN = {
  footerLink: 'About the platform',
  title: 'About the platform',
  lead: 'The Sudanese Academic Research Platform is a free, bilingual home for research from Sudan: theses, dissertations and papers that would otherwise stay in personal files and department archives. Each study gets a permanent public page, so it can be found, credited and cited.',
  whyTitle: 'Why it exists',
  why: [
    'Students and graduates in Sudan produce real findings about Sudanese businesses, institutions, communities and markets. After graduation, most of that work becomes hard to find, and conflict and displacement have put paper archives at further risk.',
    'Knowledge should build on knowledge. When earlier studies are easy to find and read, later researchers can extend, test or replicate them instead of starting again.',
  ],
  howTitle: 'How a study becomes public',
  how: [
    'An author, a co-author, or someone with the authors’ permission submits the file.',
    'They check and correct every detail, and choose whether to share the abstract only or the full paper as well.',
    'The platform team reviews the record. This is an administrative check, not peer review. Nothing is public before it.',
    'Once approved, the study has its own page with a citation and share links, appears in search and in the data downloads, and is prepared for Google Scholar.',
    'Authors keep their copyright and can ask for a study to be withdrawn.',
  ],
  whoTitle: 'Who can submit',
  who: 'Anyone can submit work from any institution, at no cost. Public pages start with approved records from the University of Khartoum; other institutions follow one at a time.',
  aiTitle: 'How AI is used, and its limits',
  ai: [
    'When submitting, Google’s Gemini can suggest a study’s details from its file. The person submitting checks every detail, or can type the details instead so the file is not sent.',
    'Explanations and comparisons use only studies whose authors allowed it, and only the approved title and abstract. They quote the abstract so you can check them yourself.',
    'Our rule for every AI feature: no invented numbers, findings or sources; stated limitations kept; interpretation kept apart from what a study found; and anything missing is said to be missing.',
  ],
  meansTitle: 'What appearing here means',
  means: 'Appearing here is not peer review, institutional accreditation or certification of originality, and naming a university does not mean it endorses this work or the platform.',
  costTitle: 'Free, with no account',
  cost: 'The platform is free for researchers, readers and universities, with no account and no advertising. It is run on a very small budget by its founder and volunteers.',
  contactTitle: 'Get in touch',
  contact: 'Questions, corrections, or a department that would like to add its research:',
  emailLabel: 'Email:',
  whatsappLabel: 'WhatsApp:',
  submit: 'Submit your research',
  browse: 'Browse research',
  data: 'Use this data',
}

const AR = {
  footerLink: 'عن المنصة',
  title: 'عن المنصة',
  lead: 'المنصة السودانية للبحث الأكاديمي بيت مجاني ثنائي اللغة للبحوث القادمة من السودان: رسائل جامعية وأطروحات وأوراق بحثية كانت ستبقى في الملفات الشخصية وأرشيفات الأقسام. لكل دراسة صفحة عامة دائمة، لتُكتشف ويُنسب الفضل لأصحابها ويُستشهد بها.',
  whyTitle: 'لماذا وُجدت',
  why: [
    'ينتج الطلاب والخريجون في السودان نتائج حقيقية عن الشركات والمؤسسات والمجتمعات والأسواق السودانية. وبعد التخرج يصعب الوصول إلى معظم هذه الأعمال، وقد زاد النزاع والنزوح من الخطر على الأرشيفات الورقية.',
    'المعرفة تُبنى على المعرفة. فحين يسهل العثور على الدراسات السابقة وقراءتها، يستطيع الباحثون اللاحقون توسيعها أو اختبارها أو تكرارها بدلاً من البدء من الصفر.',
  ],
  howTitle: 'كيف تصبح الدراسة عامة',
  how: [
    'يقدّم الملفَ المؤلفُ أو أحد المؤلفين المشاركين أو شخص لديه إذن من المؤلفين.',
    'يراجع كل بيان ويصححه، ويختار مشاركة الملخص فقط أو البحث كاملاً معه.',
    'يراجع فريق المنصة السجل. وهي مراجعة إدارية وليست تحكيماً علمياً، ولا يُنشر شيء قبلها.',
    'بعد الموافقة تصبح للدراسة صفحة خاصة بها فيها صيغة الاستشهاد وروابط المشاركة، وتظهر في البحث وفي ملفات البيانات القابلة للتنزيل، وتُهيّأ لفهرسة Google Scholar.',
    'يحتفظ المؤلفون بحقوقهم، ويمكنهم طلب سحب الدراسة.',
  ],
  whoTitle: 'من يمكنه التقديم',
  who: 'يمكن لأي شخص تقديم عمل من أي مؤسسة، دون أي رسوم. تبدأ الصفحات العامة بالسجلات المعتمدة من جامعة الخرطوم، وتليها المؤسسات الأخرى واحدة بعد أخرى.',
  aiTitle: 'كيف نستخدم الذكاء الاصطناعي، وحدوده',
  ai: [
    'عند التقديم، يمكن أن يقترح Gemini من Google بيانات الدراسة من ملفها. ويراجع مقدّم البحث كل بيان، أو يكتب البيانات بنفسه فلا يُرسل الملف.',
    'لا تستخدم الشروحات والمقارنات إلا الدراسات التي سمح مؤلفوها بذلك، ولا تعتمد إلا على العنوان والملخص المعتمدين. وتقتبس من الملخص لتتحقق منها بنفسك.',
    'قاعدتنا في كل ميزة ذكاء اصطناعي: لا أرقام ولا نتائج ولا مصادر مختلقة؛ وتبقى الحدود التي ذكرها الباحثون؛ ويُفصل التفسير عمّا توصلت إليه الدراسة؛ وما لم يُذكر يُقال إنه غير مذكور.',
  ],
  meansTitle: 'ماذا يعني الإدراج هنا',
  means: 'لا يُعد إدراج البحث هنا تحكيماً علمياً، أو اعتماداً مؤسسياً، أو شهادة بأصالته، ولا يعني ذكر جامعة أنها تعتمد هذا العمل أو المنصة.',
  costTitle: 'مجاناً ومن غير حساب',
  cost: 'المنصة مجانية للباحثين والقراء والجامعات، من غير حساب ومن غير إعلانات. ويديرها مؤسسها ومتطوعون بميزانية صغيرة جداً.',
  contactTitle: 'تواصل معنا',
  contact: 'لديك سؤال أو تصحيح، أو قسم يرغب في إضافة بحوثه؟',
  emailLabel: 'البريد الإلكتروني:',
  whatsappLabel: 'واتساب:',
  submit: 'قدّم بحثك',
  browse: 'تصفّح البحوث',
  data: 'استخدم هذه البيانات',
}

module.exports = { ABOUT_MESSAGES: { en: EN, ar: AR } }
