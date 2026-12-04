import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { AuthGate } from "@/components/AuthGate";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Building2, LayoutDashboard, Wallet, Receipt, HandCoins, ScrollText, Settings, ChevronRight, MoreHorizontal } from "lucide-react";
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
  const [history, setHistory] = useState<string[]>([]);\n  const [moreOpen, setMoreOpen] = useState(false);
  const navigate = (next: string) => { if (next === tab) { setMoreOpen(false); return; } setHistory((items) => [...items, tab]); setTab(next); setMoreOpen(false); };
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

  const navItems = [
    { id: "dashboard", label: "الرئيسية", icon: LayoutDashboard },
    { id: "units", label: "الشقق", icon: Building2 },
    { id: "rent", label: "الإيجارات", icon: Wallet },
    { id: "utilities", label: "الفواتير", icon: Receipt },
    { id: "debts", label: "الديون", icon: HandCoins },
    { id: "log", label: "السجل", icon: ScrollText },
    { id: "reports", label: "التقارير", icon: ScrollText },
    { id: "settings", label: "الإعدادات", icon: Settings },
  ];
  const activeLabel = navItems.find((item) => item.id === tab)?.label ?? "الرئيسية";
  return (
    <div dir="rtl" className="min-h-screen bg-[#f5f7f8] pb-24 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3"><div className="grid h-11 w-11 place-items-center rounded-2xl bg-teal-700 text-white shadow-lg shadow-teal-900/15"><Building2 className="h-6 w-6"/></div><div><h1 className="text-xl font-black tracking-tight text-slate-900">عمارتنا</h1><p className="text-[11px] font-medium text-slate-500">إدارة عقارك ببساطة</p></div></div>
          <div className="flex items-center gap-2"><span className="hidden rounded-full bg-teal-50 px-3 py-2 text-xs font-bold text-teal-800 sm:inline-flex">{stats.monthKey}</span><button onClick={() => void backup()} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50">نسخة احتياطية</button><button onClick={lock} className="rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white hover:bg-slate-700">قفل</button></div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-3 py-5 sm:px-6 sm:py-7">
        <div className="mb-5 flex items-center justify-between"><div><p className="text-xs font-bold text-teal-700">مساحة الإدارة</p><h2 className="mt-1 text-2xl font-black text-slate-900">{activeLabel}</h2></div><button onClick={goBack} className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-600 shadow-sm hover:border-teal-300 hover:text-teal-800"><ChevronRight className="h-4 w-4"/>رجوع</button></div>
        <nav className="mb-6 hidden grid-cols-4 gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm md:grid lg:grid-cols-8">{navItems.map(({id,label,icon:Icon})=><button key={id} onClick={()=>navigate(id)} className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-2 py-2 text-xs font-bold transition-all ${tab===id?"bg-teal-700 text-white shadow-md":"text-slate-500 hover:bg-slate-50 hover:text-slate-900"}`}><Icon className="h-4 w-4"/>{label}</button>)}</nav>
        <section className="animate-in fade-in duration-200">
          {tab==="dashboard"&&<Dashboard stats={stats} alerts={alerts} units={state.units} onQuick={navigate}/>}
          {tab==="units"&&<UnitsView state={state} setState={setState}/>}
          {tab==="rent"&&<RentView state={state} setState={setState} addPayment={addPayment}/>}
          {tab==="utilities"&&<UtilitiesView state={state} setState={setState} addPayment={addPayment}/>}
          {tab==="debts"&&<DebtsView state={state} setState={setState} addPayment={addPayment}/>}
          {tab==="log"&&<PaymentsLog state={state}/>}
          {tab==="reports"&&<ReportsView state={state}/>}
          {tab==="settings"&&<SettingsView state={state} setState={setState} backupToDrive={backupToDrive}/>}
        </section>
      </main>
      <div className="fixed inset-x-0 bottom-0 z-40 md:hidden"><div className={`absolute inset-x-3 bottom-[calc(100%+8px)] mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-3 shadow-xl transition-all ${moreOpen?"visible translate-y-0 opacity-100":"invisible translate-y-2 opacity-0"}`}><div className="grid grid-cols-2 gap-2">{navItems.filter(item=>["debts","log","reports","settings"].includes(item.id)).map(({id,label,icon:Icon})=><button key={id} onClick={()=>navigate(id)} className={`flex items-center gap-2 rounded-xl p-3 text-sm font-bold ${tab===id?"bg-teal-50 text-teal-800":"bg-slate-50 text-slate-600"}`}><Icon className="h-4 w-4"/>{label}</button>)}</div></div><nav className="border-t border-slate-200 bg-white/95 px-1 pb-[max(env(safe-area-inset-bottom),8px)] pt-2 shadow-[0_-8px_30px_rgba(15,23,42,0.08)] backdrop-blur"><div className="mx-auto grid max-w-xl grid-cols-5 gap-1">{navItems.filter(item=>["dashboard","units","rent","utilities"].includes(item.id)).map(({id,label,icon:Icon})=><button key={id} onClick={()=>navigate(id)} className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-bold transition-colors ${tab===id?"text-teal-800":"text-slate-400"}`}><span className={`grid h-7 w-10 place-items-center rounded-xl ${tab===id?"bg-teal-50":"bg-transparent"}`}><Icon className="h-5 w-5"/></span>{label}</button>)}<button onClick={()=>setMoreOpen(v=>!v)} className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-bold ${moreOpen||["debts","log","reports","settings"].includes(tab)?"text-teal-800":"text-slate-400"}`}><span className={`grid h-7 w-10 place-items-center rounded-xl ${moreOpen||["debts","log","reports","settings"].includes(tab)?"bg-teal-50":"bg-transparent"}`}><MoreHorizontal className="h-5 w-5"/></span>المزيد</button></div></nav></div>
      <Toaster position="top-center" richColors />
    </div>
  );
}

export default function App() {
  return <AuthGate>{(props) => <MainApp {...props} />}</AuthGate>;
}
