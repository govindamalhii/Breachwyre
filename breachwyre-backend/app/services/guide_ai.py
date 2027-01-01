"""Multilingual retrieval-grounded Web & Mobile Guide Assistant.

Design notes (for FYP transparency):
- Uses pure-Python TF-IDF cosine + keyword matching over curated, versioned
  platform documentation entries across 5 languages (en, ur, hi, ar, es).
- Grounded strictly in actual BreachWyre capabilities (RBAC, Scope Attestations,
  post-upload SHA-256 integrity, WebSocket case chat, CISA KEV cache, PWA/Capacitor
  mobile usage) so it never fabricates unimplemented features.
- Optionally supports an external OpenAI-compatible LLM refinement only if
  LLM_API_KEY is explicitly configured in environment variables.
"""

import math
import os
import re
from collections import Counter
from typing import Dict, List, Optional, Tuple

import requests

SUPPORTED_LANGUAGES = {
    "en": {"label": "English", "dir": "ltr"},
    "ur": {"label": "اردو", "dir": "rtl"},
    "hi": {"label": "हिन्दी", "dir": "ltr"},
    "ar": {"label": "العربية", "dir": "rtl"},
    "es": {"label": "Español", "dir": "ltr"},
}

KB_ENTRIES: List[Dict] = [
    {
        "id": "scope-attestation",
        "keywords": [
            "scope", "attestation", "allowlist", "domain", "ip", "cidr", "approve",
            "authorization", "permission", "pentest", "target", "start", "create",
            "دائرہ", "اجازت", "اسکوپ", "تصدیق", "अनुमति", "स्कोप", "نطاق", "تفويض", "alcance", "autorización",
        ],
        "reference": "POST /api/scopes · POST /api/scopes/{id}/approve · app/services/scope.py",
        "answers": {
            "en": (
                "Before creating a case or starting an active assessment, the requester must submit a Scope Attestation "
                "with target domains or public IPv4/CIDR ranges, an expiration timestamp, ownership proof, and an explicit "
                "checkbox attestation. An admin must approve it before the case can be created or moved to In Progress."
            ),
            "ur": (
                "کوئی بھی کیس بنانے یا ٹیسٹنگ شروع کرنے سے پہلے ریکوئیسٹر کو 'Attest Scope' کے ذریعے ٹارگٹ ڈومین یا پبلک IP/CIDR، "
                "میعاد ختم ہونے کی تاریخ، اور ملکیت کا ثبوت جمع کرانا ضروری ہے۔ ایڈمن کی منظوری کے بعد ہی کیس بنایا یا شروع کیا جا سکتا ہے۔"
            ),
            "hi": (
                "कोई भी केस बनाने या जांच शुरू करने से पहले रिक्वेस्टर को 'Attest Scope' में मान्य डोमेन या पब्लिक IP/CIDR, "
                "समाप्ति समय और स्वामित्व प्रमाण देना होगा। एडमिन की स्वीकृति के बाद ही केस बनाया या शुरू किया जा सकता है।"
            ),
            "ar": (
                "قبل إنشاء أي حالة أو بدء الفحص، يجب على مقدم الطلب تقديم إقرار النطاق (Scope Attestation) متضمناً النطاقات أو عناوين IP العامة المسموح بها وتاريخ الانتهاء وإثبات الملكية، ويجب موافقة المسؤول (Admin) عليه أولاً."
            ),
            "es": (
                "Antes de crear un caso o iniciar una evaluación, el solicitante debe enviar una Atestación de Alcance "
                "con dominios o rangos IP/CIDR públicos permitidos, fecha de expiración y prueba de titularidad. Un administrador debe aprobarla primero."
            ),
        },
    },
    {
        "id": "rbac-roles",
        "keywords": [
            "role", "rbac", "403", "forbidden", "idor", "admin", "responder", "requester",
            "auditor", "register", "login", "approval", "denied",
            "کردار", "رسائی", "منع", "ایڈمن", "भूमिका", "पहुँच", "أدوار", "صلاحيات", "rol", "permiso",
        ],
        "reference": "app/core/security.py · app/routers/auth.py",
        "answers": {
            "en": (
                "BreachWyre enforces 4 roles: requester (self-registers for instant workspace access to create scopes, open cases, upload logs, "
                "mark findings Fixed, and chat), responder (self-registers with a primary security specialty and waits for admin approval before "
                "triaging assigned cases and logging findings), auditor (read-only access across cases, scopes, and audit logs), and admin. "
                "Cross-user access or auditor mutations are rejected with HTTP 403."
            ),
            "ur": (
                "BreachWyre میں چار کردار ہیں: requester (فوری رجسٹریشن کے بعد اپنے اسکوپ اور کیس بناتا ہے، شواہد اپلوڈ کرتا ہے اور چیٹ کرتا ہے)، "
                "responder (سیکیورٹی اسپیشلٹی منتخب کر کے اپلائی کرتا ہے اور ایڈمن کی منظوری کے بعد تفویض کردہ کیس سنبھالتا ہے)، "
                "auditor (صرف پڑھنے کی رسائی، کوئی تبدیلی نہیں کر سکتا)، اور admin۔ غیر مجاز رسائی پر HTTP 403 آتا ہے۔"
            ),
            "hi": (
                "BreachWyre में 4 भूमिकाएँ हैं: requester (तुरंत पंजीकरण कर अपना स्कोप, केस, लॉग अपलोड और चैट कर सकता है), "
                "responder (प्राथमिक सुरक्षा विशेषज्ञता चुनकर आवेदन करता है और एडमिन की मंज़ूरी के बाद सौंपे गए केस संभालता है), "
                "auditor (केवल पढ़ने की अनुमति), और admin। अनधिकृत या IDOR प्रयासों को HTTP 403 से रोका जाता है।"
            ),
            "ar": (
                "يطبق BreachWyre أربعة أدوار: requester (يحصل على وصول فوري لإنشاء النطاقات والحالات الخاصة به والدردشة)، "
                "وresponder (يختار تخصصه الأمني وينتظر موافقة المسؤول قبل معالجة الحالات المسندة)، "
                "وauditor (قراءة فقط)، وadmin. يتم رفض أي وصول غير مصرح به برمز HTTP 403."
            ),
            "es": (
                "BreachWyre aplica 4 roles: requester (se registra con acceso inmediato para crear alcances, casos y usar el chat), "
                "responder (selecciona su especialidad y espera aprobación del admin antes de atender casos), "
                "auditor (solo lectura) y admin. Los intentos no autorizados reciben HTTP 403."
            ),
        },
    },
    {
        "id": "evidence-sha256",
        "keywords": [
            "evidence", "file", "upload", "sha256", "sha-256", "hash", "verify", "tamper",
            "redaction", "pii", "secret", "log", "attachment",
            "شواہد", "فائل", "ہیش", "تصدیق", "सबूत", "फ़ाइल", "हैश", "أدلة", "ملف", "تجزئة", "evidencia", "archivo",
        ],
        "reference": "POST /api/attachments/{id}/verify · app/services/storage.py · app/services/redaction.py",
        "answers": {
            "en": (
                "Text/log uploads pass through deterministic regex & Luhn redaction (masking AWS keys, JWTs, Bearer tokens, PEM keys, "
                "passwords, emails, SSNs, and card numbers), then are hashed with SHA-256 and saved in isolated object storage separate from SQL metadata. "
                "Click 'Verify SHA-256' to re-hash stored bytes. Note: this proves post-upload integrity only, not pre-upload authenticity or legal admissibility."
            ),
            "ur": (
                "ٹیکسٹ/لاگ فائلز اپلوڈ ہونے پر خودکار ریڈیکشن (AWS keys، پاس ورڈز، ای میلز، JWT وغیرہ چھپانے) کے بعد SHA-256 ہیش بنا کر محفوظ اسٹوریج میں رکھی جاتی ہیں۔ "
                "'Verify SHA-256' بٹن سے دوبارہ جانچ کی جا سکتی ہے۔ یاد رہے کہ یہ صرف اپلوڈ کے بعد کی سالمیت ثابت کرتا ہے، قانونی عدالتی ثبوت یا اپلوڈ سے پہلے کی اصلیت نہیں۔"
            ),
            "hi": (
                "टेक्स्ट/लॉग अपलोड पहले संवेदनशील जानकारी (AWS कुंजी, पासवर्ड, ईमेल, JWT आदि) को मास्क करते हैं, फिर SHA-256 हैश के साथ अलग ऑब्जेक्ट स्टोरेज में सहेजे जाते हैं। "
                "'Verify SHA-256' से पोस्ट-अपलोड अखंडता जांची जा सकती है (यह अपलोड से पहले की प्रामाणिकता या कानूनी प्रमाण नहीं है)।"
            ),
            "ar": (
                "تمر الملفات النصية والسجلات بفحص تلقائي لإخفاء الأسرار والبيانات الحساسة، ثم تُحسب بصمة SHA-256 وتُحفظ في تخزين معزول. يثبت زر 'Verify SHA-256' سلامة الملف بعد الرفع فقط، ولا يثبت صحته قبل الرفع أو مقبوليته القانونية."
            ),
            "es": (
                "Los registros de texto pasan por redacción de secretos/PII (claves AWS, JWT, contraseñas, correos) antes de calcular su SHA-256 "
                "y guardarse en almacenamiento aislado. 'Verify SHA-256' verifica la integridad posterior a la subida, no la autenticidad previa ni la validez legal."
            ),
        },
    },
    {
        "id": "mobile-flutter-pwa",
        "keywords": [
            "mobile", "android", "ios", "apk", "app", "pwa", "install", "phone", "flutter",
            "offline", "bottom", "screen", "server",
            "موبائل", "فون", "ایپ", "انسٹال", "فلٹر", "मोबाइल", "ऐप", "इंस्टॉल", "موبايل", "تطبيق", "هاتف", "móvil", "aplicación",
        ],
        "reference": "breachwyre-mobile/ · breachwyre-frontend/public/manifest.json",
        "answers": {
            "en": (
                "You can run BreachWyre on mobile in two ways: (1) Native Flutter Android App (`breachwyre-mobile`): install the release APK "
                "for animated triage dashboards, Requester/Responder signup, live War Room chat, SHA-256 verification, CISA KEV offline cache, "
                "and this 5-language AI Guide; or (2) Web / PWA: open the HTTPS site in Chrome (Android) or Safari (iOS) and tap 'Add to Home Screen'."
            ),
            "ur": (
                "آپ موبائل پر BreachWyre دو طریقوں سے چلا سکتے ہیں: (1) نیٹو Flutter اینڈرائیڈ ایپ (`breachwyre-mobile`): ریلیز APK انسٹال کریں "
                "جس میں Requester/Responder سائن اپ، لائیو وار روم چیٹ، SHA-256 ویریفکیشن، CISA KEV آف لائن کیش، اور 5 زبانوں والا AI گائیڈ شامل ہے؛ "
                "یا (2) ویب / PWA: کروم یا سفاری میں ویب سائٹ کھول کر 'Add to Home Screen' دبائیں۔"
            ),
            "hi": (
                "मोबाइल पर BreachWyre दो तरह से चलता है: (1) नेटिव Flutter Android ऐप (`breachwyre-mobile`): रिलीज़ APK इंस्टॉल करें जिसमें "
                "Requester/Responder साइनअप, लाइव वॉर रूम चैट, SHA-256 सत्यापन, CISA KEV ऑफ़लाइन कैश और बहुभाषी AI गाइड शामिल है; "
                "या (2) Web / PWA: Android Chrome या iOS Safari में साइट खोलकर 'Add to Home Screen' चुनें।"
            ),
            "ar": (
                "يمكنك تشغيل BreachWyre على الجوال بطريقتين: (1) تطبيق Android الأصلي بـ Flutter (`breachwyre-mobile`): ثبّت ملف APK للاستفادة من التسجيل كـ Requester أو Responder، ودردشة غرفة العمليات الفورية، وفحص SHA-256، والمساعد متعدد اللغات؛ "
                "أو (2) تطبيق الويب التقدمي (PWA): افتح الموقع في المتصفح واختر 'إضافة إلى الشاشة الرئيسية'."
            ),
            "es": (
                "Puedes usar BreachWyre en móvil de dos formas: (1) App nativa Android en Flutter (`breachwyre-mobile`): instala el APK "
                "con chat War Room en tiempo real, verificación SHA-256, caché offline CISA KEV y guía en 5 idiomas; "
                "o (2) Web / PWA: abre la URL HTTPS en Chrome o Safari y pulsa 'Añadir a pantalla de inicio'."
            ),
        },
    },
    {
        "id": "database-setup",
        "keywords": [
            "database", "db", "postgres", "postgresql", "sqlite", "neon", "supabase", "migration",
            "schema", "table", "audit_logs", "env", "database_url",
            "ڈیٹابیس", "پوسٹگریس", "تبدیل", "डेटाबेस", "टेबल", "قاعدة البيانات", "جدول", "base de datos", "tabla",
        ],
        "reference": "breachwyre-backend/app/core/config.py · breachwyre-backend/app/models/database.py · DATABASE_GUIDE.md",
        "answers": {
            "en": (
                "By default, local development uses SQLite (`sqlite:///./breachwyre.db`) configured in `app/core/config.py`. "
                "To switch to PostgreSQL (Neon, Railway, or Supabase), set `DATABASE_URL=postgresql://...` in `breachwyre-backend/.env` and restart. "
                "`init_database()` creates all tables and installs `audit_logs` immutability triggers automatically on startup."
            ),
            "ur": (
                "ڈیفالٹ طور پر لوکل ڈیولپمنٹ میں SQLite (`breachwyre.db`) استعمال ہوتا ہے۔ PostgreSQL (Neon یا Railway) پر منتقل کرنے کے لیے "
                "`breachwyre-backend/.env` میں `DATABASE_URL=postgresql://...` سیٹ کریں اور سرور دوبارہ چلائیں؛ `init_database()` خودکار طریقے سے تمام ٹیبلز اور `audit_logs` ٹرگرز بنا دیتا ہے۔"
            ),
            "hi": (
                "डिफ़ॉल्ट रूप से लोकल सेटअप में SQLite (`breachwyre.db`) चलता है। PostgreSQL (Neon/Railway/Supabase) पर बदलने के लिए "
                "`breachwyre-backend/.env` में `DATABASE_URL=postgresql://...` सेट करें और बैकएंड रीस्टार्ट करें; `init_database()` सभी टेबल और `audit_logs` ट्रिगर अपने आप बना देता है।"
            ),
            "ar": (
                "افتراضياً يعمل النظام محلياً بقاعدة SQLite (`breachwyre.db`). للتحويل إلى PostgreSQL (مثل Neon أو Supabase)، ضع `DATABASE_URL=postgresql://...` في `breachwyre-backend/.env` وأعد التشغيل؛ وستنشئ الدالة `init_database()` الجداول والمشغلات تلقائياً."
            ),
            "es": (
                "Por defecto, el entorno local usa SQLite (`breachwyre.db`). Para cambiar a PostgreSQL (Neon, Railway o Supabase), define "
                "`DATABASE_URL=postgresql://...` en `breachwyre-backend/.env` y reinicia; `init_database()` crea tablas y triggers automáticamente."
            ),
        },
    },
    {
        "id": "war-room-chat-kev",
        "keywords": [
            "chat", "websocket", "ws", "reconnect", "backfill", "seq", "cisa", "kev", "offline",
            "fallback", "cache", "threat",
            "چیٹ", "ویب ساکٹ", "آف لائن", "चैट", "ऑफ़लाइन", "دردشة", "تخزين", "reconexión",
        ],
        "reference": "app/routers/chat.py · app/services/threat_intel.py · utils/threatFallback.js",
        "answers": {
            "en": (
                "Case chat uses JWT-authenticated WebSockets (`/api/cases/{id}/ws`) with monotonic sequence IDs (`seq`) so reconnecting clients "
                "automatically backfill missed messages (`last_seq`), plus a REST fallback if proxies block WebSockets. "
                "The CISA KEV feed retries transient failures with backoff and switches to an explicit 'Offline / Fallback Cache' badge when offline."
            ),
            "ur": (
                "کیس چیٹ میں JWT سے محفوظ WebSocket استعمال ہوتا ہے جس میں `seq` نمبرنگ ہے تاکہ کنکشن دوبارہ جڑنے پر چھوٹے ہوئے پیغامات خودکار واپس مل جائیں، "
                "اور موبائل نیٹ ورک پر REST بیک اپ بھی موجود ہے۔ CISA KEV فیڈ آف لائن ہونے پر واضح 'Offline / Fallback Cache' بیج دکھاتا ہے۔"
            ),
            "hi": (
                "केस चैट JWT-सत्यापित WebSocket और `seq` नंबरिंग का उपयोग करता है ताकि रीकनेक्ट होने पर छूटे हुए संदेश अपने आप वापस मिल जाएँ, साथ में REST फ़ॉलबैक भी है। "
                "CISA KEV फ़ीड ऑफ़लाइन होने पर स्पष्ट 'Offline / Fallback Cache' बैज दिखाता है।"
            ),
            "ar": (
                "تستخدم دردشة الحالة WebSocket مصادقاً بـ JWT مع أرقام تسلسلية (`seq`) لاستعادة الرسائل الفائتة عند إعادة الاتصال، مع بديل REST. كما يعرض موجز CISA KEV شارة 'Offline / Fallback Cache' عند انقطاع الاتصال."
            ),
            "es": (
                "El chat de casos usa WebSockets autenticados con JWT y secuencias (`seq`) para recuperar mensajes tras reconexiones, con respaldo REST. "
                "El feed CISA KEV muestra explícitamente la insignia 'Offline / Fallback Cache' si no hay conexión."
            ),
        },
    },
    {
        "id": "out-of-scope",
        "keywords": [
            "escrow", "payment", "stripe", "money", "sandbox", "secbert", "merkle", "vetted",
            "billing", "price", "fee",
            "ادائیگی", "ایسکرو", "قیمت", "भुगतान", "एस्क्रो", "دفع", "ضمان", "pago", "precio",
        ],
        "reference": "ARCHITECTURE_FYP.md · LegalPage.jsx",
        "answers": {
            "en": (
                "Out of Scope / Future Work: BreachWyre is an academic FYP prototype and does not include real-money escrow, Stripe/payment gateways, "
                "Docker malware detonation sandboxes, fine-tuned SecBERT ML models, Merkle-tree certificates, or third-party SOC vetting."
            ),
            "ur": (
                "دائرہ کار سے باہر (Out of Scope): BreachWyre ایک تعلیمی FYP پروٹوٹائپ ہے؛ اس میں پیسوں کا ایسکرو، پیمنٹ گیٹ وے، میلویئر سینڈباکس، "
                "SecBERT ماڈل، یا تھرڈ پارٹی SOC ویریفکیشن شامل نہیں ہے۔"
            ),
            "hi": (
                "कार्यक्षेत्र से बाहर (Out of Scope): BreachWyre एक शैक्षणिक FYP प्रोटोटाइप है; इसमें एस्क्रो/भुगतान गेटवे, डॉकर मैलवेयर सैंडबॉक्स, "
                "SecBERT ML मॉडल या थर्ड-पार्टी SOC वेटिंग शामिल नहीं है।"
            ),
            "ar": (
                "خارج النطاق (Out of Scope): BreachWyre نموذج أولي أكاديمي لمشروع التخرج ولا يتضمن بوابات دفع أو ضمان مالي أو حاويات تفجير البرمجيات الخبيثة أو نماذج SecBERT."
            ),
            "es": (
                "Fuera de alcance: BreachWyre es un prototipo académico de Proyecto de Fin de Carrera y no incluye pagos, depósito en garantía (escrow), "
                "sandboxes Docker de malware, modelos SecBERT ni verificación comercial SOC."
            ),
        },
    },
]

DEFAULT_SUGGESTIONS: Dict[str, List[str]] = {
    "en": [
        "How do Requester and Responder registration differ?",
        "How do I submit and approve a Scope Attestation?",
        "How do I run the Flutter Android app and War Room chat?",
        "What does SHA-256 verification actually prove?",
    ],
    "ur": [
        "Requester اور Responder رجسٹریشن میں کیا فرق ہے؟",
        "اسکوپ کی تصدیق (Scope Attestation) کیسے جمع اور منظور کرائیں؟",
        "Flutter اینڈرائیڈ ایپ اور وار روم چیٹ کیسے چلائیں؟",
        "SHA-256 تصدیق واقعی کیا ثابت کرتی ہے؟",
    ],
    "hi": [
        "Requester और Responder पंजीकरण में क्या अंतर है?",
        "Scope Attestation कैसे सबमिट और स्वीकृत करें?",
        "Flutter Android ऐप और वॉर रूम चैट कैसे चलाएँ?",
        "SHA-256 सत्यापन वास्तव में क्या साबित करता है?",
    ],
    "ar": [
        "ما الفرق بين تسجيل Requester وResponder؟",
        "كيف أقدم إقرار النطاق (Scope Attestation) وأحصل على الموافقة؟",
        "كيف أستخدم تطبيق Android (Flutter) ودردشة غرفة العمليات؟",
        "ماذا يثبت التحقق عبر SHA-256 فعلياً؟",
    ],
    "es": [
        "¿En qué se diferencian el registro de Requester y Responder?",
        "¿Cómo envío y apruebo una Atestación de Alcance?",
        "¿Cómo uso la app Android en Flutter y el chat War Room?",
        "¿Qué demuestra realmente la verificación SHA-256?",
    ],
}


def detect_language(text: str, explicit_lang: Optional[str] = None) -> str:
    if explicit_lang and explicit_lang.lower().strip() in SUPPORTED_LANGUAGES:
        return explicit_lang.lower().strip()
    if any("\u0600" <= ch <= "\u06FF" for ch in text):
        # Distinguish Urdu-specific letters (ٹ ڈ ڑ ے ں ہ) from Arabic
        if any(ch in text for ch in "ٹڈڑںےہپچژگ"):
            return "ur"
        return "ar"
    if any("\u0900" <= ch <= "\u097F" for ch in text):
        return "hi"
    return "en"


def _tokenize(text: str) -> List[str]:
    return re.findall(r"[\w\u0600-\u06FF\u0900-\u097F-]+", (text or "").lower())


def _score_entries(query: str) -> List[Tuple[float, Dict]]:
    q_tokens = _tokenize(query)
    if not q_tokens:
        return []
    q_counts = Counter(q_tokens)

    # Build document token bags using keywords + English answer text for broad cross-lingual recall
    docs: List[List[str]] = []
    for entry in KB_ENTRIES:
        bag = list(entry["keywords"]) + _tokenize(entry["answers"]["en"])
        for lang_ans in entry["answers"].values():
            bag.extend(_tokenize(lang_ans))
        docs.append(bag)

    n_docs = len(docs)
    df: Counter = Counter()
    for bag in docs:
        for tok in set(bag):
            df[tok] += 1

    scored: List[Tuple[float, Dict]] = []
    for idx, entry in enumerate(KB_ENTRIES):
        doc_counts = Counter(docs[idx])
        score = 0.0
        for tok, q_tf in q_counts.items():
            if tok in doc_counts:
                idf = math.log((n_docs + 1) / (df[tok] + 1)) + 1.0
                kw_boost = 2.5 if tok in entry["keywords"] else 1.0
                score += q_tf * (1.0 + math.log(doc_counts[tok])) * idf * kw_boost
        if score > 0:
            scored.append((score, entry))

    scored.sort(key=lambda item: item[0], reverse=True)
    return scored


def _optional_llm_refine(query: str, language: str, context_text: str, reference: str) -> Optional[str]:
    api_key = os.getenv("LLM_API_KEY", "").strip()
    if not api_key:
        return None
    base_url = os.getenv("LLM_BASE_URL", "https://api.openai.com/v1").rstrip("/")
    model = os.getenv("LLM_MODEL", "gpt-4o-mini")
    try:
        resp = requests.post(
            f"{base_url}/chat/completions",
            headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
            json={
                "model": model,
                "temperature": 0.2,
                "max_tokens": 280,
                "messages": [
                    {
                        "role": "system",
                        "content": (
                            f"You are the BreachWyre documentation guide. Reply strictly in language '{language}'. "
                            "Answer ONLY using the provided grounded reference facts; never invent escrow, payments, "
                            "SecBERT, Docker sandboxes, or unverified specialist claims."
                        ),
                    },
                    {
                        "role": "user",
                        "content": f"Question: {query}\n\nGrounded Reference ({reference}):\n{context_text}",
                    },
                ],
            },
            timeout=6,
        )
        if resp.status_code == 200:
            content = resp.json().get("choices", [{}])[0].get("message", {}).get("content", "").strip()
            if content:
                return content
    except Exception:
        return None
    return None


def answer_guide_question(question: str, language: Optional[str] = None) -> dict:
    """Return a multilingual, grounded answer referencing actual BreachWyre modules."""
    lang = detect_language(question, language)
    scored = _score_entries(question)

    if not scored:
        fallback_entry = KB_ENTRIES[0]
        base_answer = fallback_entry["answers"][lang]
        return {
            "language": lang,
            "direction": SUPPORTED_LANGUAGES[lang]["dir"],
            "mode": "retrieval-fallback",
            "topic": fallback_entry["id"],
            "reference": fallback_entry["reference"],
            "answer": base_answer,
            "suggestions": DEFAULT_SUGGESTIONS[lang],
        }

    top_score, top_entry = scored[0]
    base_answer = top_entry["answers"][lang]
    if len(scored) > 1 and scored[1][0] >= top_score * 0.72:
        secondary = scored[1][1]
        base_answer = f"{base_answer}\n\n{secondary['answers'][lang]}"
        ref = f"{top_entry['reference']} | {secondary['reference']}"
    else:
        ref = top_entry["reference"]

    refined = _optional_llm_refine(question, lang, base_answer, ref)
    return {
        "language": lang,
        "direction": SUPPORTED_LANGUAGES[lang]["dir"],
        "mode": "llm-grounded" if refined else "retrieval",
        "topic": top_entry["id"],
        "reference": ref,
        "answer": refined or base_answer,
        "suggestions": DEFAULT_SUGGESTIONS[lang],
    }
