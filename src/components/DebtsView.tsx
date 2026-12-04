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
import { debtStatus, fmt, type AppState, type Payment } from "@/types";
import { toast } from "sonner";
import { Plus, X, HandCoins, MessageCircle, MessageSquareText } from "lucide-react";
import { whatsappUrl, smsUrl } from "@/lib/messaging";

interface Props {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  addPayment: (p: Omit<Payment, "id">) => void;
}

const DEBT_TYPES = ["دين إيجار سابق", "دين كهرباء", "دين مياه", "دين صيانة", "دين شخصي", "دين آخر"];

export function DebtsView({ state, setState, addPayment }: Props) {
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [person, setPerson] = useState("");
  const [personPhone, setPersonPhone] = useState("");
  const [unitLabel, setUnitLabel] = useState("—");
  const [debtType, setDebtType] = useState(DEBT_TYPES[0]);
  const [amount, setAmount] = useState(0);
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState("");

  const [payId, setPayId] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState(0);

  const save = () => {
    if (!person.trim() || amount <= 0) {
      toast.error("أدخل اسم الشخص ومبلغًا صحيحًا");
      return;
    }
    setState((s) => ({
      ...s,
      debts: [
        {
          id: editId ?? crypto.randomUUID(),
          personName: person,
          phone: personPhone.trim(),
          unitLabel,
          debtType,
          originalAmount: amount,
          paidAmount: editId ? (s.debts.find((d) => d.id === editId)?.paidAmount ?? 0) : 0,
          dueDate,
          description,
          status: "مفتوح",
        },
        ...s.debts.filter((d) => d.id !== editId),
      ],
    }));
    toast.success(editId ? "تم تعديل الدين" : "تم تسجيل الدين");
    setEditId(null);
    setOpen(false);
    setPerson("");
    setPersonPhone("");
    setAmount(0);
    setDescription("");
  };

  const settle = (id: string) => {
    const debt = state.debts.find((d) => d.id === id);
    if (!debt) return;
    const owed = debt.originalAmount - debt.paidAmount;
    if (payAmount <= 0) {
      toast.error("أدخل مبلغ التسديد");
      return;
    }
    if (payAmount > owed) {
      toast.error("المبلغ أكبر من المتبقي — لا يُسمح بذلك");
      return;
    }
    setState((s) => ({
      ...s,
      debts: s.debts.map((d) =>
        d.id === id
          ? { ...d, paidAmount: d.paidAmount + payAmount, status: debtStatus(d.originalAmount, d.paidAmount + payAmount) }
          : d,
      ),
    }));
    addPayment({
      type: "تسديد دين",
      amount: payAmount,
      date: new Date().toISOString().slice(0, 10),
      unitLabel: debt.unitLabel,
      personName: debt.personName,
      method: "نقدًا",
      notes: `تسديد ${debt.debtType}`,
    });
    toast.success("تم تسجيل التسديد");
    setPayId(null);
    setPayAmount(0);
  };

  const totalRemaining = state.debts.reduce((a, d) => a + (d.originalAmount - d.paidAmount), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black tracking-tight text-slate-900">إدارة الديون</h2>
          <p className="text-sm text-muted-foreground">ديون مستقلة عن الإيجارات والفواتير</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="rounded-xl bg-rose-50 px-4 py-2 text-center">
            <p className="text-xs text-rose-700/70">إجمالي المتبقي</p>
            <p className="text-lg font-bold text-rose-700">{fmt(totalRemaining)}</p>
          </div>
          <Button className="gap-2 bg-teal-700 hover:bg-teal-800" onClick={() => setOpen((v) => !v)}>
            <Plus className="h-4 w-4" /> تسجيل دين
          </Button>
        </div>
      </div>

      {open && (
        <Card className="rounded-3xl border border-teal-100 bg-white shadow-lg shadow-slate-900/5">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-lg">{editId ? "تعديل الدين" : "دين جديد"}</CardTitle>
            <Button variant="ghost" size="icon" onClick={() => setOpen(false)}>
              <X className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label>اسم الشخص</Label>
              <Input value={person} onChange={(e) => setPerson(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>رقم هاتف الشخص</Label>
              <Input type="tel" dir="ltr" value={personPhone} onChange={(e) => setPersonPhone(e.target.value)} placeholder="9677xxxxxxx" />
            </div>
            <div className="space-y-2">
              <Label>الشقة المرتبطة</Label>
              <Select value={unitLabel} onValueChange={setUnitLabel}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="—">بدون</SelectItem>
                  {state.units.map((u) => (
                    <SelectItem key={u.id} value={`شقة ${u.unitNumber}`}>
                      شقة {u.unitNumber}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>نوع الدين</Label>
              <Select value={debtType} onValueChange={setDebtType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DEBT_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {t}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>المبلغ الأصلي</Label>
              <Input type="number" value={amount || ""} onChange={(e) => setAmount(Number(e.target.value))} />
            </div>
            <div className="space-y-2">
              <Label>تاريخ الاستحقاق</Label>
              <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>السبب</Label>
              <Input value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div className="sm:col-span-3">
              <Button className="bg-teal-700 hover:bg-teal-800" onClick={save}>
                حفظ الدين
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {state.debts.map((d) => (
          <Card key={d.id} className="rounded-3xl border-0 shadow-sm">
            <CardContent className="space-y-3 p-5">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="grid h-11 w-11 place-items-center rounded-xl bg-rose-50 text-rose-700">
                    <HandCoins className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="font-semibold">{d.personName}</p>
                    <p className="text-xs text-muted-foreground">
                      {d.debtType} • {d.unitLabel}
                    </p>
                  </div>
                </div>
                <Badge
                  className={
                    d.status === "مسدد بالكامل"
                      ? "bg-emerald-100 text-emerald-800"
                      : d.status === "مسدد جزئيًا"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-rose-100 text-rose-800"
                  }
                >
                  {d.status}
                </Badge>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-sm">
                <div className="rounded-lg bg-slate-50 p-2">
                  <p className="text-xs text-muted-foreground">الأصلي</p>
                  <p className="font-semibold">{fmt(d.originalAmount)}</p>
                </div>
                <div className="rounded-lg bg-teal-50 p-2">
                  <p className="text-xs text-teal-700/70">المسدد</p>
                  <p className="font-semibold text-teal-700">{fmt(d.paidAmount)}</p>
                </div>
                <div className="rounded-lg bg-rose-50 p-2">
                  <p className="text-xs text-rose-700/70">المتبقي</p>
                  <p className="font-semibold text-rose-700">{fmt(d.originalAmount - d.paidAmount)}</p>
                </div>
              </div>
              {d.originalAmount - d.paidAmount > 0 && (() => {
                const message = (state.settings?.messageTemplates?.debt ?? "تذكير دين باسم {name}: المبلغ {amount}، المسدد {paid}، المتبقي {remaining}، الاستحقاق {dueDate}.").replace(/\{name\}/g,d.personName).replace(/\{amount\}/g,fmt(d.originalAmount)).replace(/\{paid\}/g,fmt(d.paidAmount)).replace(/\{remaining\}/g,fmt(d.originalAmount-d.paidAmount)).replace(/\{dueDate\}/g,d.dueDate);
                const wa = whatsappUrl(d.phone ?? "", message);
                const sms = smsUrl(d.phone ?? "", message);
                return (wa || sms) ? <div className="flex gap-2">
                  {wa && <a href={wa} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-50 px-3 text-xs font-bold text-emerald-700"><MessageCircle className="h-4 w-4"/> واتساب</a>}
                  {sms && <a href={sms} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-sky-50 px-3 text-xs font-bold text-sky-700"><MessageSquareText className="h-4 w-4"/> SMS</a>}
                </div> : null;
              })()}
              <div className="flex gap-2"><Button size="sm" variant="outline" className="flex-1" disabled={d.paidAmount>0} onClick={() => { setEditId(d.id); setPerson(d.personName); setPersonPhone(d.phone??""); setUnitLabel(d.unitLabel); setDebtType(d.debtType); setAmount(d.originalAmount); setDueDate(d.dueDate); setDescription(d.description); setOpen(true); }}>تعديل</Button><Button size="sm" variant="outline" className="flex-1 text-rose-700" disabled={d.paidAmount>0} onClick={() => { if(window.confirm("حذف سجل الدين؟")) setState(s=>({...s,debts:s.debts.filter(x=>x.id!==d.id)})); }}>حذف</Button></div>
              {payId === d.id ? (
                <div className="flex items-end gap-2">
                  <div className="flex-1 space-y-1">
                    <Label className="text-xs">مبلغ التسديد</Label>
                    <Input type="number" value={payAmount || ""} onChange={(e) => setPayAmount(Number(e.target.value))} />
                  </div>
                  <Button className="bg-teal-700 hover:bg-teal-800" onClick={() => settle(d.id)}>
                    تأكيد
                  </Button>
                  <Button variant="outline" onClick={() => setPayId(null)}>
                    إلغاء
                  </Button>
                </div>
              ) : (
                d.originalAmount - d.paidAmount > 0 && (
                  <Button variant="outline" size="sm" className="w-full" onClick={() => setPayId(d.id)}>
                    تسجيل تسديد
                  </Button>
                )
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}