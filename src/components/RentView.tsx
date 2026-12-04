import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { fmt, rentStatus, type AppState, type Payment } from "@/types";
import { toast } from "sonner";
import { Plus, Coins, Wand2, MessageCircle, MessageSquareText } from "lucide-react";
import { whatsappUrl, smsUrl } from "@/lib/messaging";

interface Props {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  addPayment: (p: Omit<Payment, "id">) => void;
}

function currentMonth() {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}`;
}

function TenantMessageActions({ phone, message }: { phone: string; message: string }) {
  const whatsapp = whatsappUrl(phone, message);
  const sms = smsUrl(phone, message);
  if (!whatsapp && !sms) return null;
  return (
    <div className="flex items-center gap-2">
      {whatsapp && <a href={whatsapp} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-50 px-3 text-xs font-bold text-emerald-700 hover:bg-emerald-100"><MessageCircle className="h-4 w-4" /> واتساب</a>}
      {sms && <a href={sms} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-sky-50 px-3 text-xs font-bold text-sky-700 hover:bg-sky-100"><MessageSquareText className="h-4 w-4" /> SMS</a>}
    </div>
  );
}

export function RentView({ state, setState, addPayment }: Props) {
  const [month, setMonth] = useState(currentMonth());
  const [collectOpen, setCollectOpen] = useState(false);
  const [payUnit, setPayUnit] = useState("");
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState("نقدًا");

  const generate = () => {
    const rented = state.units.filter((u) => u.status === "مؤجرة");
    let created = 0;
    setState((s) => {
      const next = [...s.rents];
      rented.forEach((u) => {
        const exists = next.some((r) => r.unitId === u.id && r.rentMonth === month);
        if (!exists) {
          next.push({
            id: crypto.randomUUID(),
            unitId: u.id,
            unitLabel: `شقة ${u.unitNumber}`,
            tenantName: u.tenantName,
            rentMonth: month,
            dueDate: `${month}-05`,
            amount: u.monthlyRent,
            paidAmount: 0,
            status: "غير مدفوع",
            notes: "",
          });
          created++;
        }
      });
      return { ...s, rents: next };
    });
    toast.success(created ? `تم إنشاء ${created} استحقاق إيجار` : "لا توجد استحقاقات جديدة");
  };

  const collect = () => {
    const unit = state.units.find((u) => u.id === payUnit);
    if (!unit || payAmount <= 0) {
      toast.error("اختر الشقة وأدخل مبلغًا صحيحًا");
      return;
    }
    let remaining = payAmount;
    const targets = state.rents
      .filter((r) => r.unitId === payUnit && r.amount - r.paidAmount > 0)
      .sort((a, b) => a.rentMonth.localeCompare(b.rentMonth));

    if (targets.length === 0) {
      toast.error("لا توجد استحقاقات متبقية لهذه الشقة");
      return;
    }

    const totalOwed = targets.reduce((sum, record) => sum + (record.amount - record.paidAmount), 0);
    if (!Number.isFinite(payAmount) || !Number.isInteger(payAmount) || payAmount <= 0) {
      toast.error("أدخل مبلغاً صحيحاً موجباً");
      return;
    }
    if (payAmount > totalOwed) {
      toast.error(`المبلغ أكبر من إجمالي المستحق (${totalOwed.toLocaleString("ar")})`);
      return;
    }

    setState((s) => {
      const next = s.rents.map((r) => ({ ...r }));
      for (const t of targets) {
        if (remaining <= 0) break;
        const rec = next.find((r) => r.id === t.id)!;
        const owed = rec.amount - rec.paidAmount;
        const pay = Math.min(owed, remaining);
        rec.paidAmount += pay;
        rec.status = rentStatus(rec.amount, rec.paidAmount);
        remaining -= pay;
      }
      return { ...s, rents: next };
    });

    addPayment({
      type: "تحصيل إيجار",
      amount: payAmount,
      date: new Date().toISOString().slice(0, 10),
      unitLabel: `شقة ${unit.unitNumber}`,
      personName: unit.tenantName,
      method: payMethod,
      notes: "توزيع تلقائي على الأشهر المستحقة",
    });

    toast.success("تم تسجيل التحصيل وتوزيعه على الأشهر");
    setCollectOpen(false);
    setPayAmount(0);
    setPayUnit("");
  };

  const monthRents = state.rents.filter((r) => r.rentMonth === month);
  const totalDue = monthRents.reduce((a, r) => a + r.amount, 0);
  const totalPaid = monthRents.reduce((a, r) => a + r.paidAmount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black tracking-tight text-slate-900">إدارة الإيجارات</h2>
          <p className="text-sm text-muted-foreground">تسجيل الاستحقاقات والتحصيل الشهري</p>
        </div>
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-2">
            <Label>الشهر</Label>
            <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="w-44" />
          </div>
          <Button variant="outline" className="gap-2" onClick={generate}>
            <Wand2 className="h-4 w-4" /> إنشاء استحقاقات الشهر
          </Button>
          <Button className="gap-2 bg-teal-700 hover:bg-teal-800" onClick={() => setCollectOpen((v) => !v)}>
            <Coins className="h-4 w-4" /> تسجيل تحصيل
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="rounded-3xl border-0 shadow-sm">
          <CardContent className="p-5">
            <p className="text-xs text-muted-foreground">إجمالي المستحق</p>
            <p className="text-2xl font-bold">{fmt(totalDue)}</p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border-teal-200 bg-teal-50 shadow-sm">
          <CardContent className="p-5">
            <p className="text-xs text-teal-700/70">المحصل</p>
            <p className="text-2xl font-bold text-teal-700">{fmt(totalPaid)}</p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border-amber-200 bg-amber-50 shadow-sm">
          <CardContent className="p-5">
            <p className="text-xs text-amber-700/70">المتبقي</p>
            <p className="text-2xl font-bold text-amber-700">{fmt(totalDue - totalPaid)}</p>
          </CardContent>
        </Card>
      </div>

      {collectOpen && (
        <Card className="rounded-3xl border border-teal-100 bg-white shadow-lg shadow-slate-900/5">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">تسجيل تحصيل إيجار</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label>الشقة</Label>
              <Select value={payUnit} onValueChange={setPayUnit}>
                <SelectTrigger>
                  <SelectValue placeholder="اختر الشقة" />
                </SelectTrigger>
                <SelectContent>
                  {state.units.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      شقة {u.unitNumber} — {u.tenantName || "بدون مستأجر"}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>المبلغ المدفوع</Label>
              <Input type="number" value={payAmount || ""} onChange={(e) => setPayAmount(Number(e.target.value))} />
            </div>
            <div className="space-y-2">
              <Label>طريقة الدفع</Label>
              <Select value={payMethod} onValueChange={setPayMethod}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="نقدًا">نقدًا</SelectItem>
                  <SelectItem value="تحويل">تحويل</SelectItem>
                  <SelectItem value="محفظة">محفظة</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="sm:col-span-3">
              <Button className="bg-teal-700 hover:bg-teal-800" onClick={collect}>
                تأكيد التحصيل
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Card className="rounded-3xl border-0 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">استحقاقات {month}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {monthRents.length === 0 && (
            <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-muted-foreground">
              لا توجد استحقاقات لهذا الشهر — استخدم «إنشاء استحقاقات الشهر».
            </p>
          )}
          {monthRents.map((r) => (
            <div
              key={r.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm"
            >
              <div>
                <p className="font-semibold">
                  {r.unitLabel} — {r.tenantName || "بدون مستأجر"}
                </p>
                <p className="text-xs text-muted-foreground">تاريخ الاستحقاق: {r.dueDate}</p>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" disabled={r.paidAmount>0} onClick={() => {
                  const nextAmount = window.prompt("قيمة الإيجار الجديدة", String(r.amount));
                  if (nextAmount === null) return;
                  const amount = Number(nextAmount);
                  if (!Number.isFinite(amount) || amount <= 0 || amount < r.paidAmount) { toast.error("قيمة الإيجار غير صحيحة أو أقل من المدفوع"); return; }
                  const due = window.prompt("تاريخ الاستحقاق YYYY-MM-DD", r.dueDate);
                  if (due === null) return;
                  if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(due)) { toast.error("صيغة التاريخ غير صحيحة"); return; }
                  setState(s=>({...s,rents:s.rents.map(x=>x.id===r.id?{...x,amount,dueDate:due,status:rentStatus(amount,x.paidAmount)}:x)}));
                  toast.success("تم تعديل استحقاق الإيجار");
                }}>تعديل</Button>
                <Button size="sm" variant="outline" disabled={r.paidAmount>0} className="text-rose-700" onClick={() => {
                  if (window.confirm("حذف استحقاق الإيجار؟ لا يمكن حذف سجل سبق تحصيل جزء منه.")) setState(s=>({...s,rents:s.rents.filter(x=>x.id!==r.id)}));
                }}>حذف</Button>
              </div>
              <TenantMessageActions
                phone={state.units.find((unit) => unit.id === r.unitId)?.tenantPhone ?? ""}
                message={(state.settings?.messageTemplates?.rent ?? "تذكير إيجار {unit} لشهر {month}: المبلغ {amount}، المدفوع {paid}، المتبقي {remaining}، الاستحقاق {dueDate}.").replace(/\{name\}/g,r.tenantName).replace(/\{unit\}/g,r.unitLabel).replace(/\{month\}/g,r.rentMonth).replace(/\{amount\}/g,fmt(r.amount)).replace(/\{paid\}/g,fmt(r.paidAmount)).replace(/\{remaining\}/g,fmt(r.amount-r.paidAmount)).replace(/\{dueDate\}/g,r.dueDate)}
              />
              <div className="flex items-center gap-6 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground">المستحق</p>
                  <p className="font-semibold">{fmt(r.amount)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">المحصل</p>
                  <p className="font-semibold text-teal-700">{fmt(r.paidAmount)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">المتبقي</p>
                  <p className="font-semibold text-rose-700">{fmt(r.amount - r.paidAmount)}</p>
                </div>
                <Badge
                  className={
                    r.status === "مدفوع بالكامل"
                      ? "bg-emerald-100 text-emerald-800"
                      : r.status === "مدفوع جزئيًا"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-rose-100 text-rose-800"
                  }
                >
                  {r.status}
                </Badge>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}