// lib/i18nDepartments.js
//
// "For departments and supervisors" (/departments): how a department, a
// supervisor or a graduate-studies office can help a cohort's completed
// theses and papers become public here, with each author's permission.
// Limited to what the platform does today (same rules as lib/i18nAbout.js):
// no agreement, partnership or endorsement is implied, the review is
// administrative, and no step bypasses an author's own choice.

const { DATA_MESSAGES } = require('./i18nData')

const EN = {
  footerLink: 'For departments',
  title: 'For departments and supervisors',
  description: 'How departments and supervisors can help finished theses become public and citable, at no cost and with each author’s permission.',
  lead: 'Many good theses are read by a committee and then shelved. Departments and supervisors can help finished work become findable and citable here, at no cost and with each author’s permission.',
  getsTitle: 'What the department and its graduates get',
  gets: [
    'A public page for each approved study, with its title, authors, supervisor, abstract and citation, on a site that works in English and Arabic.',
    'Studies that can be found in the platform’s search, by subject words, year, degree and type, and that are prepared for Google Scholar.',
    'Ready citations and reference-manager files, a printable deposit record for each author, and catalogue downloads for anyone mapping the department’s research.',
  ],
  stepsTitle: 'Running a deposit drive, step by step',
  steps: [
    'Choose which completed work to invite, for example last year’s master’s theses, and check your university’s rules on sharing full theses. Where in doubt, authors can share the abstract only.',
    'Invite the graduates: send them the submission page link in your groups or by email, with a short note on why it helps. For a notice board, print the one-page call for research.',
    'Each graduate submits their own final file. The platform can fill in the details, the graduate checks every one, chooses the abstract only or the full paper, and confirms.',
    'A supervisor or staff member may submit for a graduate only with that author’s permission, and should name every author exactly as in the work.',
    'The platform team reviews every record before it is public. This is an administrative check, not peer review.',
  ],
  permissionTitle: 'Authors stay in charge',
  permission: [
    'Nothing is published without review, and no one can choose for an author to share the full text.',
    'Authors keep their copyright and can ask for a record to be withdrawn at any time.',
    'Using artificial intelligence to fill in the details is optional: the person submitting can type the details instead, so the file is not sent to Gemini.',
    'Submitting includes permission for “Ask this study” and reviewed articles, which authors can withdraw later.',
  ],
  helpTitle: 'Helpful, not required',
  help: 'If the department sends us its official name in English and Arabic, records from it can use one consistent name. There is no form to sign and no fee.',
  meansTitle: 'What this is not',
  means: DATA_MESSAGES.en.notEndorsed,
  contactTitle: 'Questions',
  contact: 'For a question about a deposit drive, or to send the department’s official name, contact the platform team:',
  submit: 'Submit research',
  flyer: 'Print the call for research',
  whatsapp: 'WhatsApp',
  about: 'About the platform',
}

const AR = {
  footerLink: 'للأقسام الأكاديمية',
  title: 'للأقسام الأكاديمية والمشرفين',
  description: 'كيف يمكن للأقسام والمشرفين المساعدة على إتاحة الرسائل المكتملة والاستشهاد بها، دون تكلفة وبإذن كل مؤلف.',
  lead: 'كثير من الرسائل الجيدة تقرؤها لجنة ثم تُحفظ على الرف. يمكن للأقسام والمشرفين المساعدة على أن تصبح الأعمال المكتملة سهلة الوصول والاستشهاد هنا، دون تكلفة وبإذن كل مؤلف.',
  getsTitle: 'ما يحصل عليه القسم وخريجوه',
  gets: [
    'صفحة عامة لكل دراسة معتمدة، فيها العنوان والمؤلفون والمشرف والملخص وصيغة الاستشهاد، على موقع يعمل بالعربية والإنجليزية.',
    'دراسات يمكن العثور عليها في بحث المنصة بكلمات الموضوع والسنة والدرجة والنوع، ومهيأة لـ Google Scholar.',
    'صيغ استشهاد جاهزة وملفات لبرامج إدارة المراجع، وسجل إيداع قابل للطباعة لكل مؤلف، وملفات الفهرس القابلة للتنزيل لمن يرصد بحوث القسم.',
  ],
  stepsTitle: 'حملة إيداع، خطوة بخطوة',
  steps: [
    'حدّدوا الأعمال المكتملة التي تودون دعوة أصحابها، مثل رسائل الماجستير للعام الماضي، وراجعوا لوائح جامعتكم بشأن مشاركة الرسائل كاملة. وعند الشك، يمكن للمؤلفين مشاركة الملخص فقط.',
    'ادعوا الخريجين: أرسلوا لهم رابط صفحة التقديم في مجموعاتكم أو بالبريد الإلكتروني، مع كلمة قصيرة عن فائدته. وللوحة الإعلانات، اطبعوا الدعوة لتقديم البحوث في صفحة واحدة.',
    'يقدّم كل خريج ملفه النهائي بنفسه. يمكن للمنصة تعبئة البيانات، ويراجعها الخريج كلها، ويختار مشاركة الملخص فقط أو البحث كاملاً، ثم يؤكد.',
    'لا يجوز لمشرف أو موظف أن يقدّم عن خريج إلا بإذن ذلك المؤلف، وعليه أن يذكر جميع المؤلفين كما وردت أسماؤهم في العمل تماماً.',
    'يراجع فريق المنصة كل سجل قبل أن يُتاح للعامة. هذه مراجعة إدارية وليست تحكيماً علمياً.',
  ],
  permissionTitle: 'القرار للمؤلفين',
  permission: [
    'لا يُنشر شيء من غير مراجعة، ولا يملك أحد أن يختار عن المؤلف مشاركة النص الكامل.',
    'يحتفظ المؤلفون بحقوقهم، ويمكنهم طلب سحب السجل في أي وقت.',
    'استخدام الذكاء الاصطناعي لملء البيانات اختياري: يمكن لمن يقدّم البحث أن يكتب البيانات بنفسه، فلا يُرسل الملف إلى Gemini.',
    'يشمل التقديم الإذن بميزة «اسأل هذا البحث» وبالمقالات المراجَعة، ويمكن للمؤلفين سحبه لاحقاً.',
  ],
  helpTitle: 'مفيد وليس شرطاً',
  help: 'إذا أرسل القسم اسمه الرسمي بالعربية والإنجليزية، يمكن أن تحمل السجلات الواردة منه اسماً موحداً. لا يوجد نموذج للتوقيع ولا رسوم.',
  meansTitle: 'ما لا تعنيه المشاركة',
  means: DATA_MESSAGES.ar.notEndorsed,
  contactTitle: 'للاستفسار',
  contact: 'لأي سؤال عن حملة إيداع، أو لإرسال الاسم الرسمي للقسم، تواصلوا مع فريق المنصة:',
  submit: 'قدّم بحثاً',
  flyer: 'اطبع الدعوة لتقديم البحوث',
  whatsapp: 'واتساب',
  about: 'عن المنصة',
}

module.exports = { DEPARTMENTS_MESSAGES: { en: EN, ar: AR } }
