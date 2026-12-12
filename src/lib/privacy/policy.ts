// The legacy consent version remains valid only for isolated emulator tests.
// Do not migrate existing records to the draft version without fresh consent.
export const PRIVACY_VERSION = "2026-10-26.v1";
export const PRIVACY_DRAFT_VERSION = "2026-12-12.adults-draft-v3";

const isolatedLegacyTest =
  process.env.NEXT_PUBLIC_APP_ENV === "local" &&
  process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID === "demo-tafaqquh" &&
  process.env.NEXT_PUBLIC_FIREBASE_USE_EMULATORS === "true";

export const privacyDetails = isolatedLegacyTest
  ? {
      controller: process.env.NEXT_PUBLIC_PRIVACY_CONTROLLER ?? "",
      contact: process.env.NEXT_PUBLIC_PRIVACY_CONTACT ?? "",
      retention: process.env.NEXT_PUBLIC_PRIVACY_RETENTION ?? "",
    }
  : {
      controller: "جمعية أنصار السنة المحمدية بدمرو",
      contact: "tafaqquh-academy@proton.me",
      retention:
        "الطلبات المرفوضة وغير المكتملة: 90 يومًا. حسابات الطلاب: طوال العلاقة التعليمية وحتى 12 شهرًا بعد انتهائها. سجلات التدقيق والموافقات: حتى 24 شهرًا بعد انتهائها، ما لم يلزم سند قانوني للاحتفاظ مدة أطول.",
    };

// An environment flag must never turn the legacy self-signup flow into live
// registration. A separate reviewed implementation is required for age
// verification for adults, lawful transfers and withdrawal.
export function isPrivacyApproved() {
  return (
    isolatedLegacyTest &&
    process.env.NEXT_PUBLIC_PRIVACY_POLICY_APPROVED === "true" &&
    Object.values(privacyDetails).every((value) => value.trim().length > 0)
  );
}
