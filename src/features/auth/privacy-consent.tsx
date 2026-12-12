import Link from "next/link";
import { PRIVACY_VERSION, isPrivacyApproved, privacyDetails } from "@/lib/privacy/policy";

export function ConsentCheckbox({ disabled = false }: { disabled?: boolean }) {
  return (
    <div className="consent-block">
      <label className="consent-check">
        <input
          type="checkbox"
          name="consent"
          required
          disabled={disabled || !isPrivacyApproved()}
        />
        <span>
          قرأت{" "}
          <Link href="/privacy" target="_blank" rel="noopener noreferrer">
            سياسة الخصوصية
          </Link>{" "}
          وأوافق صراحةً على معالجة اسمي وبريدي وبيانات حسابي وإقرار السن
          وطلب التسجيل والالتحاق بالبرامج لدى {privacyDetails.controller}،
          للأغراض والمدد المحددة في السياسة. وقد تدل بيانات الالتحاق
          بالبرامج الشرعية على اهتمامات دينية.
        </span>
      </label>
      <label className="consent-check">
        <input
          type="checkbox"
          name="transferConsent"
          required
          disabled={disabled || !isPrivacyApproved()}
        />
        <span>
          أوافق صراحةً على نقل بيانات الحساب والطلب ومعالجتها خارج مصر
          لتشغيل الأكاديمية، بما في ذلك Firebase Authentication في الولايات
          المتحدة وCloud Firestore في برلين، ألمانيا، واستضافة Vercel وفق
          مواقع المعالجة الموضحة في السياسة.
        </span>
      </label>
      <p className="quiet">
        إصدار الموافقة: {PRIVACY_VERSION}. يحفظ وقت الموافقتين مع طلبك.
        يمكنك رفض التسجيل أو سحب الموافقة من مساحة الطالب أو مراسلة
        { " " }<bdi>{privacyDetails.contact}</bdi>.
      </p>
      {!isPrivacyApproved() && (
        <p className="notice">
          التسجيل وتجديد الموافقة متوقفان إلى حين اعتماد الإصدار الحالي.
        </p>
      )}
    </div>
  );
}
