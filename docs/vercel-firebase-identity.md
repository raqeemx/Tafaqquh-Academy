# هوية تشغيل Firebase من Vercel بدون مفاتيح دائمة

**هذا المسار اختياري وغير معتمد لخطة Spark الحالية.** تشترط إرشادات Google للتحضير له تفعيل الفوترة. لا تفعّل الفوترة؛ اتبع [دليل Spark](spark-vercel-activation.md) بدلًا منه.

هذه آلية الربط المقترحة للمشروع الحالي فقط، وليست إثباتًا أن IAM أو Firestore في السحابة جاهزان. لا تنفذ أي أمر قبل مراجعة المالك. لا تنشئ مشروع Firebase آخر ولا تفعل الفوترة. إذا تطلب إعداد ما خطة مدفوعة فتوقف.

## الإعدادات المعتمدة

| العنصر | القيمة |
| --- | --- |
| مشروع Google Cloud | tafaqquh-academy |
| رقم المشروع | 1030580627418 |
| مشروع Vercel | tafaqquh-academy |
| مساحة Vercel | rqeems-projects |
| اسم هوية التشغيل المقترح | academy-vercel-runtime |
| البريد المتوقع للهوية | academy-vercel-runtime@tafaqquh-academy.iam.gserviceaccount.com |
| نطاق إصدار OIDC | https://oidc.vercel.com/rqeems-projects |
| الجمهور | https://vercel.com/rqeems-projects |
| subject | owner:rqeems-projects:project:tafaqquh-academy:environment:production |

يحتاج المالك إلى التحقق من أن Secure Backend Access / OIDC Federation مفعل في Vercel وأن issuer mode هو Team. لا تمنح بيئات preview وdevelopment ثقة إنتاجية.

## إعداد Google Cloud (يتطلب إجراءً من المالك)

من IAM & Admin في مشروع tafaqquh-academy:
1. تحقق من وجود قاعدة Firestore وقواعدها والفهارس، ومن إعداد Authentication. تحقق من أن الخدمات اللازمة مفعلة، ومنها IAM وIAM Credentials وSecurity Token Service؛ لا تغيّر الفوترة.
2. أنشئ حساب خدمة مخصصًا باسم academy-vercel-runtime، **بلا مفتاح**. راجع الدور المخصص في docs/staging-runtime-role.yaml (الاسم تاريخي، لا ينشئ Staging) وdocs/runtime-iam.md. استخدم أقل صلاحيات فعلية مطلوبة؛ لا تستخدم Owner أو Editor أو Firebase Admin. تحقق من الأدوار الموروثة ومن نطاق قاعدة البيانات. هوية الإدارة البشرية منفصلة.
3. أنشئ Workload Identity Pool ومعرّفًا مثل vercel-academy، ومزود OIDC باسم vercel-production. عيّن issuer وaudience المذكورين أعلاه. عيّن google.subject = assertion.sub. اجعل شرط المزود يقبل هوية المشروع الثابتة والبيئة الإنتاجية فقط:

    assertion.sub == 'owner:rqeems-projects:project:tafaqquh-academy:environment:production' &&
    assertion.owner_id == 'team_vAajUsIqGImEWiMtvVZym1Ox' &&
    assertion.project_id == 'prj_RkbnLVgDPEyOGjxMtKV8uDvxPHZj' &&
    assertion.environment == 'production'

4. على حساب الخدمة المحدد فقط، امنح roles/iam.workloadIdentityUser لهذا العضو، مع استبدال POOL_ID بمعرّف الـpool الفعلي:

    principal://iam.googleapis.com/projects/1030580627418/locations/global/workloadIdentityPools/POOL_ID/subject/owner:rqeems-projects:project:tafaqquh-academy:environment:production

راجع شرط المزود والعضو والأدوار معًا. لا تمنح تجمعًا كاملًا أو كل مشاريع Vercel صلاحية الانتحال. لا تطبع أو تشارك رموز OIDC أو مفاتيح الحساب.

## Vercel

أضف المتغيرات التالية إلى Production فقط (معرفات لا أسرار):
- FIREBASE_ADMIN_AUTH_MODE: federation
- GCP_SERVICE_ACCOUNT_EMAIL: academy-vercel-runtime@tafaqquh-academy.iam.gserviceaccount.com
- GCP_WORKLOAD_IDENTITY_POOL_ID: المعرف الذي أنشأه المالك.
- GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID: المعرف الذي أنشأه المالك.

لا تستخدم GOOGLE_APPLICATION_CREDENTIALS ولا ملفات JSON أو مفتاح خاص. يقرأ الخادم رمز x-vercel-oidc-token داخل سياق طلب Next.js عند الحاجة إليه. فحص claims المحلي ليس تحقق توقيع؛ Google STS يتحقق من التوقيع وشرط المزود ثم تصدر Google IAM Credentials اعتمادًا قصير العمر. يستخدم Auth وFirestore الهوية نفسها. لا تُعاد الرموز إلى العميل.

## التشغيل والتحقق

- أبقِ DRIVE_ENABLED وDRIVE_MEDIA_ENABLED على false. لا يتغير مشروع Firebase ولا مسار قواعد النشر المحظورة.
- أبقِ NEXT_PUBLIC_PRIVACY_POLICY_APPROVED على false حتى اعتماد النص وبيانات الجهة والتواصل والاحتفاظ. راجع أن Vercel هو مضيف التطبيق وأن Firebase مسؤول عن المصادقة والبيانات. تعطيل نموذج التسجيل لا يوقف بالضرورة إنشاء حسابات عبر Firebase Auth مباشرةً؛ راجع حماية إساءة التسجيل وإعدادات المزود والقواعد.
- بعد التحقق من القواعد والصلاحيات، فعّل Auth وAdmin للإنتاج فقط دون فتح نموذج التسجيل، واختبر بحساب مسؤول موثوق موجود أو أعده وفق docs/admin.md. تحقق من البريد، ورفض غير المدير، ثم القراءة والمعاملة والحذف المقيد ببيانات اصطناعية فقط.
- لا تعتبر نجاح البناء أو الاختبارات المحلية إثباتًا أن الربط الحقيقي نجح. تحقق من تجدد الرمز بعد انتهاء صلاحيته ومن رفض بيئات غير الإنتاج ومن أن هوية التشغيل لا تستطيع إدارة IAM أو حذف مستخدمي Auth.
- بعد اعتماد السياسة واختبار المدير، افتح نموذج التسجيل واختبر حساب طالب مملوكًا لك من pending إلى approved، وسحب صلاحياته، قبل الإطلاق.

مراجع: https://vercel.com/docs/oidc/gcp ، https://vercel.com/docs/oidc/reference ، https://cloud.google.com/iam/docs/workload-identity-federation-with-other-providers
