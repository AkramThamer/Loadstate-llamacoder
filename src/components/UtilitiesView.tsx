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
import { billStatus, fmt, type AppState, type Payment, type UtilityType } from "@/types";
import { toast } from "sonner";
import { Plus, X, Zap, Droplets } from "lucide-react";

interface Props {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
  addPayment: (p: Omit<Payment, "id">) => void;
}

function currentMonth() {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}`;
}

export function UtilitiesView({ state, setState, addPayment }: Props) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<UtilityType>("كهرباء");
  const [unitId, setUnitId] = useState("shared");
  const [month, setMonth] = useState(currentMonth());
  const [amount, setAmount] = useState(0);
  const [dueDate, setDueDate] = useState(`${currentMonth()}-20`);
  const [notes, setNotes] = useState("");

  const save = () => {
    if (amount <= 0) {
      toast.error("أدخل قيمة الفاتورة");
      return;
    }
    const unit = state.units.find((u) => u.id === unitId);
    setState((s) => ({
      ...s,
      bills: [
        {
          id: crypto.randomUUID(),
          utilityType: type,
          unitId: unit ? unit.id : null,
          unitLabel: unit ? `شقة ${unit.unitNumber}` : "العمارة",
          billingMonth: month,
          dueDate,
          totalAmount: amount,
          paidAmount: 0,
          status: "غير مدفوعة",
          notes,
        },
        ...s.bills,
      ],
    }));
    toast.success("تمت إضافة الفاتورة");
    setOpen(false);
    setAmount(0);
    setNotes("");
  };

  const pay = (billId: string) => {
    const bill = state.bills.find((b) => b.id === billId);
    if (!bill) return;
    const owed = bill.totalAmount - bill.paidAmount;
    if (owed <= 0) {
      toast.error("الفاتورة مدفوعة بالكامل");
      return;
    }
    setState((s) => ({
      ...s,
      bills: s.bills.map((b) =>
        b.id === billId
          ? { ...b, paidAmount: b.totalAmount, status: billStatus(b.totalAmount, b.totalAmount) }
          : b,
      ),
    }));
    addPayment({
      type: bill.utilityType === "كهرباء" ? "دفع كهرباء" : "دفع مياه",
      amount: owed,
      date: new Date().toISOString().slice(0, 10),
      unitLabel: bill.unitLabel,
      personName: "",
      method: "نقدًا",
      notes: `سداد فاتورة ${bill.utilityType} لشهر ${bill.billingMonth}`,
    });
    toast.success("تم تسجيل سداد الفاتورة");
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-serif text-2xl font-bold">فواتير الكهرباء والمياه</h2>
          <p className="text-sm text-muted-foreground">فواتير خاصة بالشقق أو مشتركة للعمارة</p>
        </div>
        <Button className="gap-2 bg-teal-600 hover:bg-teal-700" onClick={() => setOpen((v) => !v)}>
          <Plus className="h-4 w-4" /> إضافة فاتورة
        </Button>
      </div>

      {open && (
        <Card className="rounded-2xl border-teal-200 bg-teal-50/40 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-lg">فاتورة جديدة</CardTitle>
            <Button variant="ghost" size="icon" onClick={() => setOpen(false)}>
              <X className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label>النوع</Label>
              <Select value={type} onValueChange={(v) => setType(v as UtilityType)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="كهرباء">كهرباء</SelectItem>
                  <SelectItem value="مياه">مياه</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>الجهة</Label>
              <Select value={unitId} onValueChange={setUnitId}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="shared">العمارة (مشتركة)</SelectItem>
                  {state.units.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      شقة {u.unitNumber}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>شهر الفاتورة</Label>
              <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>تاريخ الاستحقاق</Label>
              <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>قيمة الفاتورة</Label>
              <Input type="number" value={amount || ""} onChange={(e) => setAmount(Number(e.target.value))} />
            </div>
            <div className="space-y-2">
              <Label>ملاحظات</Label>
              <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
            <div className="sm:col-span-3">
              <Button className="bg-teal-600 hover:bg-teal-700" onClick={save}>
                حفظ الفاتورة
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {state.bills.map((b) => (
          <Card key={b.id} className="rounded-2xl border-slate-200 shadow-sm">
            <CardContent className="flex items-center justify-between gap-4 p-5">
              <div className="flex items-center gap-3">
                <div
                  className={`grid h-11 w-11 place-items-center rounded-xl ${
                    b.utilityType === "كهرباء" ? "bg-yellow-50 text-yellow-700" : "bg-sky-50 text-sky-700"
                  }`}
                >
                  {b.utilityType === "كهرباء" ? <Zap className="h-5 w-5" /> : <Droplets className="h-5 w-5" />}
                </div>
                <div>
                  <p className="font-semibold">
                    {b.utilityType} — {b.unitLabel}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    شهر {b.billingMonth} • استحقاق {b.dueDate}
                  </p>
                </div>
              </div>
              <div className="text-left">
                <p className="font-bold">{fmt(b.totalAmount)}</p>
                <p className="text-xs text-muted-foreground">متبقٍ {fmt(b.totalAmount - b.paidAmount)}</p>
                <Badge
                  className={`mt-1 ${
                    b.status === "مدفوعة"
                      ? "bg-emerald-100 text-emerald-800"
                      : b.status === "مدفوعة جزئيًا"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-rose-100 text-rose-800"
                  }`}
                >
                  {b.status}
                </Badge>
                {b.totalAmount - b.paidAmount > 0 && (
                  <Button size="sm" variant="outline" className="mt-2 w-full" onClick={() => pay(b.id)}>
                    تسجيل سداد
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}