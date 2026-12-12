# تشغيل أكاديمية تفقّه على Firebase Spark وVercel

القرار: عدم تفعيل Cloud Billing أو ترقية المشروع إلى Blaze. تبقى الاستضافة على الموقع الموجود https://tafaqquh-academy.vercel.app ومشروع Firebase الموجود tafaqquh-academy، دون Staging أو قواعد بيانات إضافية. تتيح Spark مصادقة البريد وكلمة المرور وFirestore ضمن حصتها المجانية. لا تعتمد هذه المرحلة على Cloud Functions أو App Hosting أو Cloud Storage أو Drive.

تتطلب إرشادات Google لإعداد Workload Identity Federation التحقق من تفعيل الفوترة. لذلك يدعم التطبيق بديلًا صريحًا هو Firebase Admin SDK باستخدام حساب خدمة محدود الصلاحيات. هذا البديل يستخدم مفتاحًا طويل العمر، وهو أكثر عرضة لخطر التسريب من OIDC. لا يُنشأ المفتاح إلا بموافقة مالك المشروع، وإذا حظرته سياسة المؤسسة أو اشترطت Google الفوترة فلا تتجاوز الحظر. لا تمنح Owner أو Editor أو Firebase Admin أو تستخدم حساب firebase-adminsdk الافتراضي واسع الصلاحيات.

> لتفعيل التسجيل الذاتي للبالغين، راجع أولًا [دليل الإطلاق والخصوصية](privacy-guardian-launch.md). يبقى نشر القواعد وفتح بوابة القبول واعتماد الإصدار خطوات مستقلة.

## المرحلة 1 — إعداد Firebase قبل فتح التسجيل

- افتح [Authentication](https://console.firebase.google.com/project/tafaqquh-academy/authentication)، وتحقق من Email/Password ومن Authorized domains، وراجع سياسة كلمات المرور وتحقق البريد وإعادة التعيين وحدود إساءة الاستخدام.
- افتح [Firestore](https://console.firebase.google.com/project/tafaqquh-academy/firestore). تحقق من وجود قاعدة البيانات الحالية في Standard edition وموقعها وقواعدها وفهارسها. لا تنشئ قاعدة أخرى. قارن القواعد الفعلية مع firestore.rules والفهارس مع firestore.indexes.json من main بعد المراجعة. لا تستخدم test mode أو قواعد عامة. لا تغيّر القواعد الفعلية قبل مراجعة المالك، ولا تحذف الفهارس الموجودة دون تحقق.
- اقرأ [سياسة الخصوصية](https://tafaqquh-academy.vercel.app/privacy) وأكمل الجهة المسؤولة ووسيلة التواصل ومدد الاحتفاظ وموقع حفظ البيانات. اعتمدها قبل تفعيل نموذج تسجيل الطلاب. لا يعتبر تعطيل النموذج منعًا لإنشاء Auth مباشرة إذا كان المزود مفتوحًا؛ راجع App Check/حدود Firebase وإساءة الاستخدام.

## المرحلة 2 — حساب خدمة مخصص

على Google Cloud Console لمشروع tafaqquh-academy:
1. في [Roles](https://console.cloud.google.com/iam-admin/roles?project=tafaqquh-academy)، أنشئ أو تحقق من دور مخصص بعنوان Academy Runtime Data Access ومعرّف academyRuntimeDataAccess. استخدم **فقط** الأذونات في docs/staging-runtime-role.yaml (اسم تاريخي؛ لا ينشئ Staging):
   - firebaseauth.users.get
   - datastore.databases.get
   - datastore.entities.get
   - datastore.entities.list
   - datastore.entities.create
   - datastore.entities.update
   - datastore.entities.delete

   راجع docs/runtime-iam.md. صلاحية الحذف على نطاق قاعدة البيانات، وليست مقيدة بمسارات التطبيق. تحقق من النطاق ومن الأدوار الموروثة.
2. في [Service Accounts](https://console.cloud.google.com/iam-admin/serviceaccounts?project=tafaqquh-academy)، أنشئ أو تحقق من وجود الحساب academy-vercel-runtime@tafaqquh-academy.iam.gserviceaccount.com. اربط الدور المحدود فقط. لا تمنح الحساب إدارة IAM أو Auth أو القواعد. لا تعطّل أو تعدّل حسابات خدمة Firebase المُدارة.
3. راجع سياسة أمان المؤسسة وأذوناتك وأمان حسابات GitHub وVercel قبل إصدار مفتاح. اشترط مراجعة التغييرات على main، وفحوص الجودة والأسرار، وحماية الحسابات بالمصادقة الثنائية. إتاحة سر الإنتاج لكود البناء تعني أن من يملك تغيير الكود المنشور قد يستطيع الوصول إليه.
4. بعد الموافقة الصريحة، من الحساب المخصص فقط، اختر Keys > Add key > Create new key > JSON. لا تستخدم حساب SDK الافتراضي. لا ترسل المفتاح في دردشة أو تذكرة أو ملف Git. إذا ظهرت سياسة تمنع إصدار المفتاح أو مطالبة بربط الفوترة، توقف ولا تغيّر السياسة أو الخطة تلقائيًا.

## المرحلة 3 — إعداد Vercel (Production فقط)

في [Environment Variables](https://vercel.com/rqeems-projects/tafaqquh-academy/settings/environment-variables)، أضف FIREBASE_ADMIN_AUTH_MODE بقيمة service-account. بعد مراجعة الكود المنشور، أضف FIREBASE_ADMIN_SERVICE_ACCOUNT_JSON كمتغير **Sensitive** في Production فقط؛ الصق محتويات JSON من ملف الحساب المخصص مباشرةً في إعدادات Vercel دون إظهارها أو مشاركتها. لا تستخدم NEXT_PUBLIC_ أو Preview أو Development للمفتاح، ولا تستخدم GOOGLE_APPLICATION_CREDENTIALS. احفظ الملف المؤقت بطريقة آمنة واحذف النسخ غير اللازمة. لا تنقل متغيرات OIDC الثلاثة إلى وضع service-account. لا يقرأ الكود مفتاحًا تلقائيًا عند فشل OIDC.

إعدادات الموقع العامة موجودة أصلًا ويجب التحقق منها، ومنها APP_ENV وNEXT_PUBLIC_APP_ENV وAPP_ORIGIN وFIREBASE_PROJECT_ID ومعرفات NEXT_PUBLIC_FIREBASE_*. لا تتجاوز حاجز البناء. لا تشغّل FIREBASE_ADMIN_ENABLED وNEXT_PUBLIC_FIREBASE_AUTH_ENABLED قبل تحقق القواعد والهوية. أبقِ NEXT_PUBLIC_PRIVACY_POLICY_APPROVED=false حتى الموافقة. لا تضع مفتاحًا في .env.example أو ملفات المشروع أو الاختبارات.

## المرحلة 4 — اختبار الإدارة ثم التسجيل

جهّز أول مدير بحساب مملوك للمالك وبريد مؤكد وإجراء bootstrap الموثق في docs/admin.md. لا تسمح بترقية حساب من واجهة الطالب. تحقق من نجاح الدخول إلى /admin ورفض المستخدم العادي، والقراءة والمعاملات وعمليات الحذف على بيانات اصطناعية فقط. راقب حصص Firebase وأخطاء Vercel دون طباعة أجسام الطلبات أو رموز الدخول. اختبر تدوير المفتاح وتوثيق إلغائه قبل الإطلاق؛ إذا تسرب، عطّله وراجع سجلات الوصول، مع الانتباه إلى الاعتمادات المؤقتة الصادرة سابقًا.

بعد اعتماد سياسة الخصوصية وتفعيلها، اختبر تسجيل طالب تملكه وتأكيد بريده والقبول وإسناد برنامج ثم سحب صلاحياته. لا تستخدم بيانات طلاب حقيقيين قبل اكتمال هذه الاختبارات. لا تغير أعلام Drive ولا صلاحيات أرشيفه.

الحصة المجانية لـ Firestore Standard: 50 ألف قراءة و20 ألف كتابة و20 ألف حذف يوميًا، و1 GiB تخزين، و10 GiB نقل صادر شهريًا. قد تتوقف الخدمة عند تجاوز الحدود. لا تفعّل TTL أو PITR أو النسخ الاحتياطي المدفوع. راجع حدود Auth وVercel أيضًا. لم تُنشأ موارد أو مفاتيح أو أدوار سحابية بهذا التعديل، ولم يُختبر الاتصال الحقيقي حتى الآن.

المراجع:
- https://firebase.google.com/docs/admin/setup
- https://firebase.google.com/docs/firestore/pricing
- https://cloud.google.com/iam/docs/keys-create-delete
- https://cloud.google.com/iam/docs/workload-identity-federation-with-other-providers
- https://vercel.com/docs/environment-variables/sensitive-environment-variables
