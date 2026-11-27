import type { AppState } from "@/types";

export function seedState(): AppState {
  const now = new Date();
  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevKey = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, "0")}`;

  const u1 = crypto.randomUUID();
  const u2 = crypto.randomUUID();
  const u3 = crypto.randomUUID();

  return {
    units: [
      {
        id: u1,
        unitNumber: "1",
        floor: "الأول",
        monthlyRent: 50000,
        status: "مؤجرة",
        tenantName: "أحمد سالم",
        tenantPhone: "0910000001",
        notes: "عقد سنوي",
      },
      {
        id: u2,
        unitNumber: "2",
        floor: "الأول",
        monthlyRent: 45000,
        status: "مؤجرة",
        tenantName: "منى عبد الله",
        tenantPhone: "0910000002",
        notes: "",
      },
      {
        id: u3,
        unitNumber: "3",
        floor: "الثاني",
        monthlyRent: 55000,
        status: "شاغرة",
        tenantName: "",
        tenantPhone: "",
        notes: "بحاجة لدهان",
      },
    ],
    rents: [
      {
        id: crypto.randomUUID(),
        unitId: u1,
        unitLabel: "شقة 1",
        tenantName: "أحمد سالم",
        rentMonth: monthKey,
        dueDate: `${monthKey}-05`,
        amount: 50000,
        paidAmount: 30000,
        status: "مدفوع جزئيًا",
        notes: "",
      },
      {
        id: crypto.randomUUID(),
        unitId: u2,
        unitLabel: "شقة 2",
        tenantName: "منى عبد الله",
        rentMonth: monthKey,
        dueDate: `${monthKey}-05`,
        amount: 45000,
        paidAmount: 0,
        status: "غير مدفوع",
        notes: "",
      },
      {
        id: crypto.randomUUID(),
        unitId: u1,
        unitLabel: "شقة 1",
        tenantName: "أحمد سالم",
        rentMonth: prevKey,
        dueDate: `${prevKey}-05`,
        amount: 50000,
        paidAmount: 50000,
        status: "مدفوع بالكامل",
        notes: "",
      },
    ],
    bills: [
      {
        id: crypto.randomUUID(),
        utilityType: "كهرباء",
        unitId: u1,
        unitLabel: "شقة 1",
        billingMonth: monthKey,
        dueDate: `${monthKey}-20`,
        totalAmount: 12000,
        paidAmount: 0,
        status: "غير مدفوعة",
        notes: "",
      },
      {
        id: crypto.randomUUID(),
        utilityType: "مياه",
        unitId: null,
        unitLabel: "العمارة",
        billingMonth: monthKey,
        dueDate: `${monthKey}-25`,
        totalAmount: 8000,
        paidAmount: 8000,
        status: "مدفوعة",
        notes: "فاتورة مشتركة",
      },
    ],
    debts: [
      {
        id: crypto.randomUUID(),
        personName: "خالد يوسف",
        unitLabel: "شقة 2",
        debtType: "دين إيجار سابق",
        originalAmount: 20000,
        paidAmount: 5000,
        dueDate: `${monthKey}-30`,
        description: "متأخرات إيجار",
        status: "مسدد جزئيًا",
      },
    ],
    payments: [
      {
        id: crypto.randomUUID(),
        type: "تحصيل إيجار",
        amount: 30000,
        date: `${monthKey}-08`,
        unitLabel: "شقة 1",
        personName: "أحمد سالم",
        method: "نقدًا",
        notes: "دفعة جزئية",
      },
    ],
  };
}