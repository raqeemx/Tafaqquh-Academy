export const PRIVACY_VERSION = "2026-12-12.adults-v1";

const isolatedTest =
  process.env.NEXT_PUBLIC_APP_ENV === "local" &&
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID === "demo-tafaqquh" &&
  process.env.NEXT_PUBLIC_FIREBASE_USE_EMULATORS === "true";
const production =
  process.env.NEXT_PUBLIC_APP_ENV === "production" &&
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID === "tafaqquh-academy" &&
  process.env.NEXT_PUBLIC_FIREBASE_USE_EMULATORS !== "true" &&
  process.env.NEXT_PUBLIC_FIREBASE_AUTH_ENABLED === "true";

export const privacyDetails = {
  controller: "جمعية أنصار السنة المحمدية بدمرو",
  contact: "tafaqquh-academy@proton.me",
  retention:
    "الطلبات المرفوضة والحسابات أو الطلبات غير المكتملة: 90 يومًا. حسابات الطلاب: طوال العلاقة التعليمية وحتى 12 شهرًا بعد انتهائها. سجلات التدقيق والموافقات: حتى 24 شهرًا بعد انتهاء العلاقة أو المعالجة، ما لم يلزم سند قانوني للاحتفاظ مدة أطول.",
};

// The owner must approve this exact text and satisfy the launch checklist.
// This build-time flag does not open Firestore by itself.
export function isPrivacyApproved() {
  return (
    (production || isolatedTest) &&
    process.env.NEXT_PUBLIC_PRIVACY_POLICY_APPROVED === "true" &&
    process.env.NEXT_PUBLIC_PRIVACY_APPROVED_VERSION === PRIVACY_VERSION
  );
}

// A private, owner-managed record makes closing admission independent of a redeploy.
export const ADMISSIONS_CONTROL = "system/admissions";
export function isAdmissionsOpen(data: Record<string, unknown> | undefined) {
  return data?.open === true && data.policyVersion === PRIVACY_VERSION;
}
export function consentWithdrawn(data: Record<string, unknown> | undefined) {
  return data !== undefined && Object.prototype.hasOwnProperty.call(data, "consentWithdrawnAt");
}
export function hasCurrentConsent(data: Record<string, unknown> | undefined) {
  return data?.consentVersion === PRIVACY_VERSION &&
    data.transferConsented === true &&
    !consentWithdrawn(data);
}
