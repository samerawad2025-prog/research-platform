// lib/i18nLanding.js
//
// Launch plan day 5: why a researcher would submit, and the live counts, on
// the home page, in English and Arabic. Every reason names something the
// platform does today; nothing promised that is not built or approved.

const EN = {
  whyHeading: 'Why submit your research here',
  whyLead: 'Many Sudanese theses and papers are hard to find outside the library that holds them. A public record here makes yours findable and citable by students and researchers anywhere, in English and Arabic.',
  reasons: [
    { heading: 'Be found', text: 'Your work gets a permanent public page, listed in the catalogue and prepared for Google Scholar and other search engines.' },
    { heading: 'Be cited correctly', text: 'Readers get a ready citation with your names exactly as you confirmed them, and one-click files for Zotero, Mendeley, EndNote and LaTeX.' },
    { heading: 'Stay in control', text: 'You choose what is public: the record and abstract, or the full document too. Copyright stays with you, and you can ask to withdraw a record at any time.' },
    { heading: 'Little effort', text: 'Upload a PDF or DOCX. The platform reads the title, authors and abstract for you; you check them and confirm. Free, with no account.' },
  ],
  aiNote: 'The AI reading assistant is used on your abstract only if you allow it, and its answers quote your exact words.',
  whoCan: 'Submissions are welcome from any institution. Public pages currently start with approved University of Khartoum records, each reviewed before it appears.',
  statsHeading: 'On the platform now',
  stats: {
    studies: (n) => (n === 1 ? 'public study' : 'public studies'),
    researchers: (n) => (n === 1 ? 'researcher named' : 'researchers named'),
    fullText: (n) => (n === 1 ? 'readable in full' : 'readable in full'),
    years: 'years covered',
  },
  statsNote: 'Live counts of public records only, the same records anyone can browse. Researchers are counted by name as recorded.',
  browse: 'Browse the research',
  submit: 'Submit your research',
}

const AR = {
  whyHeading: 'لماذا تقدّم بحثك هنا',
  whyLead: 'يصعب العثور على كثير من الرسائل والأوراق السودانية خارج المكتبة التي تحفظها. يجعل السجل العام هنا بحثك قابلاً للعثور عليه والاستشهاد به من الطلاب والباحثين في أي مكان، بالعربية والإنجليزية.',
  reasons: [
    { heading: 'ليُعثر على بحثك', text: 'يحصل عملك على صفحة عامة دائمة، مدرجة في الفهرس ومهيأة لـ Google Scholar ومحركات البحث الأخرى.' },
    { heading: 'ليُستشهد به بدقة', text: 'يحصل القرّاء على استشهاد جاهز بأسمائكم كما أكدتموها تماماً، وملفات بنقرة واحدة لبرامج Zotero وMendeley وEndNote وLaTeX.' },
    { heading: 'لتبقى صاحب القرار', text: 'تختار ما يُتاح للعامة: السجل والملخص، أو المستند الكامل أيضاً. تبقى حقوق المؤلف لك، ويمكنك طلب سحب السجل في أي وقت.' },
    { heading: 'بجهد قليل', text: 'ارفع ملف PDF أو DOCX. تقرأ المنصة العنوان والمؤلفين والملخص نيابةً عنك، ثم تراجعها وتؤكدها. مجاناً ومن غير حساب.' },
  ],
  aiNote: 'لا يُستخدم مساعد القراءة بالذكاء الاصطناعي على ملخصك إلا بإذنك، وتقتبس إجاباته كلماتك بنصها.',
  whoCan: 'نرحب بالتقديم من أي مؤسسة. تبدأ الصفحات العامة حالياً بسجلات جامعة الخرطوم المعتمدة، ويُراجع كل سجل قبل ظهوره.',
  statsHeading: 'على المنصة الآن',
  stats: {
    studies: (n) => (n === 1 ? 'دراسة عامة' : n === 2 ? 'دراستان عامتان' : n <= 10 ? 'دراسات عامة' : 'دراسة عامة'),
    researchers: (n) => (n === 1 ? 'باحث مذكور' : n === 2 ? 'باحثان مذكوران' : n <= 10 ? 'باحثين مذكورين' : 'باحثاً مذكوراً'),
    fullText: (n) => (n === 1 ? 'متاحة للقراءة كاملة' : n === 2 ? 'متاحتان للقراءة كاملتين' : 'متاحة للقراءة كاملة'),
    years: 'السنوات المشمولة',
  },
  statsNote: 'أعداد حية للسجلات العامة فقط، وهي السجلات نفسها التي يمكن لأي شخص تصفحها. يُعدّ الباحثون بأسمائهم كما سُجّلت.',
  browse: 'تصفّح البحوث',
  submit: 'قدّم بحثك',
}

module.exports = { LANDING_MESSAGES: { en: EN, ar: AR } }
