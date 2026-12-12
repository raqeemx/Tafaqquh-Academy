import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/features/auth/login-form";
import { isPrivacyApproved, privacyDetails } from "@/lib/privacy/policy";

export const metadata: Metadata = {
  title: "إنشاء حساب طالب",
  robots: { index: false, follow: false },
};

export default function Register() {
  return (
    <div className="container page-space">
      <section className="login-card auth-single">
        <span className="eyebrow">بداية رحلتك</span>
        <h1>إنشاء حساب طالب</h1>
        {isPrivacyApproved() ? (
          <>
            <p>اختبار محلي ببيانات اصطناعية فقط.</p>
            <LoginForm mode="register" />
          </>
        ) : (
          <>
            <div className="notice" role="status">
              التسجيل غير متاح حاليًا. لا تُرسل بياناتك. نستكمل إجراءات
              الخصوصية والتحقق من أهلية البالغين.
            </div>
            <section aria-label="شروط التسجيل" className="steps">
              <article>
                <h2>18 سنة فأكثر</h2>
                <p>
                  التسجيل للبالغين فقط. يلزم إقرار السن والتحقق من الأهلية
                  العمرية وتأكيد البريد ومراجعة الإدارة. لا يُقبل من هم دون
                  18 عامًا.
                </p>
              </article>
            </section>
            <button className="button button-primary" type="button" disabled>
              إنشاء حساب طالب
            </button>
            <Link href="/privacy">اطّلع على مسودة سياسة الخصوصية</Link>
            <p>
              للاستفسارات العامة فقط:{" "}
              <a href={"mailto:" + privacyDetails.contact} dir="ltr">
                {privacyDetails.contact}
              </a>
              . لا ترسل وثائق هوية أو بيانات شخصية عبر البريد العام.
            </p>
            <Link href="/login">لديك حساب؟ سجّل الدخول</Link>
          </>
        )}
      </section>
    </div>
  );
}
