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
              التسجيل غير متاح حاليًا. لا تُرسل بياناتك أو بيانات طفلك.
              نستكمل إجراءات الخصوصية والتحقق من العمر وموافقة ولي الأمر.
            </div>
            <section aria-label="مسارات التسجيل المرتقبة" className="steps">
              <article>
                <h2>18 سنة فأكثر</h2>
                <p>مسار التسجيل الشخصي بعد اعتماد الآلية والتحقق المناسب من العمر.</p>
              </article>
              <article>
                <h2>من 15 إلى أقل من 18 سنة</h2>
                <p>مسار يتضمن تقديم موافقة ولي الأمر والتحقق منها.</p>
              </article>
              <article>
                <h2>أقل من 15 سنة</h2>
                <p>يتولى ولي الأمر تقديم الموافقة قبل جمع بيانات الطفل.</p>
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
              . لا ترسل بيانات طفل أو وثائق هوية عبر البريد العام.
            </p>
            <Link href="/login">لديك حساب؟ سجّل الدخول</Link>
          </>
        )}
      </section>
    </div>
  );
}
