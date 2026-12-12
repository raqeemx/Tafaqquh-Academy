export type StudentRow = {
  uid: string;
  displayName: string;
  email: string;
  status: string;
  createdAt: string | null;
  consentVersion: string;
  transferConsented: boolean;
  consentWithdrawn: boolean;
  adultDeclared: boolean;
  adultAgeReviewed: boolean;
  version: string;
};
export type Program = { id: string; title: string };
export type Overview = {
  actor: { uid: string; email: string };
  counts: Record<string, number>;
  programs: Program[];
};
export type AuditRow = {
  id: string;
  studentUid: string;
  actorUid: string;
  actorEmail: string;
  action: string;
  from: string;
  to: string;
  reason: string;
  programId: string | null;
  at: string | null;
};
export const statusLabels: Record<string, string> = {
  pending: "قيد المراجعة",
  approved: "مقبول",
  rejected: "مرفوض",
  suspended: "معلّق",
};
export const actionLabels: Record<string, string> = {
  "drive-import": "استيراد تسجيل",
  "library-cleanup": "تنظيف سجلات المكتبة المنتهية",
  "drive-sync": "مزامنة فهرس تسجيل",
  "catalog-create": "إنشاء محتوى",
  "catalog-update": "تعديل محتوى",
  "settings-update": "تعديل الإعدادات",
  approve: "قبول التسجيل",
  reject: "رفض التسجيل",
  suspend: "تعليق الوصول",
  enroll: "إتاحة برنامج",
  unenroll: "إيقاف برنامج",
};
