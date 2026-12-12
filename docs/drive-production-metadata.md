# ربط أرشيف المحاضرات في الإنتاج — الفهرسة فقط

## النطاق

أنشأ المالك حساب خدمة `academy-drive-reader@tafaqquh-academy.iam.gserviceaccount.com` وأكد مشاركة مجلد الأرشيف معه بصفة Viewer مع إبقاء الوصول العام Restricted. لا نستخدم حساب Google الشخصي، ولا ننشئ مفتاحًا جديدًا. لم تُقرأ ملفات فعلية بعد. يظل الحساب بلا أدوار على مستوى مشروع Firebase، ولا يشارك المالك معه أي مجلد آخر.

يستخدم الخادم مفتاح هوية Vercel الحالية المخصص لـFirebase والمحفوظ كسر في Production فقط، مع تحقق الهوية الموجود أصلًا. يطلب رمز OAuth قصير الأجل (600 ثانية) باسم حساب القراءة بواسطة IAM Credentials. نطاق الرمز في الكود drive.metadata.readonly. لا يرسل المفتاح أو الرمز إلى المتصفح، ولا يسجل استجابات أخطاء الاعتماد. لا يتم تحميل تسجيل أو تغيير مشاركة أو نقل ملف. الرموز ليست قيدًا غير قابل للتجاوز بالنسبة لمن يملك صلاحية IAM لإصدارها؛ يستطيع صاحب getAccessToken طلب نطاق آخر لهوية القارئ. لذلك يجب إبقاء القارئ Viewer للمجلد المقصود فقط، دون أدوار إضافية أو مشاركة أوسع، وتقييد إدارة أسرار الإنتاج.

## الإعداد بصلاحية مالك Google Cloud

بعد موافقة المالك، في المشروع الحالي فقط، تأكد أن الحسابين موجودان، وفعّل IAM Service Account Credentials API. أنشئ دورًا مخصصًا لا يتضمن سوى iam.serviceAccounts.getAccessToken، واربطه بهوية التشغيل على **حساب القارئ نفسه**، وليس على مستوى المشروع. لا تستخدم roles/owner أو editor أو دور Token Creator على المشروع. لا تمنح القارئ وصولًا إلى Firestore أو Firebase Auth. لا تنشئ مفاتيح، ولا تطبع رموز الوصول.

```bash
P=tafaqquh-academy
READER=academy-drive-reader@$P.iam.gserviceaccount.com
RUNTIME=academy-vercel-runtime@$P.iam.gserviceaccount.com
gcloud services enable iamcredentials.googleapis.com --project="$P"
gcloud iam roles create academyDriveTokenIssuer --project="$P" --title="Academy Drive Token Issuer" --stage=GA --permissions=iam.serviceAccounts.getAccessToken
gcloud iam service-accounts add-iam-policy-binding "$READER" --project="$P" --member="serviceAccount:$RUNTIME" --role="projects/$P/roles/academyDriveTokenIssuer" --condition=None
```

إذا كان الدور موجودًا مسبقًا، تحقق من أن includedPermissions تحتوي فقط على iam.serviceAccounts.getAccessToken قبل إعادة استخدامه. تحقق من الارتباط بقراءة IAM policy لحساب القارئ. لا تغيّر IAM إن لم يكن المشروع أو الهوية مطابقين. إذا طلبت الخدمة الفوترة، توقف ولا تربط حساب فوترة تلقائيًا.

## بعد اجتياز CI والدمج المراجع

في Vercel Production فقط، وعلى المشروع الحالي:
- DRIVE_PROVIDER=google
- DRIVE_AUTH_MODE=impersonation
- DRIVE_ALLOWED_ROOTS=<معرف المجلد المعتمد الوحيد، دون رابط أو فواصل>
- DRIVE_ENABLED=true
- DRIVE_MEDIA_ENABLED=false

لا تحفظ معرّف الأرشيف أو بيانات اعتماده في المستودع العام. لا تستخدم متغير NEXT_PUBLIC ولا OAuth secrets ولا ملف GOOGLE_APPLICATION_CREDENTIALS. يجب أن تكون هوية Firebase المخصصة الموجودة مفعّلة ومطابقة، وتبقى كل إعدادات المصادقة والقبول وقواعد Firestore دون تغيير. لا يُسمح بالتشغيل في preview ولا باستخدام حساب بديل عند فشل الاعتماد. لا يُسمح بتفعيل DRIVE_MEDIA_ENABLED في هذا الإصدار حتى لو تغيرت البيئة.

أعد النشر من main المراجع فقط، ثم من حساب المدير افتح /admin/library. تحقق من ظهور المجلد الصحيح أولًا، دون فهرسة الأرشيف بكامله. تحقق أن طلبًا مجهولًا أو طالبًا لا يستطيع قراءة واجهة الإدارة، ثم جرّب فهرسة مجلد فرعي صغير ومراجعة الأسماء والتصنيف. تذكر أن المعاينة تكتب metadata في Firestore، ولا تنسخ الصوت أو الفيديو؛ اجعل الدروس مسودات حتى مراجعتها. حدود المعاينة 250 مجلدًا و10000 تسجيل وليست سقفًا لحصص Spark اليومية؛ ابدأ بدفعات محدودة وتحقق من الاستهلاك. لا تبدأ فهرسة آلية دورية ولا تنشر محتوى قبل المراجعة.

## التراجع وحدود الإطلاق

تعطيل DRIVE_ENABLED ثم إعادة النشر يوقف الوصول للفهرسة عبر الموقع. لإيقاف التفويض من Google، احذف ارتباط الدور المحدد من حساب القارئ أو أزل مشاركته من المجلد؛ قد تبقى الرموز الصادرة فعالة حتى انتهاء صلاحيتها. المعاينات الموجودة في Firestore تحتاج إجراء التنظيف الموثق، ولا يُحذف المصدر في Google Drive.

تختبر CI تكوين العميل والمفاتيح الاصطناعية وحواجز الإنتاج والنطاقات ومحاكيات الفهرسة. لا يثبت ذلك نجاح إصدار رمز حقيقي أو قراءة المجلد أو ملاءمة الحصص. يلزم اختبار إنتاج صغير بعد الإذن. لا تتطلب هذه التغييرات تفعيل الفوترة برمجيًا، لكنها لا تضمن السعة أو ملاءمة خطة الاستضافة.

مراجعة حقوق استخدام الأرشيف والخصوصية لازمة قبل الإتاحة للطلاب؛ سياسة الخصوصية الحالية تشير إلى أن ربط Drive والتشغيل غير مفعّلين، ويجب مراجعة صياغتها قبل إطلاق الخدمة (خصوصًا قبل تشغيل التسجيلات). لا تغير هذه المهمة إصدار موافقة الطلاب. لا تُفتح خدمات التشغيل أو المتابعة تلقائيًا.

المراجع: https://cloud.google.com/docs/authentication/use-service-account-impersonation ؛ https://cloud.google.com/iam/docs/reference/credentials/rest/v1/projects.serviceAccounts/generateAccessToken ؛ https://cloud.google.com/iam/docs/service-account-permissions ؛ https://developers.google.com/workspace/drive/api/guides/api-specific-auth
