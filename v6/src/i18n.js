export const messages = {
  en: {
    workspace:"WORKSPACE",dashboard:"Dashboard",incidents:"Incidents",resources:"Resources",safety:"Safety & Readiness",reports:"Reports",
    offlineReady:"Offline workspace ready",localData:"Data stored on this device",localMode:"LOCAL MODE",disclaimer:"Operational support and training workspace. Always follow approved procedures, command authority and site emergency plans.",
    overview:"OPERATIONAL OVERVIEW",welcome:"Command overview",welcomeSub:"A clear picture of incidents, readiness and field resources.",newIncident:"+ New incident",
    activeIncidents:"Active incidents",resourcesReady:"Resources ready",openChecks:"Open inspections",responseTeams:"Response teams",
    fromLocal:"Records saved locally",verifiedOnly:"Verified equipment only",pendingChecks:"Awaiting inspection",configured:"Configured locally",
    incidentActivity:"Incident activity",incidentActivitySub:"Latest operational records on this device",viewAll:"VIEW ALL",noIncidents:"No incidents recorded",noIncidentsSub:"Create an incident to start your operational log.",
    readiness:"Resource readiness",readinessSub:"Current recorded equipment state",quickActions:"Quick actions",quickSub:"Common command workflows",
    createIncident:"Create incident",newRecord:"NEW RECORD",incidentTitle:"Incident title",type:"Type",priority:"Priority",location:"Location",notes:"Initial notes",cancel:"Cancel",saveIncident:"Save incident",
    fire:"Fire",rescue:"Rescue",vehicle:"Vehicle accident",hazmat:"HazMat",other:"Other",high:"High",medium:"Medium",low:"Low",open:"Open",contained:"Contained",resolved:"Resolved",closed:"Closed",
    allIncidents:"Incident register",allIncidentsSub:"Locally stored incident records",noResources:"No equipment records yet",apparatus:"Apparatus",equipment:"Equipment",available:"Available",maintenance:"Maintenance",unverified:"Unverified",
    safetyTitle:"Safety & readiness",safetySub:"A checklist workspace for recorded readiness. It does not replace formal inspections.",safetyWarning:"Safety-critical reminder: never treat missing, stale or unverified information as confirmed. Follow your organization's approved SCBA, PPE and equipment procedures.",
    reportsTitle:"Reports & data",reportsSub:"Export a portable JSON snapshot of this device's local records.",exportData:"Export backup",exportReady:"Backup file prepared.",newIncidentToast:"Incident saved on this device.",status:"Status",date:"Created",reference:"Reference",
    noRecords:"No records yet",search:"Search incidents",active:"Active",all:"All",priorityHigh:"High priority",records:"Records",theme:"Theme"
  },
  ar: {
    workspace:"مساحة العمل",dashboard:"لوحة القيادة",incidents:"البلاغات",resources:"الموارد",safety:"السلامة والجاهزية",reports:"التقارير",
    offlineReady:"مساحة العمل دون اتصال جاهزة",localData:"البيانات محفوظة على هذا الجهاز",localMode:"وضع محلي",disclaimer:"مساحة لدعم العمليات والتدريب. التزم دائماً بالإجراءات المعتمدة وسلطة القيادة وخطط الطوارئ بالموقع.",
    overview:"نظرة عامة تشغيلية",welcome:"نظرة عامة للقيادة",welcomeSub:"صورة واضحة عن البلاغات والجاهزية والموارد الميدانية.",newIncident:"+ بلاغ جديد",
    activeIncidents:"البلاغات النشطة",resourcesReady:"الموارد الجاهزة",openChecks:"الفحوصات المفتوحة",responseTeams:"فرق الاستجابة",
    fromLocal:"السجلات محفوظة محلياً",verifiedOnly:"المعدات المتحقق منها فقط",pendingChecks:"بانتظار الفحص",configured:"مهيأة محلياً",
    incidentActivity:"سجل البلاغات",incidentActivitySub:"أحدث السجلات التشغيلية على هذا الجهاز",viewAll:"عرض الكل",noIncidents:"لا توجد بلاغات مسجلة",noIncidentsSub:"أنشئ بلاغاً لبدء السجل التشغيلي.",
    readiness:"جاهزية الموارد",readinessSub:"الحالة المسجلة للمعدات حالياً",quickActions:"إجراءات سريعة",quickSub:"مسارات القيادة الشائعة",
    createIncident:"إنشاء بلاغ",newRecord:"سجل جديد",incidentTitle:"عنوان البلاغ",type:"النوع",priority:"الأولوية",location:"الموقع",notes:"ملاحظات أولية",cancel:"إلغاء",saveIncident:"حفظ البلاغ",
    fire:"حريق",rescue:"إنقاذ",vehicle:"حادث مركبة",hazmat:"مواد خطرة",other:"أخرى",high:"مرتفع",medium:"متوسط",low:"منخفض",open:"مفتوح",contained:"تمت السيطرة",resolved:"تمت المعالجة",closed:"مغلق",
    allIncidents:"سجل البلاغات",allIncidentsSub:"سجلات البلاغات المحفوظة محلياً",noResources:"لا توجد سجلات معدات بعد",apparatus:"الآليات",equipment:"المعدات",available:"متاح",maintenance:"صيانة",unverified:"غير متحقق",
    safetyTitle:"السلامة والجاهزية",safetySub:"مساحة لقوائم الجاهزية المسجلة. لا تغني عن الفحوصات الرسمية.",safetyWarning:"تذكير متعلق بالسلامة: لا تعتبر المعلومات المفقودة أو القديمة أو غير المتحقق منها مؤكدة. اتبع إجراءات SCBA وPPE والمعدات المعتمدة في مؤسستك.",
    reportsTitle:"التقارير والبيانات",reportsSub:"تصدير نسخة JSON قابلة للنقل من سجلات هذا الجهاز المحلية.",exportData:"تصدير نسخة احتياطية",exportReady:"تم تجهيز ملف النسخة الاحتياطية.",newIncidentToast:"تم حفظ البلاغ على هذا الجهاز.",status:"الحالة",date:"تاريخ الإنشاء",reference:"المرجع",
    noRecords:"لا توجد سجلات بعد",search:"البحث في البلاغات",active:"نشط",all:"الكل",priorityHigh:"أولوية مرتفعة",records:"السجلات",theme:"المظهر"
  }
};
export function t(key, lang = "ar") { return messages[lang]?.[key] ?? messages.en[key] ?? key; }
