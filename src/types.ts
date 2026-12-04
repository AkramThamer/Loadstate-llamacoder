export type UnitStatus = "مؤجرة" | "شاغرة" | "تحت الصيانة";
export type RentStatus = "غير مدفوع" | "مدفوع جزئيًا" | "مدفوع بالكامل" | "متأخر";
export type BillStatus = "غير مدفوعة" | "مدفوعة جزئيًا" | "مدفوعة" | "متأخرة";
export type DebtStatus = "مفتوح" | "مسدد جزئيًا" | "مسدد بالكامل";
export type UtilityType = "كهرباء" | "مياه";

export interface Unit {
  id: string;
  unitNumber: string;
  floor: string;
  monthlyRent: number;
  status: UnitStatus;
  tenantName: string;
  tenantPhone: string;
  notes: string;
}

export interface RentRecord {
  id: string;
  unitId: string;
  unitLabel: string;
  tenantName: string;
  rentMonth: string;
  dueDate: string;
  amount: number;
  paidAmount: number;
  status: RentStatus;
  notes: string;
}

export interface UtilityBill {
  id: string;
  utilityType: UtilityType;
  unitId: string | null;
  unitLabel: string;
  billingMonth: string;
  dueDate: string;
  totalAmount: number;
  paidAmount: number;
  status: BillStatus;
  notes: string;
  previousReading?: number;
  currentReading?: number;
  consumption?: number;
  ratePerUnit?: number;
}

export interface MessageTemplates {
  rent: string;
  bill: string;
  payment: string;
  debt: string;
}

export interface AppSettings {
  messageTemplates?: MessageTemplates;
  debtReminderEnabled?: boolean;
  debtReminderDays?: number;
  debtReminderTime?: string;
  googleDriveClientId?: string;
}

export interface Debt {
  id: string;
  personName: string;
  phone?: string;
  unitLabel: string;
  debtType: string;
  originalAmount: number;
  paidAmount: number;
  dueDate: string;
  description: string;
  status: DebtStatus;
}

export interface Payment {
  id: string;
  type: "تحصيل إيجار" | "دفع كهرباء" | "دفع مياه" | "تسديد دين";
  amount: number;
  date: string;
  unitLabel: string;
  personName: string;
  method: string;
  notes: string;
}

export interface AppState {
  units: Unit[];
  rents: RentRecord[];
  bills: UtilityBill[];
  debts: Debt[];
  payments: Payment[];
  settings?: AppSettings;
}

export function rentStatus(amount: number, paid: number): RentStatus {
  if (paid <= 0) return "غير مدفوع";
  if (paid >= amount) return "مدفوع بالكامل";
  return "مدفوع جزئيًا";
}

export function billStatus(total: number, paid: number): BillStatus {
  if (paid <= 0) return "غير مدفوعة";
  if (paid >= total) return "مدفوعة";
  return "مدفوعة جزئيًا";
}

export function debtStatus(original: number, paid: number): DebtStatus {
  if (paid <= 0) return "مفتوح";
  if (paid >= original) return "مسدد بالكامل";
  return "مسدد جزئيًا";
}

export function fmt(n: number): string {
  return new Intl.NumberFormat("ar-EG").format(Math.round(n));
}