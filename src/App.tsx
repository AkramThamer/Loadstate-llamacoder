import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { AuthGate } from "@/components/AuthGate";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Building2, LayoutDashboard, Wallet, Receipt, HandCoins, ScrollText, LogOut } from "lucide-react";
import { Dashboard } from "@/components/Dashboard";
import { UnitsView } from "@/components/UnitsView";
import { RentView } from "@/components/RentView";
import { UtilitiesView } from "@/components/UtilitiesView";
import { DebtsView } from "@/components/DebtsView";
import { PaymentsLog } from "@/components/PaymentsLog";
import { SettingsView } from "@/components/SettingsView";
import { ReportsView } from "@/components/ReportsView";
import type { AppState, Payment } from "@/types";


function MainApp({ state, setState, lock, backup, backupToDrive }: { state: AppState; setState: Dispatch<SetStateAction<AppState>>; lock: () => void; backup: () => Promise<void>; backupToDrive: (clientId: string) => Promise<void> }) {
  const [tab, setTab] = useState("dashboard");
  const [history, setHistory] = useState<string[]>([]);
  const navigate = (next: string) => { if (next === tab) return; setHistory((items) => [...items, tab]); setTab(next); };
  const goBack = () => { const previous = history[history.length - 1]; if (!previous) { setTab("dashboard"); return; } setHistory((items) => items.slice(0, -1)); setTab(previous); };

  const addPayment = (p: Omit<Payment, "id">) => {
    setState((s) => ({
      ...s,
      payments: [{ ...p, id: crypto.randomUUID() }, ...s.payments],
    }));
  };

  const stats = useMemo(() => {
    const now = new Date();
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const monthRents = state.rents.filter((r) => r.rentMonth === monthKey);
    const due = monthRents.reduce((a, r) => a + r.amount, 0);
    const collected = monthRents.reduce((a, r) => a + r.paidAmount, 0);
    const elecDue = state.bills
      .filter((b) => b.utilityType === "كهرباء")
      .reduce((a, b) => a + (b.totalAmount - b.paidAmount), 0);
    const waterDue = state.bills
      .filter((b) => b.utilityType === "مياه")
      .reduce((a, b) => a + (b.totalAmount - b.paidAmount), 0);
    const debtDue = state.debts.reduce((a, d) => a + (d.originalAmount - d.paidAmount), 0);
    return { due, collected, remaining: due - collected, elecDue, waterDue, debtDue, monthKey };
  }, [state]);

  const alerts = useMemo(() => {
    const list: { id: string; text: string; tone: "danger" | "warn" }[] = [];
    state.rents.forEach((r) => {
      if (r.amount - r.paidAmount > 0 && r.rentMonth < stats.monthKey) {
        list.push({ id: r.id, text: `إيجار متأخر — ${r.unitLabel} (${r.rentMonth})`, tone: "danger" });
      }
    });
    state.bills.forEach((b) => {
      if (b.totalAmount - b.paidAmount > 0) {
        list.push({
          id: b.id,
          text: `${b.utilityType} غير مدفوعة — ${b.unitLabel} (${b.billingMonth})`,
          tone: "warn",
        });
      }
    });
    state.debts.forEach((d) => {
      if (d.originalAmount - d.paidAmount > 0) {
        list.push({ id: d.id, text: `دين مستحق على ${d.personName}`, tone: "warn" });
      }
    });
    return list.slice(0, 8);
  }, [state, stats.monthKey]);

  return (
    <div dir="rtl" className="min-h-screen bg-slate-100 text-slate-900">
      <header className="bg-gradient-to-l from-teal-800 via-teal-700 to-emerald-600 text-white shadow-lg">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="grid h-11 w-11 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/25">
              <Building2 className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-black leading-tight">عمارتنا</h1>
              <p className="text-xs text-teal-100">إدارة العمارة السكنية — يعمل بدون إنترنت</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => void backup()} className="h-10 rounded-xl border border-white/20 bg-white/10 px-3 text-xs font-bold text-white hover:bg-white/20">نسخة احتياطية</button>
            <div className="hidden text-left sm:block">
              <p className="text-xs text-teal-100">الشهر الحالي</p>
              <p className="text-lg font-semibold">{stats.monthKey}</p>
            </div>
            <button onClick={lock} className="h-10 rounded-xl border border-white/20 bg-white/10 px-3 text-xs font-bold text-white hover:bg-white/20">قفل</button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-3 py-4 sm:px-6 sm:py-6">
        <div className="mb-3 flex items-center justify-between"><button onClick={goBack} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-teal-800 shadow-sm">← رجوع</button><span className="text-xs text-slate-500">التنقل بين أقسام عمارتنا</span></div>
        <Tabs value={tab} onValueChange={navigate} className="w-full">
          <TabsList className="mb-5 flex h-auto w-full flex-nowrap justify-start gap-1 overflow-x-auto rounded-2xl bg-white p-1.5 shadow-sm">
            <TabsTrigger value="dashboard" className="gap-2 rounded-xl data-[state=active]:bg-teal-600 data-[state=active]:text-white">
              <LayoutDashboard className="h-4 w-4" /> لوحة التحكم
            </TabsTrigger>
            <TabsTrigger value="units" className="gap-2 rounded-xl data-[state=active]:bg-teal-600 data-[state=active]:text-white">
              <Building2 className="h-4 w-4" /> الشقق
            </TabsTrigger>
            <TabsTrigger value="rent" className="gap-2 rounded-xl data-[state=active]:bg-teal-600 data-[state=active]:text-white">
              <Wallet className="h-4 w-4" /> الإيجارات
            </TabsTrigger>
            <TabsTrigger value="utilities" className="gap-2 rounded-xl data-[state=active]:bg-teal-600 data-[state=active]:text-white">
              <Receipt className="h-4 w-4" /> الفواتير
            </TabsTrigger>
            <TabsTrigger value="debts" className="gap-2 rounded-xl data-[state=active]:bg-teal-600 data-[state=active]:text-white">
              <HandCoins className="h-4 w-4" /> الديون
            </TabsTrigger>
            <TabsTrigger value="log" className="gap-2 rounded-xl data-[state=active]:bg-teal-600 data-[state=active]:text-white">
              <ScrollText className="h-4 w-4" /> سجل المدفوعات
            </TabsTrigger>
            <TabsTrigger value="reports" className="rounded-xl data-[state=active]:bg-teal-600 data-[state=active]:text-white">التقارير</TabsTrigger>
            <TabsTrigger value="settings" className="rounded-xl data-[state=active]:bg-teal-600 data-[state=active]:text-white">الإعدادات</TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard">
            <Dashboard
              stats={stats}
              alerts={alerts}
              units={state.units}
              onQuick={(t) => {
                navigate(t);
                toast("تم فتح القسم المطلوب");
              }}
            />
          </TabsContent>
          <TabsContent value="units">
            <UnitsView state={state} setState={setState} />
          </TabsContent>
          <TabsContent value="rent">
            <RentView state={state} setState={setState} addPayment={addPayment} />
          </TabsContent>
          <TabsContent value="utilities">
            <UtilitiesView state={state} setState={setState} addPayment={addPayment} />
          </TabsContent>
          <TabsContent value="debts">
            <DebtsView state={state} setState={setState} addPayment={addPayment} />
          </TabsContent>
          <TabsContent value="log"><PaymentsLog state={state} /></TabsContent>
          <TabsContent value="reports"><ReportsView state={state} /></TabsContent>
          <TabsContent value="settings"><SettingsView state={state} setState={setState} backupToDrive={backupToDrive} /></TabsContent>
        </Tabs>
      </main>
      <Toaster position="top-center" richColors />
    </div>
  );
}

export default function App() {
  return <AuthGate>{(props) => <MainApp {...props} />}</AuthGate>;
}
