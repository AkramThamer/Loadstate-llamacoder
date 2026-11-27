import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { fmt, type Unit } from "@/types";
import {
  Wallet,
  TrendingUp,
  AlertCircle,
  Zap,
  Droplets,
  HandCoins,
  Building2,
  Bell,
} from "lucide-react";

interface Stats {
  due: number;
  collected: number;
  remaining: number;
  elecDue: number;
  waterDue: number;
  debtDue: number;
  monthKey: string;
}

interface Props {
  stats: Stats;
  alerts: { id: string; text: string; tone: "danger" | "warn" }[];
  units: Unit[];
  onQuick: (tab: string) => void;
}

function StatCard({
  title,
  value,
  icon: Icon,
  tone,
}: {
  title: string;
  value: string;
  icon: React.ElementType;
  tone: string;
}) {
  return (
    <Card className="rounded-2xl border-slate-200 shadow-sm transition hover:shadow-md">
      <CardContent className="flex items-center justify-between p-5">
        <div>
          <p className="text-xs font-medium text-muted-foreground">{title}</p>
          <p className="mt-1 text-2xl font-bold tracking-tight">{value}</p>
        </div>
        <div className={`grid h-12 w-12 place-items-center rounded-xl ${tone}`}>
          <Icon className="h-6 w-6" />
        </div>
      </CardContent>
    </Card>
  );
}

export function Dashboard({ stats, alerts, units, onQuick }: Props) {
  const rented = units.filter((u) => u.status === "مؤجرة").length;
  const vacant = units.filter((u) => u.status === "شاغرة").length;

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <StatCard title="إجمالي إيجارات الشهر" value={fmt(stats.due)} icon={Wallet} tone="bg-teal-50 text-teal-700" />
          <StatCard title="الإيجارات المحصلة" value={fmt(stats.collected)} icon={TrendingUp} tone="bg-emerald-50 text-emerald-700" />
          <StatCard title="الإيجارات المتبقية" value={fmt(stats.remaining)} icon={AlertCircle} tone="bg-amber-50 text-amber-700" />
          <StatCard title="كهرباء غير مدفوعة" value={fmt(stats.elecDue)} icon={Zap} tone="bg-yellow-50 text-yellow-700" />
          <StatCard title="مياه غير مدفوعة" value={fmt(stats.waterDue)} icon={Droplets} tone="bg-sky-50 text-sky-700" />
          <StatCard title="إجمالي الديون" value={fmt(stats.debtDue)} icon={HandCoins} tone="bg-rose-50 text-rose-700" />
        </div>

        <Card className="rounded-2xl border-slate-200 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Building2 className="h-5 w-5 text-teal-700" /> حالة الشقق
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-3 gap-4">
            <div className="rounded-xl bg-slate-50 p-4 text-center">
              <p className="text-3xl font-bold text-slate-800">{units.length}</p>
              <p className="text-xs text-muted-foreground">إجمالي الشقق</p>
            </div>
            <div className="rounded-xl bg-teal-50 p-4 text-center">
              <p className="text-3xl font-bold text-teal-700">{rented}</p>
              <p className="text-xs text-teal-700/70">مؤجرة</p>
            </div>
            <div className="rounded-xl bg-amber-50 p-4 text-center">
              <p className="text-3xl font-bold text-amber-700">{vacant}</p>
              <p className="text-xs text-amber-700/70">شاغرة</p>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-slate-200 shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg">اختصارات سريعة</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3">
            <Button className="bg-teal-600 hover:bg-teal-700" onClick={() => onQuick("rent")}>
              تحصيل إيجار
            </Button>
            <Button variant="outline" onClick={() => onQuick("utilities")}>
              فاتورة كهرباء
            </Button>
            <Button variant="outline" onClick={() => onQuick("utilities")}>
              فاتورة مياه
            </Button>
            <Button variant="outline" onClick={() => onQuick("debts")}>
              تسجيل دين
            </Button>
            <Button variant="outline" onClick={() => onQuick("debts")}>
              تسديد دين
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card className="h-fit rounded-2xl border-slate-200 shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Bell className="h-5 w-5 text-rose-600" /> التنبيهات
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {alerts.length === 0 && (
            <p className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">
              لا توجد تنبيهات حالياً — كل شيء منتظم.
            </p>
          )}
          {alerts.map((a) => (
            <div
              key={a.id}
              className={`flex items-start gap-3 rounded-xl border p-3 text-sm ${
                a.tone === "danger"
                  ? "border-rose-200 bg-rose-50 text-rose-800"
                  : "border-amber-200 bg-amber-50 text-amber-800"
              }`}
            >
              <Badge variant="outline" className="mt-0.5 shrink-0 border-current">
                {a.tone === "danger" ? "متأخر" : "مستحق"}
              </Badge>
              <span>{a.text}</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}