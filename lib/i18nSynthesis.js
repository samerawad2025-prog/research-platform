const SYNTHESIS_MESSAGES={
 en:{checking:'Checking AI comparison availability…',retry:'Check again',title:'Your question, study by study',scope:'Pilot: the AI reads only the approved abstracts of studies whose authors allow it. This is not a systematic review.',
 ask:'Answer study by study',needQuestion:'Type a question above and select Update comparison. The AI can then say what each abstract reports about it.',
 privacy:'Your question and the selected approved titles and abstracts are sent to Google Gemini under its free-tier terms. Do not enter personal or confidential information.',
 unavailable:'AI answers are unavailable for this selection. The design rows and passages below need no AI.',notPermitted:'AI answers are off for this selection: the authors of these studies have not allowed AI reading. The design rows and passages below need no AI.',whichStudies:'Which studies?',notPermittedHelp:'Only a study\u2019s author can allow AI reading, from their private research link.',
 yes:'Addresses your question',partly:'Partly addresses it',no:'Its abstract does not address this',blockedStudy:'Its author has not allowed AI reading. The table quotes its abstract instead.',
 noAnswer:'According to the AI reader, this abstract does not address your question. The full study might.',relations:'How the studies relate',partial:(n,total)=>n+' of '+total+' selected studies do not allow AI reading. The AI will answer for the others only.',
 none:'None of these abstracts addresses your question. That does not mean the full studies are unrelated.',
 coverage:(n,total)=>n+' of '+total+' abstracts read by AI address your question.',
 caution:'AI explanations can be wrong. Matching quotations do not guarantee a correct interpretation. Check every linked passage.',
 evidence:'Supporting passages',changed:'The source or its permission changed. Reload the comparison.',large:'These abstracts are too long for this comparison. Try another selection.'},
 ar:{checking:'جارٍ التحقق من توفر المقارنة الذكية…',retry:'تحقق مجدداً',title:'سؤالك، دراسةً دراسة',scope:'ميزة تجريبية: يقرأ الذكاء الاصطناعي الملخصات المعتمدة فقط للدراسات التي يسمح مؤلفوها بذلك. ليست مراجعة منهجية.',
 ask:'أجب لكل دراسة',needQuestion:'اكتب سؤالاً أعلاه واختر تحديث المقارنة، ليوضح الذكاء الاصطناعي ما يذكره كل ملخص عنه.',
 privacy:'يُرسل سؤالك والعناوين والملخصات المعتمدة المختارة إلى Google Gemini وفق شروط الخدمة المجانية. لا تدخل معلومات شخصية أو سرية.',
 unavailable:'الإجابات الآلية غير متاحة لهذه المجموعة. صفوف التصميم والمقاطع أدناه لا تحتاج إلى الذكاء الاصطناعي.',notPermitted:'الإجابات الآلية غير متاحة لهذه المجموعة: لم يسمح مؤلفو هذه الدراسات بالقراءة بالذكاء الاصطناعي. صفوف التصميم والمقاطع أدناه لا تحتاج إلى الذكاء الاصطناعي.',whichStudies:'ما هذه الدراسات؟',notPermittedHelp:'وحده مؤلف الدراسة يستطيع السماح بالقراءة بالذكاء الاصطناعي من رابط بحثه الخاص.',
 yes:'تتناول سؤالك',partly:'تتناوله جزئياً',no:'لا يتناوله ملخصها',blockedStudy:'لم يسمح مؤلفها بالقراءة بالذكاء الاصطناعي. يقتبس الجدول ملخصها بدلاً من ذلك.',
 noAnswer:'بحسب القارئ الآلي، لا يتناول هذا الملخص سؤالك. قد تتناوله الدراسة الكاملة.',relations:'العلاقة بين الدراسات',partial:(n,total)=>n+' من '+total+' دراسات مختارة لا تسمح بالقراءة بالذكاء الاصطناعي. سيجيب الذكاء الاصطناعي عن البقية فقط.',
 none:'لا يتناول أي من هذه الملخصات سؤالك. لا يعني ذلك أن الدراسات الكاملة غير مرتبطة به.',
 coverage:(n,total)=>n+' من '+total+' ملخصات قرأها الذكاء الاصطناعي تتناول سؤالك.',
 caution:'قد تخطئ الشروح الآلية. تطابق الاقتباسات لا يضمن صحة التفسير. راجع كل نص مرتبط بمصدره.',
 evidence:'النصوص الداعمة',changed:'تغيّر المصدر أو الإذن الخاص به. أعد تحميل المقارنة.',large:'هذه الملخصات أطول من الحد المتاح للمقارنة. جرّب مجموعة أخرى.'}
}
module.exports={SYNTHESIS_MESSAGES}
