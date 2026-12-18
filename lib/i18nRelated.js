// Related studies and "what the authors leave open" on a research page.
const RELATED_MESSAGES = {
  en: {
    heading: 'Related public studies',
    lead: 'Other public studies that use some of the same distinctive words in their title or abstract.',
    shared: 'Words in common',
    by: 'By',
    more: (n) => `and ${n} more`,
    note: 'Found by shared words, not by AI. Shared words do not mean the studies agree or are of similar quality.',
    empty: 'No other public study shares enough distinctive words with this one yet.',
    invite: 'Have related research? Submit it',
    browse: 'Browse all research',
    leavesOpen: 'What the authors leave open',
    leavesLead: 'Limitations or further research the abstract states, quoted exactly.',
    leavesNote: 'Picked by common wording for limitations and future work, so a sentence can be missed or misplaced. Read the full abstract above.',
  },
  ar: {
    heading: 'دراسات عامة ذات صلة',
    lead: 'دراسات عامة أخرى تستخدم بعض الكلمات المميزة نفسها في عنوانها أو ملخصها.',
    shared: 'كلمات مشتركة',
    by: 'إعداد',
    more: (n) => (n === 1 ? 'وباحث آخر' : n === 2 ? 'وباحثان آخران' : n <= 10 ? `و${n} باحثين آخرين` : `و${n} باحثاً آخر`),
    note: 'تُقترح هذه الدراسات بناءً على كلمات مشتركة، لا بالذكاء الاصطناعي. ولا تعني الكلمات المشتركة أن الدراسات متفقة أو متقاربة في الجودة.',
    empty: 'لا توجد بعد دراسة عامة أخرى تشترك مع هذه الدراسة في عدد كافٍ من الكلمات المميزة.',
    invite: 'لديك بحث ذو صلة؟ قدّمه',
    browse: 'تصفّح جميع البحوث',
    leavesOpen: 'ما تركه الباحثون مفتوحاً',
    leavesLead: 'حدود الدراسة أو البحوث المستقبلية التي يذكرها الملخص، مقتبسة كما هي.',
    leavesNote: 'تُختار الجمل بحسب العبارات الشائعة في وصف الحدود والبحوث المستقبلية، لذا قد تُغفل جملة أو تُختار جملة غير مناسبة. اقرأ الملخص كاملاً أعلاه.',
  },
}
module.exports = { RELATED_MESSAGES }
