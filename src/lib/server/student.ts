import "server-only";
import { ApiError, identity } from "./api";
import { ADMISSIONS_CONTROL, isAdmissionsOpen, isPrivacyApproved, hasCurrentConsent } from "@/lib/privacy/policy";
export async function acceptedStudent(request: Request) {
  const context = await identity(request);
  if (!isPrivacyApproved())
    throw new ApiError(403, "الوصول التعليمي متوقف حتى اعتماد الخصوصية.");
  const [gate, profile] = await context.db.getAll(
    context.db.doc(ADMISSIONS_CONTROL),
    context.db.doc(`students/${context.token.uid}`),
  );
  if (!isAdmissionsOpen(gate.data()))
    throw new ApiError(403, "الوصول التعليمي متوقف حاليًا.");
  if (profile.data()?.status !== "approved")
    throw new ApiError(403, "يتطلب المحتوى قبول طلب التسجيل.");
  if (profile.data()?.adultDeclared !== true || profile.data()?.adultAgeReviewed !== true)
    throw new ApiError(403, "يلزم التحقق من الأهلية العمرية قبل إتاحة المحتوى.");
  if (!hasCurrentConsent(profile.data()))
    throw new ApiError(403, "يلزم وجود موافقة خصوصية ونقل بيانات سارية وغير مسحوبة.");
  return context;
}
