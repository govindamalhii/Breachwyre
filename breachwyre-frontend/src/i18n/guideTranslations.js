export const GUIDE_LANGUAGES = [
  { code: 'en', label: 'English', dir: 'ltr' },
  { code: 'ur', label: 'اردو', dir: 'rtl' },
  { code: 'hi', label: 'हिन्दी', dir: 'ltr' },
  { code: 'ar', label: 'العربية', dir: 'rtl' },
  { code: 'es', label: 'Español', dir: 'ltr' },
];

export const BOT_UI_COPY = {
  en: {
    fabLabel: 'Guide Bot',
    title: 'BreachWyre Assistant',
    subtitle: 'Web, Mobile & Security Guide',
    tabChat: 'AI Guide',
    tabSetup: 'App & API',
    welcome:
      'Ask how to attest target scope, verify evidence SHA-256 digests, connect PostgreSQL, or run the Android app.',
    placeholder: 'Ask in English, Urdu, Hindi, Arabic, or Spanish...',
    send: 'Send',
  },
  ur: {
    fabLabel: 'گائیڈ بوٹ',
    title: 'BreachWyre اسسٹنٹ',
    subtitle: 'ویب، موبائل اور سیکیورٹی گائیڈ',
    tabChat: 'AI گائیڈ',
    tabSetup: 'ایپ اور API',
    welcome:
      'اسکوپ کی تصدیق، شواہد کی SHA-256 جانچ، PostgreSQL سیٹ اپ یا اینڈرائیڈ ایپ چلانے کے بارے میں پوچھیں۔',
    placeholder: 'اردو یا کسی بھی زبان میں سوال لکھیں...',
    send: 'بھیجیں',
  },
  hi: {
    fabLabel: 'गाइड बॉट',
    title: 'BreachWyre असिस्टेंट',
    subtitle: 'वेब, मोबाइल और सुरक्षा गाइड',
    tabChat: 'AI गाइड',
    tabSetup: 'ऐप और API',
    welcome:
      'Scope Attestation, SHA-256 सबूत जांच, PostgreSQL सेटअप या Android ऐप चलाने के बारे में पूछें।',
    placeholder: 'हिंदी या किसी अन्य भाषा में पूछें...',
    send: 'भेजें',
  },
  ar: {
    fabLabel: 'مساعد الدليل',
    title: 'مساعد BreachWyre',
    subtitle: 'دليل الويب والجوال والأمان',
    tabChat: 'دليل AI',
    tabSetup: 'التطبيق وAPI',
    welcome:
      'اسأل عن إقرار النطاق، التحقق من SHA-256 للأدلة، إعداد PostgreSQL، أو تشغيل تطبيق Android.',
    placeholder: 'اكتب سؤالك بالعربية أو أي لغة مدعومة...',
    send: 'إرسال',
  },
  es: {
    fabLabel: 'Asistente',
    title: 'Asistente BreachWyre',
    subtitle: 'Guía Web, Móvil y Seguridad',
    tabChat: 'Guía IA',
    tabSetup: 'App y API',
    welcome:
      'Pregunta cómo atestar alcance, verificar hashes SHA-256, configurar PostgreSQL o ejecutar la app Android.',
    placeholder: 'Escribe en español u otro idioma soportado...',
    send: 'Enviar',
  },
};

export function localGuideFallback(question, lang = 'en') {
  const q = String(question || '').toLowerCase();
  const safeLang = GUIDE_LANGUAGES.some((l) => l.code === lang) ? lang : 'en';
  const copy = GUIDE_COPY[safeLang] || GUIDE_COPY.en;

  if (q.includes('mobile') || q.includes('android') || q.includes('apk') || q.includes('ios') || q.includes('pwa') || q.includes('موبائل') || q.includes('मोबाइल') || q.includes('جوال') || q.includes('móvil')) {
    return {
      language: safeLang,
      direction: GUIDE_LANGUAGES.find((l) => l.code === safeLang)?.dir || 'ltr',
      mode: 'offline-local',
      topic: 'mobile-pwa-capacitor',
      reference: 'capacitor.config.json · android/',
      answer: copy.mobileSteps.join('\n\n'),
    };
  }
  return {
    language: safeLang,
    direction: GUIDE_LANGUAGES.find((l) => l.code === safeLang)?.dir || 'ltr',
    mode: 'offline-local',
    topic: 'workflows-overview',
    reference: 'GuidePage · Local Fallback',
    answer: `${copy.subtitle}\n\n${copy.mobileSteps[0]}\n${copy.mobileSteps[1]}`,
  };
}

export const GUIDE_COPY = {
  en: {
    eyebrow: 'WEB & MOBILE GUIDE · MULTILINGUAL',
    title: 'Scoped security & mobile usage guide',
    subtitle:
      'Academic / Demo Scope: Live penetration tests and triage workflows require explicit written authorization and an administrator-approved Scope Attestation.',
    assistantEyebrow: 'GUIDE ASSISTANT · RETRIEVAL-GROUNDED',
    assistantTitle: 'Ask about Web, Mobile, Scope, Evidence, or Database Setup',
    assistantPlaceholder: 'Ask a question in English, Urdu, Hindi, Arabic, or Spanish...',
    askBtn: 'Ask Guide',
    asking: 'Checking...',
    referenceLabel: 'REFERENCE',
    modeOffline: 'LOCAL FALLBACK',
    mobileEyebrow: 'WEB & MOBILE ACCESS',
    mobileTitle: 'Run BreachWyre on Desktop, PWA, or Android (Capacitor)',
    mobileSteps: [
      'Web App: Open the hosted HTTPS URL in any desktop or mobile browser and sign in as Requester, Responder, Auditor, or Admin.',
      'Mobile PWA (No App Store Needed): Open the site in Android Chrome or iOS Safari and tap "Add to Home Screen / Install App" to enable the bottom navigation bar.',
      'Android APK (Capacitor): Run `npm run build`, `npx cap add android`, `npx cap sync android`, and `npx cap open android` inside `breachwyre-frontend`.',
    ],
    suggestions: [
      'How do I submit and approve a Scope Attestation?',
      'How do I install BreachWyre on Android or iOS mobile?',
      'What does SHA-256 verification actually prove?',
      'How do I change the database from SQLite to PostgreSQL?',
    ],
    workflows: [
      {
        idx: '01',
        tag: 'PROACTIVE',
        title: 'Web & API Penetration Testing',
        desc: 'Submit a Scope Attestation with target domains or public CIDRs. Once approved by an admin, an assigned responder evaluates endpoints and logs findings.',
        cta: 'Open Review Workflow',
      },
      {
        idx: '02',
        tag: 'TRIAGE',
        title: 'Cyber Incident Triage',
        desc: 'Attach redacted text logs or screenshots with post-upload SHA-256 verification and coordinate via sequence-indexed WebSocket case chat.',
        cta: 'Open Triage Workflow',
      },
      {
        idx: '03',
        tag: 'HARDENING',
        title: 'Cloud & Server Hardening',
        desc: 'Review exposed ports, storage permissions, user access controls, and MFA baselines inside an explicit authorized scope.',
        cta: 'Open Hardening Workflow',
      },
      {
        idx: '04',
        tag: 'TRAINING',
        title: 'Cyber Awareness & CISA KEV',
        desc: 'Run interactive phishing drills and inspect CISA Known Exploited Vulnerabilities with an explicit Offline / Fallback Cache state.',
        cta: 'Open Awareness Hub',
        target: 'awareness',
      },
    ],
  },
  ur: {
    eyebrow: 'ویب اور موبائل گائیڈ · کثیر لسانی',
    title: 'محفوظ سیکیورٹی اور موبائل استعمال کی گائیڈ',
    subtitle:
      'تعلیمی / ڈیمو دائرہ کار: لائیو پین ٹیسٹنگ یا انسیڈنٹ ٹرائیج کے لیے مالک کی تحریری اجازت اور ایڈمن سے منظور شدہ Scope Attestation ضروری ہے۔',
    assistantEyebrow: 'گائیڈ اسسٹنٹ · دستاویزات پر مبنی',
    assistantTitle: 'ویب، موبائل، اسکوپ، شواہد یا ڈیٹابیس کے بارے میں پوچھیں',
    assistantPlaceholder: 'اپنا سوال اردو، انگریزی، ہندی، عربی یا ہسپانوی میں لکھیں...',
    askBtn: 'سوال پوچھیں',
    asking: 'جواب تلاش ہو رہا ہے...',
    referenceLabel: 'حوالہ',
    modeOffline: 'مقامی بیک اپ',
    mobileEyebrow: 'ویب اور موبائل رسائی',
    mobileTitle: 'ڈیسک ٹاپ، موبائل PWA یا اینڈرائیڈ (Capacitor) پر استعمال کریں',
    mobileSteps: [
      'ویب ایپ: کسی بھی براؤزر میں ویب سائٹ کھولیں اور Requester، Responder، Auditor یا Admin کے طور پر سائن ان کریں۔',
      'موبائل PWA (بغیر Play Store): اینڈرائیڈ کروم یا آئی فون سفاری میں کھول کر "Add to Home Screen / Install App" دبائیں۔',
      'اینڈرائیڈ APK (Capacitor): `breachwyre-frontend` میں `npm run build`، `npx cap add android` اور `npx cap sync android` چلائیں۔',
    ],
    suggestions: [
      'اسکوپ کی تصدیق (Scope Attestation) کیسے جمع اور منظور کرائیں؟',
      'موبائل (Android / iOS) پر BreachWyre کیسے انسٹال کریں؟',
      'SHA-256 تصدیق واقعی کیا ثابت کرتی ہے؟',
      'ڈیٹابیس کو SQLite سے PostgreSQL پر کیسے تبدیل کریں؟',
    ],
    workflows: [
      {
        idx: '01',
        tag: 'پین ٹیسٹ',
        title: 'ویب اور API سیکیورٹی ٹیسٹنگ',
        desc: 'پہلے Scope Attestation جمع کرائیں۔ ایڈمن کی منظوری کے بعد ریسپانڈر خامیوں کی رپورٹ درج کرتا ہے۔',
        cta: 'ورک اسپیس کھولیں',
      },
      {
        idx: '02',
        tag: 'ٹرائیج',
        title: 'سائبر انسیڈنٹ ٹرائیج',
        desc: 'خودکار ریڈیکشن اور SHA-256 ہیش کے ساتھ لاگز منسلک کریں اور WebSocket چیٹ پر رابطہ کریں۔',
        cta: 'ٹرائیج شروع کریں',
      },
      {
        idx: '03',
        tag: 'ہارڈننگ',
        title: 'کلاؤڈ اور سرور ہارڈننگ',
        desc: 'مجاز دائرہ کار میں کھلی پورٹس، اسٹوریج اجازت نامے اور MFA سیٹنگز کا جائزہ لیں۔',
        cta: 'ہارڈننگ دیکھیں',
      },
      {
        idx: '04',
        tag: 'آگاہی',
        title: 'سائبر آگاہی اور CISA KEV',
        desc: 'فشنگ مشقیں حل کریں اور آف لائن بیک اپ کے ساتھ CISA کمزوریوں کی فہرست دیکھیں۔',
        cta: 'آگاہی ہب کھولیں',
        target: 'awareness',
      },
    ],
  },
  hi: {
    eyebrow: 'वेब और मोबाइल गाइड · बहुभाषी',
    title: 'स्कोप-आधारित सुरक्षा और मोबाइल उपयोग गाइड',
    subtitle:
      'शैक्षणिक / डेमो दायरा: लाइव पेनटेस्ट या ट्राइएज शुरू करने के लिए लिखित अनुमति और एडमिन द्वारा स्वीकृत Scope Attestation आवश्यक है।',
    assistantEyebrow: 'गाइड असिस्टेंट · दस्तावेज़-आधारित',
    assistantTitle: 'वेब, मोबाइल, स्कोप, सबूत या डेटाबेस के बारे में पूछें',
    assistantPlaceholder: 'अपना प्रश्न हिंदी, अंग्रेज़ी, उर्दू, अरबी या स्पेनिश में लिखें...',
    askBtn: 'पूछें',
    asking: 'खोज रहा है...',
    referenceLabel: 'संदर्भ',
    modeOffline: 'लोकल फ़ॉलबैक',
    mobileEyebrow: 'वेब और मोबाइल एक्सेस',
    mobileTitle: 'डेस्कटॉप, मोबाइल PWA या Android (Capacitor) पर चलाएँ',
    mobileSteps: [
      'वेब ऐप: किसी भी ब्राउज़र में ऐप खोलें और Requester, Responder, Auditor या Admin के रूप में साइन इन करें।',
      'मोबाइल PWA: Android Chrome या iOS Safari में खोलें और "Add to Home Screen / Install App" चुनें।',
      'Android APK (Capacitor): `breachwyre-frontend` में `npm run build`, `npx cap add android` और `npx cap sync android` चलाएँ।',
    ],
    suggestions: [
      'Scope Attestation कैसे सबमिट और स्वीकृत करें?',
      'मोबाइल (Android / iOS) पर BreachWyre कैसे इंस्टॉल करें?',
      'SHA-256 सत्यापन वास्तव में क्या साबित करता है?',
      'डेटाबेस को SQLite से PostgreSQL में कैसे बदलें?',
    ],
    workflows: [
      {
        idx: '01',
        tag: 'पेनटेस्ट',
        title: 'वेब और API पेनिट्रेशन टेस्टिंग',
        desc: 'अनुमत डोमेन/IP के लिए Scope Attestation सबमिट करें। एडमिन स्वीकृति के बाद रिस्पॉन्डर निष्कर्ष दर्ज करता है।',
        cta: 'वर्कफ़्लो खोलें',
      },
      {
        idx: '02',
        tag: 'ट्राइएज',
        title: 'साइबर घटना ट्राइएज',
        desc: 'ऑटो-रिडैक्शन और पोस्ट-अपलोड SHA-256 जांच के साथ लॉग जोड़ें और WebSocket चैट में समन्वय करें।',
        cta: 'ट्राइएज खोलें',
      },
      {
        idx: '03',
        tag: 'हार्डनिंग',
        title: 'क्लाउड और सर्वर हार्डनिंग',
        desc: 'स्वीकृत दायरे में पोर्ट, एक्सेस कंट्रोल और MFA सुरक्षा की समीक्षा करें।',
        cta: 'हार्डनिंग खोलें',
      },
      {
        idx: '04',
        tag: 'प्रशिक्षण',
        title: 'जागरूकता और CISA KEV',
        desc: 'फ़िशिंग अभ्यास हल करें और Offline Fallback Cache के साथ CISA KEV सलाह देखें।',
        cta: 'जागरूकता हब खोलें',
        target: 'awareness',
      },
    ],
  },
  ar: {
    eyebrow: 'دليل الويب والجوال · متعدد اللغات',
    title: 'دليل سير العمل الأمني وتطبيق الجوال',
    subtitle:
      'نطاق أكاديمي / تجريبي: يتطلب أي فحص فعلي أو فرز حوادث تفويضاً خطياً صريحاً وإقرار نطاق (Scope Attestation) معتمداً من المسؤول.',
    assistantEyebrow: 'مساعد الدليل · مستند إلى الكود',
    assistantTitle: 'اسأل عن الويب أو الجوال أو النطاق أو الأدلة أو قاعدة البيانات',
    assistantPlaceholder: 'اكتب سؤالك بالعربية أو الإنجليزية أو الأردية أو الهندية أو الإسبانية...',
    askBtn: 'اسأل المساعد',
    asking: 'جارٍ البحث...',
    referenceLabel: 'المرجع',
    modeOffline: 'وضع احتياطي محلي',
    mobileEyebrow: 'تشغيل الويب والجوال',
    mobileTitle: 'استخدم BreachWyre على الويب أو PWA أو Android (Capacitor)',
    mobileSteps: [
      'تطبيق الويب: افتح المنصة في المتصفح وسجل الدخول بدور Requester أو Responder أو Auditor أو Admin.',
      'تطبيق الجوال (PWA): افتح الرابط في Chrome أو Safari واضغط "إضافة إلى الشاشة الرئيسية / تثبيت التطبيق".',
      'حزمة Android (Capacitor): نفذ `npm run build` ثم `npx cap add android` و`npx cap sync android` داخل `breachwyre-frontend`.',
    ],
    suggestions: [
      'كيف أقدم إقرار النطاق (Scope Attestation) وأحصل على الموافقة؟',
      'كيف أثبت BreachWyre كتطبيق جوال على Android أو iOS؟',
      'ماذا يثبت التحقق عبر SHA-256 فعلياً؟',
      'كيف أغير قاعدة البيانات من SQLite إلى PostgreSQL؟',
    ],
    workflows: [
      {
        idx: '01',
        tag: 'فحص استباقي',
        title: 'اختبار اختراق الويب والواجهات',
        desc: 'أرسل إقرار النطاق أولاً؛ وبعد اعتماد المسؤول يباشر المختص توثيق النتائج.',
        cta: 'فتح سير العمل',
      },
      {
        idx: '02',
        tag: 'فرز الحوادث',
        title: 'فرز الحوادث السيبرانية',
        desc: 'أرفق السجلات مع إخفاء الأسرار وفحص SHA-256 بعد الرفع وتواصل عبر WebSocket.',
        cta: 'فتح الفرز',
      },
      {
        idx: '03',
        tag: 'تحصين',
        title: 'تحصين الخوادم والسحابة',
        desc: 'مراجعة المنافذ المكشوفة وضوابط الوصول ضمن النطاق المعتمد.',
        cta: 'فتح التحصين',
      },
      {
        idx: '04',
        tag: 'توعية',
        title: 'التوعية السيبرانية وCISA KEV',
        desc: 'تدرب على اكتشاف التصيد وتصفح تنبيهات CISA مع دعم التخزين الاحتياطي.',
        cta: 'فتح مركز التوعية',
        target: 'awareness',
      },
    ],
  },
  es: {
    eyebrow: 'GUÍA WEB Y MÓVIL · MULTILINGÜE',
    title: 'Guía de seguridad y uso móvil',
    subtitle:
      'Alcance académico / demo: cualquier prueba o triaje en vivo requiere autorización escrita explícita y una Atestación de Alcance aprobada por un administrador.',
    assistantEyebrow: 'ASISTENTE DE GUÍA · BASADO EN DOCUMENTACIÓN',
    assistantTitle: 'Consulta sobre Web, Móvil, Alcance, Evidencia o Base de Datos',
    assistantPlaceholder: 'Escribe tu pregunta en español, inglés, urdu, hindi o árabe...',
    askBtn: 'Consultar',
    asking: 'Consultando...',
    referenceLabel: 'REFERENCIA',
    modeOffline: 'RESPALDO LOCAL',
    mobileEyebrow: 'ACCESO WEB Y MÓVIL',
    mobileTitle: 'Ejecuta BreachWyre en Desktop, PWA o Android (Capacitor)',
    mobileSteps: [
      'Aplicación Web: abre la URL HTTPS y accede como Requester, Responder, Auditor o Admin.',
      'App Móvil PWA: abre el sitio en Chrome (Android) o Safari (iOS) y pulsa "Añadir a pantalla de inicio / Instalar app".',
      'APK Android (Capacitor): ejecuta `npm run build`, `npx cap add android` y `npx cap sync android` dentro de `breachwyre-frontend`.',
    ],
    suggestions: [
      '¿Cómo envío y apruebo una Atestación de Alcance?',
      '¿Cómo instalo BreachWyre en móvil Android o iOS?',
      '¿Qué demuestra realmente la verificación SHA-256?',
      '¿Cómo cambio la base de datos de SQLite a PostgreSQL?',
    ],
    workflows: [
      {
        idx: '01',
        tag: 'PROACTIVO',
        title: 'Pentesting Web y API',
        desc: 'Envía una Atestación de Alcance con tus dominios o CIDRs; tras aprobación del admin, el responder registra hallazgos.',
        cta: 'Abrir flujo',
      },
      {
        idx: '02',
        tag: 'TRIAJE',
        title: 'Triaje de Incidentes',
        desc: 'Adjunta registros con redacción automática, verificación SHA-256 post-subida y chat WebSocket con recuperación.',
        cta: 'Abrir triaje',
      },
      {
        idx: '03',
        tag: 'HARDENING',
        title: 'Endurecimiento Cloud y Servidores',
        desc: 'Revisa puertos expuestos, permisos y controles de acceso dentro del alcance autorizado.',
        cta: 'Abrir hardening',
      },
      {
        idx: '04',
        tag: 'FORMACIÓN',
        title: 'Concienciación y CISA KEV',
        desc: 'Practica escenarios de phishing y consulta avisos CISA KEV con caché offline explícita.',
        cta: 'Abrir centro',
        target: 'awareness',
      },
    ],
  },
};
