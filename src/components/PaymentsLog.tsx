import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { fmt, type AppState } from "@/types";
import { Search, MessageCircle, MessageSquareText } from "lucide-react";
import { whatsappUrl, smsUrl } from "@/lib/messaging";

interface Props {
  state: AppState;
}

const TYPES = ["الكل", "تحصيل إيجار", "دفع كهرباء", "دفع مياه", "تسديد دين"];

export function PaymentsLog({ state }: Props) {
  const [q, setQ] = useState("");
  const [type, setType] = useState("الكل");

  const filtered = useMemo(() => {
    return state.payments.filter((p) => {
      const matchType = type === "الكل" || p.type === type;
      const matchQ =
        !q ||
        p.unitLabel.includes(q) ||
        p.personName.includes(q) ||
        p.notes.includes(q) ||
        String(p.amount).includes(q);
      return matchType && matchQ;
    });
  }, [state.payments, q, type]);

  const total = filtered.reduce((a, p) => a + p.amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black tracking-tight text-slate-900">سجل المدفوعات</h2>
          <p className="text-sm text-muted-foreground">جميع العمليات المالية في مكان واحد</p>
        </div>
        <div className="rounded-xl bg-teal-50 px-4 py-2 text-center">
          <p className="text-xs text-teal-700/70">إجمالي المعروض</p>
          <p className="text-lg font-bold text-teal-700">{fmt(total)}</p>
        </div>
      </div>

      <Card className="rounded-3xl border-0 shadow-sm">
        <CardContent className="grid gap-4 p-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>بحث</Label>
            <div className="relative">
              <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input className="pr-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder="شقة، اسم، مبلغ..." />
            </div>
          </div>
          <div className="space-y-2">
            <Label>نوع العملية</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-3xl border-0 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">العمليات ({filtered.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {filtered.length === 0 && (
            <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-muted-foreground">
              لا توجد عمليات مطابقة.
            </p>
          )}
          {filtered.map((p) => {
            const unit = state.units.find((u) => p.unitLabel === `شقة ${u.unitNumber}`);
            const debtor = state.debts.find((d) => d.personName === p.personName && d.phone);
            const phone = unit?.tenantPhone || debtor?.phone || "";
            const template = state.settings?.messageTemplates?.payment ?? "تم استلام مبلغ {amount} من {name} مقابل {purpose} بتاريخ {date}. شكراً لكم.";
            const message = template.replace(/\\{name\\}/g,p.personName || "عميلنا").replace(/\\{unit\\}/g,p.unitLabel).replace(/\\{amount\\}/g,fmt(p.amount)).replace(/\\{purpose\\}/g,p.notes || p.type).replace(/\\{date\\}/g,p.date);
            const wa = whatsappUrl(phone,message), sms = smsUrl(phone,message);
            return <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
              <div className="flex min-w-0 items-center gap-3">
                <Badge variant="outline" className="border-teal-300 text-teal-700">{p.type}</Badge>
                <div className="min-w-0"><p className="truncate text-sm font-medium">{p.unitLabel} {p.personName && `— ${p.personName}`}</p><p className="text-xs text-muted-foreground">{p.date} • {p.method} {p.notes && `• ${p.notes}`}</p></div>
              </div>
              <div className="flex items-center gap-3"><p className="text-lg font-bold text-teal-700">{fmt(p.amount)}</p>{wa&&<a href={wa} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1 rounded-xl bg-emerald-50 px-2.5 text-xs font-bold text-emerald-700"><MessageCircle className="h-4 w-4"/>واتساب</a>}{sms&&<a href={sms} className="inline-flex h-9 items-center gap-1 rounded-xl bg-sky-50 px-2.5 text-xs font-bold text-sky-700"><MessageSquareText className="h-4 w-4"/>SMS</a>}</div>
            </div>;
          })}
        </CardContent>
      </Card>
    </div>
  );
}