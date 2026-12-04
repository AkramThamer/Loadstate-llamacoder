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
import { fmt, type AppState, type Unit, type UnitStatus } from "@/types";
import { toast } from "sonner";
import { Plus, Pencil, X } from "lucide-react";

interface Props {
  state: AppState;
  setState: React.Dispatch<React.SetStateAction<AppState>>;
}

const empty: Omit<Unit, "id"> = {
  unitNumber: "",
  floor: "",
  monthlyRent: 0,
  status: "شاغرة",
  tenantName: "",
  tenantPhone: "",
  notes: "",
};

export function UnitsView({ state, setState }: Props) {
  const [form, setForm] = useState<Omit<Unit, "id">>(empty);
  const [editId, setEditId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  const reset = () => {
    setForm(empty);
    setEditId(null);
    setOpen(false);
  };

  const save = () => {
    if (!form.unitNumber.trim()) {
      toast.error("رقم الشقة مطلوب");
      return;
    }
    const duplicate = state.units.some((unit) =>
      unit.unitNumber.trim().toLowerCase() === form.unitNumber.trim().toLowerCase() && unit.id !== editId
    );
    if (duplicate) {
      toast.error("رقم الشقة مسجل مسبقاً");
      return;
    }
    if (!Number.isFinite(form.monthlyRent) || form.monthlyRent < 0) {
      toast.error("قيمة الإيجار غير صحيحة");
      return;
    }
    if (editId) {
      setState((s) => ({
        ...s,
        units: s.units.map((u) => (u.id === editId ? { ...form, id: editId } : u)),
      }));
      toast.success("تم تحديث الشقة");
    } else {
      setState((s) => ({ ...s, units: [...s.units, { ...form, id: crypto.randomUUID() }] }));
      toast.success("تمت إضافة الشقة");
    }
    reset();
  };

  const startEdit = (u: Unit) => {
    const { id, ...rest } = u;
    setForm(rest);
    setEditId(id);
    setOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-serif text-2xl font-bold">الشقق والمستأجرون</h2>
          <p className="text-sm text-muted-foreground">إدارة بيانات الشقق والمستأجرين الحاليين</p>
        </div>
        <Button
          className="gap-2 bg-teal-600 hover:bg-teal-700"
          onClick={() => {
            setForm(empty);
            setEditId(null);
            setOpen(true);
          }}
        >
          <Plus className="h-4 w-4" /> إضافة شقة
        </Button>
      </div>

      {open && (
        <Card className="rounded-2xl border-teal-200 bg-teal-50/40 shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-lg">{editId ? "تعديل شقة" : "شقة جديدة"}</CardTitle>
            <Button variant="ghost" size="icon" onClick={reset}>
              <X className="h-4 w-4" />
            </Button>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-2">
              <Label>رقم الشقة</Label>
              <Input value={form.unitNumber} onChange={(e) => setForm({ ...form, unitNumber: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>الطابق</Label>
              <Input value={form.floor} onChange={(e) => setForm({ ...form, floor: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>الإيجار الشهري</Label>
              <Input
                type="number"
                value={form.monthlyRent || ""}
                onChange={(e) => setForm({ ...form, monthlyRent: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-2">
              <Label>الحالة</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as UnitStatus })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="مؤجرة">مؤجرة</SelectItem>
                  <SelectItem value="شاغرة">شاغرة</SelectItem>
                  <SelectItem value="تحت الصيانة">تحت الصيانة</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>اسم المستأجر</Label>
              <Input value={form.tenantName} onChange={(e) => setForm({ ...form, tenantName: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>هاتف المستأجر</Label>
              <Input value={form.tenantPhone} onChange={(e) => setForm({ ...form, tenantPhone: e.target.value })} />
            </div>
            <div className="space-y-2 sm:col-span-2 lg:col-span-3">
              <Label>ملاحظات</Label>
              <Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
            <div className="flex gap-3 sm:col-span-2 lg:col-span-3">
              <Button className="bg-teal-600 hover:bg-teal-700" onClick={save}>
                حفظ
              </Button>
              <Button variant="outline" onClick={reset}>
                إلغاء
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {state.units.map((u) => {
          const rents = state.rents.filter((r) => r.unitId === u.id);
          const remaining = rents.reduce((a, r) => a + (r.amount - r.paidAmount), 0);
          return (
            <Card key={u.id} className="rounded-2xl border-slate-200 shadow-sm transition hover:shadow-md">
              <CardHeader className="flex flex-row items-start justify-between pb-2">
                <div>
                  <CardTitle className="text-lg">شقة {u.unitNumber}</CardTitle>
                  <p className="text-xs text-muted-foreground">الطابق {u.floor || "—"}</p>
                </div>
                <Badge
                  className={
                    u.status === "مؤجرة"
                      ? "bg-teal-100 text-teal-800"
                      : u.status === "شاغرة"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-slate-200 text-slate-700"
                  }
                >
                  {u.status}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">الإيجار الشهري</span>
                  <span className="font-semibold">{fmt(u.monthlyRent)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">المستأجر</span>
                  <span>{u.tenantName || "—"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">الهاتف</span>
                  <span dir="ltr">{u.tenantPhone || "—"}</span>
                </div>
                <div className="flex justify-between rounded-lg bg-rose-50 px-2 py-1">
                  <span className="text-rose-700">رصيد متبقٍ</span>
                  <span className="font-bold text-rose-700">{fmt(remaining)}</span>
                </div>
                <Button variant="outline" size="sm" className="mt-2 w-full gap-2" onClick={() => startEdit(u)}>
                  <Pencil className="h-3.5 w-3.5" /> تعديل
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}