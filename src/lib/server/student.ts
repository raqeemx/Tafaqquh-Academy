import "server-only";
import { ApiError, identity } from "./api";
import { PRIVACY_VERSION, isPrivacyApproved } from "@/lib/privacy/policy";
export async function acceptedStudent(request: Request) {
  const context = await identity(request);
  if (!isPrivacyApproved())
    throw new ApiError(403, "الوصول التعليمي متوقف حتى استكمال متطلبات التسجيل والخصوصية.");
  const profile = await context.db.doc(`students/${context.token.uid}`).get();
  if (profile.data()?.status !== "approved")
    throw new ApiError(403, "يتطلب المحتوى قبول طلب التسجيل.");
  if (profile.data()?.adultDeclared !== true || profile.data()?.adultAgeReviewed !== true)
    throw new ApiError(403, "يلزم التحقق من الأهلية العمرية قبل إتاحة المحتوى.");
  if (profile.data()?.consentVersion !== PRIVACY_VERSION)
    throw new ApiError(403, "يرجى مراجعة سياسة الخصوصية وتأكيد الموافقة.");
  return context;
}
