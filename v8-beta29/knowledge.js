// Original bilingual summaries for training. Source keys point to reading material, not approval.
const referenceBook=(()=>{
'use strict';
const groups={
 response:['الطوارئ والإخلاء','Emergency actions'],comms:['الاتصالات والقيادة','Communication & command'],
 haz:['المواد الخطرة','Hazardous materials'],air:['التنفس والإنقاذ','Breathing & rescue'],
 site:['الخريطة والتخطيط','Map & planning'],fire:['الحرائق الصناعية','Industrial fires'],
 gear:['المعدات والآليات','Equipment & vehicles'],standards:['فهرس المعايير','Standards index']
};
const sources={
 ERG:['PHMSA · Emergency Response Guidebook 2024','https://www.phmsa.dot.gov/hazmat/erg/emergency-response-guidebook-erg'],
 JESIP:['JESIP · M/ETHANE','https://www.jesip.org.uk/joint-doctrine/m-ethane/'],
 ICS:['FEMA · National Incident Management System','https://www.fema.gov/emergency-managers/nims'],
 OSHA:['OSHA · Emergency response · 29 CFR 1910.120','https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.120'],
 BA:['OSHA · Respiratory protection · 1910.134','https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.134'],
 NIOSH:['NIOSH · Pocket Guide to Chemical Hazards','https://www.cdc.gov/niosh/npg/'],
 NFPA:['NFPA · Codes and standards','https://www.nfpa.org/codes-and-standards'],
 LOCAL:['ERT PRO · 7.7 · SOP',null],
 PASS:['OSHA · Portable fire extinguishers','https://www.osha.gov/etools/evacuation-plans-procedures/emergency-standards/portable-extinguishers/use'],
 SDS:['OSHA · Hazard communication · 1910.1200','https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.1200']
};
const entries=[];
function add(group,source,rows){
 for(const row of rows.trim().split('\n')){
  const [id,ar,en,bodyAr,bodyEn]=row.split('|');
  entries.push({id,group,source,title:[ar,en],body:[bodyAr,bodyEn]});
 }
}
add('response','LOCAL',`
RACE|الاستجابة عند اكتشاف حريق|Rescue, Alarm, Confine, Evacuate|وسيلة تذكّر شائعة تختلف صياغتها حسب المنشأة. اتبع خطة الطوارئ المعتمدة ولا تدخل منطقة خطر دون تأهيل وتجهيز.|A common fire response mnemonic with local variants. Follow the approved plan and stay within your training and equipment limits.
EAP|خطة الطوارئ|Emergency Action Plan|تحدد مسؤوليات الإبلاغ والإخلاء والتجمع والتحقق من الحضور.|Defines reporting, evacuation, assembly and accountability duties.
SOP|إجراء عمل موحد|Standard Operating Procedure|وثيقة تحدد المسؤول والخطوات المطلوبة لمهمة معينة. تحقق من آخر إصدار معتمد.|Check the current authorised procedure for the task and responsible person.
SOG|إرشاد تشغيلي|Standard Operating Guideline|دليل لتوجيه القرار وفق ظروف الحالة وإجراءات الجهة.|Guidance for decisions under local operating conditions.
ERP|خطة الاستجابة للطوارئ|Emergency Response Plan|تربط الموارد والأدوار وسيناريوهات المنشأة بآلية الاستجابة.|Connects scenarios, responsibilities and resources to the response plan.
AED|مزيل الرجفان الخارجي الآلي|Automated External Defibrillator|جهاز يحلل نظم القلب ويصدر تعليمات صوتية. ارجع إلى بروتوكول الإسعاف المحلي.|Analyses heart rhythm and provides prompts. Follow local emergency medical protocols.
CPR|الإنعاش القلبي الرئوي|Cardiopulmonary Resuscitation|مهارة إسعافية تحتاج تدريباً عملياً. هذه البطاقة لا تعوض التدريب.|An emergency medical skill requiring practical training. This card does not teach the procedure.
EMS|الخدمات الطبية الطارئة|Emergency Medical Services|الفرق التي تتولى الرعاية الطبية العاجلة والنقل وفق النظام المحلي.|Teams responsible for emergency care and transport under local arrangements.`);
add('response','PASS','PASS|استخدام المطفأة المحمولة|Pull, Aim, Squeeze, Sweep|اسحب مسمار الأمان، وجّه نحو قاعدة النار، اضغط المقبض وحرّك الرش جانبياً. للمدرّبين فقط مع مطفأة مناسبة ومخرج متاح وفق خطة الموقع.|Pull the pin, aim at the base, squeeze the handle and sweep side to side. For trained users with a suitable extinguisher and an available escape route under the site plan.');
add('comms','JESIP','METHANE|رسالة البلاغ الأولي|M/ETHANE incident message|نموذج بريطاني لتبادل معلومات البلاغ. عند عدم إعلان حادث كبير تُستخدم صيغة ETHANE وفق إطار جيسيب. راجع نظام الاتصال المحلي.|UK reporting framework. JESIP uses ETHANE when a major incident has not been declared. Check your local communications procedure.');
add('comms','ICS',`
ICS|نظام قيادة الحوادث|Incident Command System|ينظم القيادة والعمليات والتخطيط والدعم أثناء الحادث.|Organises command, operations, planning and support at incidents.
IC|قائد الحادث|Incident Commander|يتحمل المسؤولية العامة عن إدارة الحادث ضمن صلاحياته.|Has overall responsibility for managing the incident within delegated authority.
ICP|مركز قيادة الحادث|Incident Command Post|الموقع الذي تمارس فيه قيادة الحادث مهامها.|Location from which incident command operates.
IAP|خطة عمل الحادث|Incident Action Plan|تحدد الأهداف والمهام والموارد لفترة تشغيلية.|Sets objectives, assignments and resources for an operational period.
UC|القيادة الموحدة|Unified Command|تتفق الجهات المعنية على أهداف مشتركة مع احتفاظ كل جهة بصلاحياتها.|Responsible agencies set joint objectives while retaining their authority.
EOC|مركز عمليات الطوارئ|Emergency Operations Center|ينسق الدعم والموارد والمعلومات للجهات الميدانية.|Coordinates information and resource support for field operations.
PIO|مسؤول الإعلام|Public Information Officer|ينسق المعلومات المصرح بنشرها للجمهور.|Coordinates information cleared for public release.
SOFR|مسؤول السلامة|Safety Officer|يراقب الأخطار ويقيّم سلامة العمليات ضمن هيكل القيادة.|Monitors hazards and evaluates operational safety within incident command.
NIMS|النظام الوطني لإدارة الحوادث|National Incident Management System|إطار أمريكي لتنسيق إدارة الحوادث بين الجهات.|US framework for coordination across responding organisations.`);
add('comms','LOCAL',`
CAN|تقرير الحالة والإجراءات والاحتياجات|Conditions, Actions, Needs|مثال تدريبي: دخان عند المدخل، أوقفنا التقدم، نطلب تأكيد الطريق البديل.|Drill example: Smoke at the gate. Advance paused. Request confirmation of an alternative route.
SITREP|تقرير الموقف|Situation Report|يلخّص الوضع والتغييرات والاحتياجات مع وقت التحديث.|Summarises current conditions, changes and needs with a timestamp.
MAYDAY|نداء استغاثة|Firefighter distress call|نداء طارئ لإطفائي في خطر. استخدم صيغة وقناة الاستغاثة المعتمدتين دون انتظار النموذج.|Emergency call for a firefighter in distress. Use local emergency radio procedures without waiting for a form.
LUNAR|معلومات الاستغاثة|Location, Unit, Name, Assignment, Resources|صيغة شائعة للموقع والوحدة والاسم والمهمة والموارد المطلوبة. قد تختلف محلياً.|One common format for a distress report. Local versions may differ.
PAR|التحقق من الأفراد|Personnel Accountability Report|تأكيد وضع أفراد الطاقم في لحظة محددة. لا يكفي ظهور الآلية خارج الموقع.|Accounts for crew members at a specific time. A vehicle status alone cannot confirm each member.
ERT|فريق الاستجابة للطوارئ|Emergency Response Team|فريق مكلّف بمهام محددة ضمن خطة الموقع.|Team assigned defined duties under the site emergency plan.`);
add('haz','ERG',`
ERG|دليل الاستجابة للطوارئ|Emergency Response Guidebook|مرجع أولي لحوادث نقل المواد الخطرة. تأكد من هوية المادة وراجع الدليل والجداول المناسبة. لا يحدد وحده مناطق العمل في منشأة ثابتة.|Initial reference for transport incidents involving dangerous goods. Confirm identity and consult the applicable guide and tables. It cannot determine site work zones on its own.
UN|رقم الأمم المتحدة|UN identification number|أربعة أرقام تحدد مادة أو مجموعة نقل. طابق الرقم مع وثائق الشحنة.|Four digits identify a substance or shipping entry. Cross-check transport papers.
UN1005|الأمونيا اللامائية|Ammonia, anhydrous|الدليل ١٢٥. تختلف عن محاليل الأمونيا. راجع المدخل المظلل والجداول السارية.|Guide 125. Distinguish from ammonia solutions. Check the highlighted entry and applicable tables.
UN1017|الكلور|Chlorine|الدليل ١٢٤. راجع الجداول الخاصة بالمادة ونوع الوعاء عند انطباقها.|Guide 124. Consult applicable material and container-specific tables.
UN1049|الهيدروجين المضغوط|Hydrogen, compressed|الدليل ١١٥. تحقق من حالة الغاز في وثيقة النقل.|Guide 115. Check the physical state on shipping papers.
UN1053|كبريتيد الهيدروجين|Hydrogen sulfide|الدليل ١١٧. لا تعتمد على الرائحة لتقدير الخطر.|Guide 117. Odour is unreliable for detecting danger.
UN1075|غازات بترولية مسالة|Petroleum gases, liquefied|الدليل ١١٥. تحقق من الاسم الصحيح للشحنة.|Guide 115. Verify the proper shipping name.
UN1203|البنزين وقود السيارات|Gasoline|الدليل ١٢٨. طابق الرقم مع وثيقة الشحنة قبل استخدام المدخل.|Guide 128. Match the transport document before using the entry.
UN1230|الميثانول|Methanol|الدليل ١٣١. لا تخلط بين الميثانول والميثان.|Guide 131. Methanol is distinct from methane.
UN1972|الميثان السائل المبرد|Methane, refrigerated liquid|الدليل ١١٥. يشمل الغاز الطبيعي المسال عالي المحتوى من الميثان.|Guide 115. Includes refrigerated natural gas with high methane content.`);
add('haz','SDS','SDS|صحيفة بيانات السلامة|Safety Data Sheet|تحقق من هوية المنتج. راجع القسم الثاني للمخاطر والخامس للحريق والسادس للتسرب والثامن للحماية.|Verify product identity. See section 2 for hazards, 5 for fire, 6 for release and 8 for exposure controls.');
add('haz','NIOSH',`
IDLH|خطر فوري على الحياة أو الصحة|Immediately Dangerous to Life or Health|حالة قد تسبب ضرراً بالغاً أو تعيق الهرب. تختلف القيم حسب المادة.|Conditions that can cause severe harm or prevent escape. Values are substance-specific.
LEL|الحد الأدنى للاشتعال الانفجاري|Lower Explosive Limit|أدنى تركيز قابل للاشتعال في ظروف الاختبار. نسبة الجهاز من الحد ليست نسبة حجم الغاز.|Lowest ignitable concentration under test conditions. Percent LEL is different from volume percent.
UEL|الحد الأعلى للاشتعال الانفجاري|Upper Explosive Limit|قد يعود الخليط الغني إلى نطاق الاشتعال عند امتزاجه بالهواء.|A rich mixture may return to the flammable range when air mixes in.
PPM|جزء في المليون|Parts per million|وحدة تركيز. تحقق من المادة ووحدة عرض الجهاز قبل مقارنة القراءات.|Concentration unit. Verify substance and instrument units before comparing readings.
TWA|المتوسط المرجح زمنياً|Time-weighted average|متوسط التعرض خلال مدة مرجعية محددة في المعيار.|Exposure averaged over a specified reference period.
STEL|حد التعرض القصير|Short-term exposure limit|حد مرتبط بفترة قصيرة محددة في المرجع الخاص بالمادة.|Exposure limit for the short interval specified in the applicable reference.`);
add('haz','OSHA',`
HAZMAT|المواد الخطرة|Hazardous materials|مواد قد تضر الناس أو البيئة. حدد نطاق العمل حسب التأهيل والإجراءات.|Materials that can harm people or the environment. Work within qualification and procedure limits.
HOT|المنطقة الساخنة|Hot zone|منطقة الخطر المباشر أو التلوث المحتمل. حدودها تخضع لتقييم الموقع.|Area of direct hazard or possible contamination. Boundaries require site assessment.
WARM|المنطقة الدافئة|Warm zone|منطقة انتقال محكومة تشمل عمليات إزالة التلوث حسب الخطة.|Controlled transition area that may include decontamination.
COLD|المنطقة الباردة|Cold zone|منطقة دعم تخضع للمراقبة وإعادة التقييم. لون الخريطة وحده لا يؤكد السلامة.|Support area subject to monitoring and reassessment. Map colour cannot establish safety.
DECON|إزالة التلوث|Decontamination|إجراء للحد من انتقال التلوث من الأشخاص والمعدات وفق المادة وخطة الموقع.|Controls transfer of contamination from people and equipment using substance-specific procedures.
PPE|معدات الوقاية الشخصية|Personal Protective Equipment|تحددها طبيعة الخطر والمهمة والتوافق مع بقية التجهيزات.|Selection depends on hazards, task and compatibility with other equipment.`);
add('air','BA',`
SCBA|جهاز تنفس مستقل|Self-Contained Breathing Apparatus|يحمل المستخدم مصدر الهواء معه. راجع قراءة الجهاز وتعليمات المصنّع ولا تستخدم مؤقت التدريب لتحديد الهواء المتبقي.|The wearer carries the air supply. Use verified readings and manufacturer guidance. Training timers cannot indicate actual remaining air.
SAR|جهاز تنفس بخط تغذية|Supplied-Air Respirator|يتلقى الهواء من مصدر خارجي. قد يعني الاختصار البحث والإنقاذ في سياق آخر.|Receives air from a remote source. In other contexts SAR may mean search and rescue.
APR|جهاز تنقية الهواء|Air-Purifying Respirator|ينقّي الهواء المحيط ولا يزوّد المستخدم بالأكسجين.|Filters ambient air and does not supply oxygen.
PAPR|جهاز تنقية مزود بمروحة|Powered Air-Purifying Respirator|يدفع الهواء عبر المرشحات ولا يوفر مصدراً مستقلاً للأكسجين.|A blower moves air through filters and provides no independent oxygen supply.
FIT|اختبار ملاءمة القناع|Fit test|يتحقق من ملاءمة طراز ومقاس القناع للشخص. فحص الإحكام عند الارتداء مختلف.|Evaluates facepiece model and size for a wearer. A user seal check is a separate step.`);
add('air','LOCAL',`
BA|جهاز التنفس|Breathing Apparatus|يرتبط رقم الجهاز بحامله عند الدخول. يسجل المراقب العودة بعد التحقق الفعلي.|Link set and wearer at entry. Record return after physical confirmation.
RIT|فريق التدخل السريع|Rapid Intervention Team|فريق مخصص لمساعدة رجال الإطفاء في خطر حسب خطة القيادة.|Designated team for firefighters in distress under the command plan.
RIC|طاقم التدخل السريع|Rapid Intervention Crew|تسمية تستخدمها بعض الجهات لطاقم إنقاذ رجال الإطفاء.|Term used by some services for a firefighter rescue crew.
PASS-BA|جهاز إنذار استغاثة شخصي|Personal Alert Safety System|إنذار شخصي قد يعمل عند السكون أو التفعيل اليدوي. يختلف عن اختصار استخدام المطفأة.|Personal alarm activated manually or by lack of motion depending on model. Distinct from the extinguisher mnemonic.
EOSTI|مؤشر نهاية مدة الخدمة|End-of-Service-Time Indicator|تحذير مرتبط باحتياطي الجهاز. راجع مواصفات الطراز وإجراءات الانسحاب المحلية.|Warning associated with remaining supply. Consult the model manual and withdrawal procedure.
BAR|وحدة ضغط|Bar pressure unit|قراءة ضغط الأسطوانة ليست زمناً متبقياً بالدقائق.|Cylinder pressure is not a duration in minutes.
BUDDY|التحقق المتبادل|Buddy check|يراجع زميلان التجهيز والاتصال وفق قائمة الفريق قبل المهمة.|Partners verify equipment and communications against the team checklist.`);
add('site','LOCAL',`
PIP|خطة ما قبل الحادث|Pre-Incident Plan|اختر المنشأة وطابق رقمها ثم راجع مخاطرها ومداخلها والموارد المرتبطة.|Match the selected site ID before reviewing hazards, access and linked resources.
PDA|الاستجابة المحددة مسبقاً|Predetermined Attendance|قائمة موارد مخططة لموقع أو بلاغ. بدء التمرين لا يرسل آليات حقيقية.|Planned response resources. Starting a drill does not dispatch real units.
STG|نقطة التجمع للآليات|Staging point|تقترح المحاكاة أقرب نقطة مؤهلة للحادث عكس اتجاه الريح ضمن شبكة الطرق المتاحة. تحقق ميدانياً.|Simulation seeks the nearest eligible upwind position to the incident on available roads. Verify actual conditions.
WIND|اتجاه الريح|Wind direction|يشير اتجاه الريح إلى الجهة التي تهب منها. قارن مسار التمرين بعد تغيير الاتجاه.|Wind direction identifies where wind comes from. Compare drill routes after a shift.
ROUTE|مسار الاقتراب|Approach route|طول الخط المرسوم يتبع الطرق. لا تحوّل وحدات الرسم إلى أمتار دون معايرة.|Path length follows the road network. Drawing units require calibration before conversion to metres.
FHP|صنبور الحريق|Fire hydrant point|طابق معرّف الصنبور مع الخريطة. الموقع لا يضمن التدفق أو صلاحية الاستخدام.|Match the hydrant ID. Location does not establish available flow or readiness.
AAR|مراجعة ما بعد التمرين|After-Action Review|قارن سجل التمرين بالأهداف وحدد الإجراء التالي والمسؤول عنه.|Compare events to objectives and assign follow-up.
GIS|نظام المعلومات الجغرافية|Geographic Information System|يربط البيانات بالموقع. تحقق من مصدر الطبقة ودقتها قبل الاعتماد عليها.|Links information to location. Verify layer source and accuracy.
GPS|نظام تحديد المواقع|Global Positioning System|توثيق الموقع يدوياً أو تحريك رمز في التمرين لا يعني تتبعاً حياً.|Manual location records and simulated movement do not establish live tracking.
PTW|تصريح العمل|Permit to Work|إذن محدد بنطاق عمل وشروط ومدة ومسؤوليات.|Authorisation with defined scope, controls, validity and responsibilities.
LOTO|القفل ووضع العلامة|Lockout / Tagout|برنامج للتحكم في مصادر الطاقة أثناء العمل. يطبقه الأشخاص المخولون وفق إجراءات الموقع.|Hazardous energy control by authorised personnel under site procedures.`);
add('fire','LOCAL',`
BLEVE|انفجار أبخرة سائل يغلي ويتمدد|Boiling Liquid Expanding Vapour Explosion|تمزق وعاء يحوي سائلاً فوق درجة غليانه عند الضغط المحيط. قد تتطاير شظايا.|Vessel rupture involving liquid above its atmospheric boiling point. Fragments can travel far.
VCE|انفجار سحابة بخار|Vapour Cloud Explosion|قد يولد اشتعال سحابة قابلة للاشتعال ضغطاً مؤذياً.|Ignition of a flammable cloud can produce damaging overpressure.
LNG|الغاز الطبيعي المسال|Liquefied Natural Gas|غاز طبيعي مبرد إلى سائل. تشمل مخاطره البرودة الشديدة والأبخرة القابلة للاشتعال.|Cryogenic natural gas presents extreme cold and flammable vapour hazards.
LPG|غاز البترول المسال|Liquefied Petroleum Gas|يشمل البروبان والبيوتان. يختلف عن الغاز الطبيعي المسال.|Includes propane and butane. Distinct from LNG.
JET FIRE|حريق نفاث|Jet fire|احتراق تدفق مستمر لمادة قابلة للاشتعال تحت الضغط.|Burning release of pressurised flammable material.
POOL FIRE|حريق بركة|Pool fire|احتراق أبخرة فوق سطح سائل قابل للاشتعال متجمع.|Burning vapour above a pool of flammable liquid.
FLASH FIRE|حريق خاطف|Flash fire|انتشار سريع للهب خلال خليط قابل للاشتعال.|Rapid flame spread through a flammable mixture.
FLASHOVER|الاشتعال الشامل|Flashover|انتقال سريع إلى احتراق واسع للمواد المكشوفة في حيز.|Rapid transition to widespread burning of exposed contents in a compartment.
BACKDRAFT|اشتعال ارتدادي|Backdraft|احتراق سريع قد يعقب دخول الهواء إلى حيز غني بغازات حريق ساخنة فقير بالأكسجين.|Rapid combustion may follow air entry into an oxygen-depleted enclosure containing hot fuel gases.
BOILOVER|فوران الخزان|Boilover|قذف عنيف محتمل لمنتج مشتعل عند تبخر الماء أسفله في بعض حرائق الخزانات.|Steam generation below burning product can violently eject liquid in certain tank fires.`);
add('gear','LOCAL',`
FE|آلية إطفاء|Fire engine|طابق رقم الآلية مع قائمة الفحص قبل تسجيل النتائج.|Match the vehicle ID to its checklist before recording results.
FDC|وصلة الإمداد الخارجية|Fire Department Connection|نقطة لدعم نظام الحماية بالمياه حسب تصميم المنشأة.|Connection for supplementing a water-based system according to site design.
Hose|خرطوم الحريق|Fire hose|تحقق من النوع والقطر والطول والكمية وفق قائمة الآلية.|Check type, diameter, length and quantity against the vehicle list.
AFFF|رغوة مكوّنة لغشاء مائي|Aqueous Film Forming Foam|تحقق من قيود البيئة واعتماد المادة وتوافقها مع الوقود قبل أي استخدام.|Check environmental restrictions, approval and fuel compatibility.
TIC|كاميرا حرارية|Thermal Imaging Camera|تعرض فروق الإشعاع الحراري ولا تثبت سلامة الهيكل.|Shows thermal contrasts and cannot establish structural safety.
PUMP|مضخة الحريق|Fire pump|تحقق من نوع المضخة وسجل الفحص ودليل المصنّع.|Check pump type, inspection record and manufacturer instructions.
FACP|لوحة إنذار الحريق|Fire Alarm Control Panel|تعرض إشارات النظام ومناطقها. راجع مخطط الموقع المعتمد.|Displays signals and affected zones. Consult the approved site plan.
MONITOR|مدفع الإطفاء|Fire monitor|جهاز ثابت أو متنقل لتوجيه تيار إطفاء وفق إمكانات التجهيز.|Fixed or mobile device for directing an extinguishing stream within equipment limits.`);
const standards=[
 [10,'المطفآت المحمولة','Portable extinguishers'],[11,'أنظمة الرغوة','Foam systems'],[13,'تركيب المرشات','Sprinkler installation'],[14,'الأنابيب الرأسية والخراطيم','Standpipes and hose systems'],[15,'أنظمة رش المياه الثابتة','Fixed water spray systems'],[20,'مضخات الحريق الثابتة','Stationary fire pumps'],[22,'خزانات مياه الحريق','Fire protection water tanks'],[25,'فحص واختبار وصيانة أنظمة المياه','Water-based system inspection, testing and maintenance'],[30,'السوائل القابلة للاشتعال والاحتراق','Flammable and combustible liquids'],[58,'غاز البترول المسال','Liquefied petroleum gas'],['59A','الغاز الطبيعي المسال','Liquefied natural gas'],[70,'التركيبات الكهربائية','Electrical installations'],[72,'إنذار الحريق والإشارات','Fire alarm and signalling'],[101,'سلامة الأرواح','Life safety'],[470,'كفاءات الاستجابة للمواد الخطرة','Hazardous materials response competencies'],[704,'تمييز أخطار المواد للطوارئ','Hazard identification for emergency response'],[1400,'تدريب خدمات الإطفاء','Fire service training'],[1550,'صحة وسلامة المستجيبين','Responder health and safety'],[1970,'ملابس الحماية وأجهزة التنفس والإنذار الشخصي','Protective ensembles, SCBA and PASS']
];
for(const [n,ar,en] of standards)entries.push({id:'NFPA '+n,group:'standards',source:'NFPA',title:[ar,en],body:['مدخل فهرس فقط. تحقق من الإصدار المعتمد والبند المختص لدى مسؤول السلامة قبل التطبيق.','Index entry only. Confirm the adopted edition and applicable clause with the safety lead before use.']});
return {groups,sources,entries};
})();


const fold=x=>x.toLowerCase().normalize('NFKD').replace(/[٠-٩]/g,d=>d.charCodeAt(0)-1632).replace(/[\p{M}\s/ـ-]/gu,'');
const indexBook=referenceBook.entries.map(e=>[e,fold([e.id,...e.title,...e.body,e.source].join(' '))]);
function resultsBook(){
 const q=fold(lookup),list=indexBook.filter(([e,text])=>(!category||e.group===category)&&text.includes(q));
 return '<p role="status">'+list.length+' / '+indexBook.length+'</p>'+list.slice(0,bookLimit).map(([e])=>{
   const [name,url]=referenceBook.sources[e.source];
   return '<details><summary><bdi>'+safeText(e.id)+'</bdi> · '+safeText(t(...e.title))+'</summary><p>'+safeText(t(...e.body))+'</p>'+
     (url?'<a target="_blank" rel="noopener noreferrer" href="'+url+'">'+safeText(name)+' ↗</a>':safeText(name))+'</details>';
 }).join('')+(list.length>bookLimit?btn('moreBook',t('عرض المزيد','Show more')):'');
}
function knowledgePanel(){
 return `<section class="full study"><h2>${t('مركز المعرفة','Knowledge center')}</h2>
 <p>${t('ملخصات للتدريب. راجع الإصدار المعتمد وإجراءات الموقع قبل التطبيق.','Training summaries. Verify the adopted edition and site procedures before use.')}</p>
 <div class="line"><label>${t('بحث بالاسم أو الرقم','Search by name or number')}<input type="search" id="lookup" placeholder="RACE, METHANE, UN 1005" maxlength="80" value="${safeText(lookup)}"></label>
 <label>${t('القسم','Category')}<select id="category"><option value="">${t('الكل','All')}</option>${Object.entries(referenceBook.groups).map(([id,pair])=>'<option value="'+id+'" '+(id===category?'selected':'')+'>'+t(...pair)+'</option>').join('')}</select></label></div>
 <div id="bookList">${resultsBook()}</div></section>`;
}
