// lib/i18nInvite.js
//
// Wording for inviting researchers to submit: the printable call for
// research (/submit/flyer), the "Share the call" links and the site's link
// previews (pictures, titles and lines of text). The flyer is bilingual on one sheet, so
// it is meant for a notice board or a WhatsApp group whatever the reader's
// language; the page around it follows the interface language.
// Limited to what is running now: nothing here may promise a feature that
// is not live, call the review peer review, or suggest a university's
// endorsement (same rules as lib/i18nAbout.js).

// The sheet itself: the same content in both languages, side by side.
const FLYER = {
  en: {
    platform: 'Sudanese Academic Research Platform',
    kicker: 'Call for research',
    headline: 'Make your thesis or paper easy to find and cite',
    lead: 'A free, bilingual public library of research from Sudan. Submit a completed thesis, dissertation or paper in a few minutes.',
    stepsTitle: 'How it works',
    steps: [
      'Upload the final PDF or Word file.',
      'Check and correct the details the platform fills in, and choose to share the abstract only or the full paper too.',
      'After a review by the platform team, the study gets its own public page with its citation.',
    ],
    whyTitle: 'Why submit',
    why: [
      'Found in the platform’s search and prepared for Google Scholar.',
      'A ready citation and a printable deposit record.',
      'You keep your copyright and can ask to withdraw.',
      'Free, with no account, from any institution.',
    ],
    scan: 'Scan to submit',
    note: 'An independent initiative, not issued or endorsed by any university. The review is an administrative check, not peer review.',
  },
  ar: {
    platform: 'المنصة السودانية للبحث الأكاديمي',
    kicker: 'دعوة لتقديم البحوث',
    headline: 'اجعل رسالتك أو ورقتك البحثية سهلة الوصول والاستشهاد',
    lead: 'مكتبة عامة مجانية ثنائية اللغة للبحوث القادمة من السودان. قدّم رسالة جامعية أو أطروحة أو ورقة بحثية مكتملة في دقائق.',
    stepsTitle: 'الخطوات',
    steps: [
      'ارفع ملف PDF أو Word النهائي.',
      'راجع البيانات التي تملؤها المنصة وصحّحها، واختر مشاركة الملخص فقط أو البحث كاملاً أيضاً.',
      'بعد مراجعة فريق المنصة، تحصل الدراسة على صفحة عامة خاصة بها مع صيغة الاستشهاد بها.',
    ],
    whyTitle: 'لماذا تقدّم بحثك هنا',
    why: [
      'يظهر في بحث المنصة ومهيأ لـ Google Scholar.',
      'صيغة استشهاد جاهزة وسجل إيداع قابل للطباعة.',
      'تحتفظ بحقوقك ويمكنك طلب سحب السجل.',
      'مجاناً، من غير حساب، ومن أي مؤسسة.',
    ],
    scan: 'امسح الرمز لتقديم بحثك',
    note: 'مبادرة مستقلة، لا تصدرها أي جامعة ولا تعتمدها. المراجعة إدارية وليست تحكيماً علمياً.',
  },
}

// The page around the sheet, the "Share the call" row and the About-page
// section, in the interface language.
const EN = {
  pageTitle: 'Call for research: printable flyer',
  heading: 'Call for research',
  intro: 'Print this one-page flyer for a notice board, a department office or a graduation day, or share the call in your groups. It is in Arabic and English on the same sheet.',
  print: 'Print the flyer',
  printHint: 'Fits one A4 page. In the print window, “Save as PDF” keeps a copy you can send.',
  back: 'About the platform',
  qr: 'QR code of the submission page address',
  shareTitle: 'Share the call',
  shareText: 'Call for theses and research papers: the Sudanese Academic Research Platform accepts completed work, free of charge.',
  // WhatsApp reads *bold*; the address follows on its own line.
  whatsappText: '*Call for theses and research papers*\nThe Sudanese Academic Research Platform accepts completed theses and papers. Submission is free and needs no account:',
  inviteTitle: 'Invite a colleague',
  inviteLead: 'Know a classmate or colleague with a finished thesis or paper? Send them the link to submit it.',
  aboutTitle: 'Help us reach researchers',
  aboutBody: 'Know a graduate, a supervisor or a department with completed research? Share the call, or print the flyer for a notice board.',
  flyerLink: 'Print the call for research',
}

const AR = {
  pageTitle: 'دعوة لتقديم البحوث: نشرة للطباعة',
  heading: 'دعوة لتقديم البحوث',
  intro: 'اطبع هذه النشرة ذات الصفحة الواحدة للوحة إعلانات أو مكتب قسم أو يوم تخرج، أو شارك الدعوة في مجموعاتك. فيها العربية والإنجليزية على الورقة نفسها.',
  print: 'اطبع النشرة',
  printHint: 'تُطبع على صفحة A4 واحدة. في نافذة الطباعة، يحفظ خيار «حفظ بتنسيق PDF» نسخة يمكنك إرسالها.',
  back: 'عن المنصة',
  qr: 'رمز QR لعنوان صفحة التقديم',
  shareTitle: 'شارك الدعوة',
  shareText: 'دعوة لتقديم الرسائل الجامعية والأوراق البحثية: تستقبل المنصة السودانية للبحث الأكاديمي الأعمال المكتملة مجاناً.',
  whatsappText: '*دعوة لتقديم الرسائل الجامعية والأوراق البحثية*\nتستقبل المنصة السودانية للبحث الأكاديمي الرسائل والأوراق المكتملة. التقديم مجاني ومن غير حساب:',
  inviteTitle: 'ادعُ زميلاً',
  inviteLead: 'هل تعرف زميلاً لديه رسالة جامعية أو ورقة بحثية مكتملة؟ أرسل إليه رابط التقديم.',
  aboutTitle: 'ساعدنا في الوصول إلى الباحثين',
  aboutBody: 'هل تعرف خريجاً أو مشرفاً أو قسماً لديه بحوث مكتملة؟ شارك الدعوة، أو اطبع النشرة للوحة الإعلانات.',
  flyerLink: 'اطبع الدعوة لتقديم البحوث',
}

// The words drawn on the link preview pictures (public/share/*.jpg, made by
// scripts/share-art/render.cjs). Both languages on one picture, Arabic first.
// They name what the page is, in the plain wording of a library or journal;
// no slogans. `foot` is the small line under a picture's title; where it is
// left out, the platform's two official names are printed there.
const SHARE_CARDS = {
  // The home page, and every page without a picture of its own.
  home: {
    ar: 'المنصة السودانية للبحث الأكاديمي', en: 'Sudanese Academic Research Platform',
    foot: { ar: 'رسائل جامعية وأوراق بحثية من السودان', en: 'Theses and research papers from Sudan' },
  },
  // The submission page, the link authors are invited with.
  submit: { ar: 'تقديم الرسائل الجامعية والأوراق البحثية', en: 'Submit a thesis or research paper' },
  // The library, the link readers and supervisors are sent.
  library: { ar: 'فهرس الرسائل الجامعية والأوراق البحثية', en: 'Catalogue of theses and research papers' },
}

// The preview's title and line of text for those three pages. WhatsApp shows
// the title in up to two lines and about 80 characters of the text. They sit
// right under the picture, so they add to it and do not repeat its words.
const SHARE_META = {
  en: {
    home: { title: 'Search theses and research from Sudan', description: 'Each record comes with its citation. Submission is free, with no account.' },
    submit: { title: 'Free submission, no account needed', description: 'Upload a PDF or Word file and check its details before it is reviewed.' },
    library: { title: 'Find a study and copy its citation', description: 'Theses and papers from Sudan, searchable by title, author or abstract.' },
  },
  ar: {
    home: { title: 'البحث في رسائل وأوراق بحثية من السودان', description: 'لكل سجل صيغة استشهاد جاهزة. تقديم البحوث مجاني ومن غير حساب.' },
    submit: { title: 'التقديم مجاني ومن غير حساب', description: 'ارفع ملف PDF أو Word وراجع بياناته قبل أن يراجعه فريق المنصة.' },
    library: { title: 'ابحث عن دراسة وانسخ صيغة الاستشهاد بها', description: 'رسائل وأوراق من السودان، تبحث فيها بالعنوان أو المؤلف أو الملخص.' },
  },
}

module.exports = { FLYER, INVITE_MESSAGES: { en: EN, ar: AR }, SHARE_CARDS, SHARE_META }
