// lib/i18nLanding.js
//
// Launch plan day 5: why a researcher would submit, and the live counts, on
// the home page, in English and Arabic. Every reason names something the
// platform does today; nothing promised that is not built or approved.

const EN = {
  whyHeading: 'Why submit your research here',
  whyLead: 'Many Sudanese theses and papers are hard to find outside the library that holds them. A public record here gives yours its own page on the web, with a ready citation.',
  reasons: [
    { heading: 'Be found', text: 'Your work gets its own public page, listed in the catalogue and prepared for Google Scholar and other search engines.' },
    { heading: 'Be cited correctly', text: 'Readers get a ready citation with your names exactly as you confirmed them, and one-click files for Zotero, Mendeley, EndNote and LaTeX.' },
    { heading: 'Stay in control', text: 'You choose what is public: the record and abstract, or the full document too. Copyright stays with its owners, and you can ask to withdraw a record at any time.' },
    { heading: 'Little effort', text: 'Upload a PDF or DOCX. The platform can read the title, authors and abstract for you, or you can type them. You check everything and confirm. Free, with no account.' },
  ],
  aiNote: 'Submitting includes permission for “Ask this study” and reviewed articles, which use only your approved title and abstract. Answers quote your exact words, and you can withdraw the permission later.',
  whoCan: 'Researchers from any institution, and independent researchers, can submit. Public pages currently start with approved University of Khartoum records.',
  statsHeading: 'On the platform now',
  stats: {
    studies: (n) => (n === 1 ? 'public study' : 'public studies'),
    researchers: (n) => (n === 1 ? 'researcher named' : 'researchers named'),
    fullText: (n) => (n === 1 ? 'readable in full' : 'readable in full'),
    years: (one) => (one ? 'year covered' : 'years covered'),
  },
  // When public pages are on: the hero says what the platform is now, a
  // library people can read, not only a place to submit.
  leadPublic: 'Theses and research papers from Sudan, free to search and cite. Authors choose what to share, and the platform team checks each record before it appears. Public pages start with the University of Khartoum.',
  latestHeading: 'Recently added',
  latestAll: (n) => (n === 1 ? 'Browse the public study' : `Browse all ${n} public studies`),
  pictureNote: 'Pictures show each topic. They are not from the studies.',
  // The rest of the path after "Confirm", shown when public pages are on.
  afterConfirm: [
    { heading: 'Team check', text: 'The platform team reviews the record before anything is public. This is an administrative check, not peer review.' },
    { heading: 'Public page', text: 'Once approved, the study gets its own page with its citation and share links, and appears in the platform’s search.' },
  ],
  statsNote: 'Live counts of public records only, the same records anyone can browse. Researchers are counted by name as recorded.',
  departmentsLead: 'Departments and supervisors:',
  departmentsLink: 'see how to help your graduates share their theses.',
  browse: 'Browse the research',
  submit: 'Submit your research',
}

const AR = {
  whyHeading: 'لماذا تقدّم بحثك هنا',
  whyLead: 'يصعب العثور على كثير من الرسائل والأوراق السودانية خارج المكتبة التي تحفظها. يمنح السجل العام هنا بحثك صفحة خاصة على الإنترنت، مع صيغة استشهاد جاهزة.',
  reasons: [
    { heading: 'ليُعثر على بحثك', text: 'يحصل عملك على صفحة عامة خاصة به، مدرجة في الفهرس ومهيأة لـ Google Scholar ومحركات البحث الأخرى.' },
    { heading: 'ليُستشهد به بدقة', text: 'يحصل القرّاء على استشهاد جاهز بأسماء المؤلفين كما أكّدتها، وملفات بنقرة واحدة لبرامج Zotero وMendeley وEndNote وLaTeX.' },
    { heading: 'لتبقى صاحب القرار', text: 'تختار ما يُتاح للعامة: السجل والملخص، أو المستند الكامل أيضاً. تبقى حقوق المؤلف لأصحابها، ويمكنك طلب سحب السجل في أي وقت.' },
    { heading: 'بجهد قليل', text: 'ارفع ملف PDF أو DOCX. يمكن للمنصة أن تقرأ العنوان والمؤلفين والملخص نيابةً عنك، أو تكتبها بنفسك. ثم تراجع كل شيء وتؤكده. مجاناً ومن غير حساب.' },
  ],
  aiNote: 'يشمل التقديم الإذن بميزة «اسأل هذا البحث» وبالمقالات المراجَعة، وتعتمد على العنوان والملخص المعتمدين فقط. تقتبس الإجابات كلماتك بنصها، ويمكنك سحب الإذن لاحقاً.',
  whoCan: 'يمكن للباحثين من أي مؤسسة، وللباحثين المستقلين، تقديم أعمالهم. تبدأ الصفحات العامة حالياً بسجلات جامعة الخرطوم المعتمدة.',
  statsHeading: 'على المنصة الآن',
  stats: {
    studies: (n) => (n === 1 ? 'دراسة عامة' : n === 2 ? 'دراستان عامتان' : n <= 10 ? 'دراسات عامة' : 'دراسة عامة'),
    researchers: (n) => (n === 1 ? 'باحث مذكور' : n === 2 ? 'باحثان مذكوران' : n <= 10 ? 'باحثين مذكورين' : 'باحثاً مذكوراً'),
    fullText: (n) => (n === 1 ? 'متاحة للقراءة كاملة' : n === 2 ? 'متاحتان للقراءة كاملتين' : 'متاحة للقراءة كاملة'),
    years: (one) => (one ? 'السنة المشمولة' : 'السنوات المشمولة'),
  },
  leadPublic: 'رسائل جامعية وأوراق بحثية من السودان، للبحث فيها والاستشهاد بها مجاناً. يختار المؤلفون ما يشاركونه، ويراجع فريق المنصة كل سجل قبل ظهوره. تبدأ الصفحات العامة ببحوث جامعة الخرطوم.',
  latestHeading: 'أُضيفت مؤخراً',
  latestAll: (n) => (n === 1 ? 'تصفّح الدراسة العامة' : n === 2 ? 'تصفّح الدراستين العامتين' : `تصفّح كل الدراسات العامة (${n})`),
  pictureNote: 'الصور تعبّر عن موضوع كل دراسة، وليست مأخوذة منها.',
  afterConfirm: [
    { heading: 'مراجعة الفريق', text: 'يراجع فريق المنصة السجل قبل أن يُتاح أي شيء للعامة. هذه مراجعة إدارية وليست تحكيماً علمياً.' },
    { heading: 'الصفحة العامة', text: 'بعد الموافقة تحصل الدراسة على صفحة خاصة بها فيها صيغة الاستشهاد وروابط المشاركة، وتظهر في البحث داخل المنصة.' },
  ],
  statsNote: 'أعداد حية للسجلات العامة فقط، وهي السجلات نفسها التي يمكن لأي شخص تصفحها. يُعدّ الباحثون بأسمائهم كما سُجّلت.',
  departmentsLead: 'للأقسام والمشرفين:',
  departmentsLink: 'تعرّفوا كيف تساعدون خريجيكم على مشاركة رسائلهم.',
  browse: 'تصفّح البحوث',
  submit: 'قدّم بحثك',
}

module.exports = { LANDING_MESSAGES: { en: EN, ar: AR } }
