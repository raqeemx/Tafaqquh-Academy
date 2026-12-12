import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/features/auth/login-form";
import { ADMISSIONS_CONTROL, isAdmissionsOpen, isPrivacyApproved, privacyDetails } from "@/lib/privacy/policy";
import { getAdminServices } from "@/lib/firebase/admin";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "إنشاء حساب طالب",
  robots: { index: false, follow: false },
};

export default async function Register() {
  let registrationOpen = false;
  if (isPrivacyApproved()) {
    try {
      const gate = await getAdminServices().db.doc(ADMISSIONS_CONTROL).get();
      registrationOpen = isAdmissionsOpen(gate.data());
    } catch {
      // A missing or unavailable gate never exposes the signup form.
    }
  }
  return (
    <div className="container page-space">
      <section className="login-card auth-single">
        <span className="eyebrow">بداية رحلتك</span>
        <h1>إنشاء حساب طالب</h1>
        <section aria-label="شروط التسجيل">
          <h2>18 سنة فأكثر</h2>
          <p>التسجيل الذاتي للبالغين فقط. يلزم إقرار السن وتأكيد البريد
            وموافقتا الخصوصية ونقل البيانات ومراجعة الإدارة قبل إتاحة
            الدروس. لا يُقبل من هم دون 18 عامًا.</p>
        </section>
        {registrationOpen ? (
          <LoginForm mode="register" />
        ) : (
          <>
            <div className="notice" role="status">
              التسجيل غير متاح حاليًا. لا تُرسل بياناتك.
            </div>
            <button className="button button-primary" type="button" disabled>
              إنشاء حساب طالب
            </button>
            <Link href="/privacy">اطّلع على سياسة الخصوصية</Link>
            <p>للاستفسارات العامة فقط:{" "}
              <a href={"mailto:" + privacyDetails.contact} dir="ltr">{privacyDetails.contact}</a>
              . لا ترسل وثائق هوية أو بيانات شخصية عبر البريد العام.
            </p>
            <Link href="/login">لديك حساب؟ سجّل الدخول</Link>
          </>
        )}
      </section>
    </div>
  );
}
