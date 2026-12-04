import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { fmt, type AppState } from "@/types";
type Props={state:AppState};
export function ReportsView({state}:Props){
 const rentDue=state.rents.reduce((a,x)=>a+x.amount,0), rentPaid=state.rents.reduce((a,x)=>a+x.paidAmount,0);
 const billDue=state.bills.reduce((a,x)=>a+x.totalAmount,0), billPaid=state.bills.reduce((a,x)=>a+x.paidAmount,0);
 const debtDue=state.debts.reduce((a,x)=>a+x.originalAmount,0), debtPaid=state.debts.reduce((a,x)=>a+x.paidAmount,0);
 const totalIn=state.payments.filter(x=>x.type==="تحصيل إيجار"||x.type==="تسديد دين").reduce((a,x)=>a+x.amount,0);
 const totalOut=state.payments.filter(x=>x.type==="دفع كهرباء"||x.type==="دفع مياه").reduce((a,x)=>a+x.amount,0);
 const exportCsv=()=>{const rows=[["التاريخ","العملية","الشقة","الشخص","المبلغ","الطريقة","ملاحظات"],...state.payments.map(p=>[p.date,p.type,p.unitLabel,p.personName,p.amount,p.method,p.notes])];const csv="\uFEFF"+rows.map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\n");const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="omartna-report.csv";a.click();URL.revokeObjectURL(url);};
 const rows=[["الإيجارات",rentDue,rentPaid,rentDue-rentPaid],["الفواتير",billDue,billPaid,billDue-billPaid],["الديون",debtDue,debtPaid,debtDue-debtPaid]];
 return <div className="space-y-5"><div><h2 className="text-2xl font-black">المحاسبة والتقارير</h2><p className="text-sm text-slate-500">ملخص الالتزامات والتحصيل والحركة النقدية</p></div>
 <div className="grid gap-3 sm:grid-cols-2"><Card className="rounded-2xl"><CardContent className="p-5"><p className="text-sm text-slate-500">إجمالي المقبوضات المسجلة</p><p className="text-2xl font-black text-emerald-700">{fmt(totalIn)}</p></CardContent></Card><Card className="rounded-2xl"><CardContent className="p-5"><p className="text-sm text-slate-500">إجمالي المدفوعات المسجلة</p><p className="text-2xl font-black text-rose-700">{fmt(totalOut)}</p></CardContent></Card></div>
 <Card className="rounded-2xl"><CardHeader><CardTitle>كشف الأرصدة</CardTitle></CardHeader><CardContent className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b text-right"><th className="p-2">البند</th><th className="p-2">الإجمالي</th><th className="p-2">المسدد</th><th className="p-2">المتبقي</th></tr></thead><tbody>{rows.map(r=><tr className="border-b" key={r[0]}><td className="p-2 font-bold">{r[0]}</td><td className="p-2">{fmt(Number(r[1]))}</td><td className="p-2 text-emerald-700">{fmt(Number(r[2]))}</td><td className="p-2 text-rose-700">{fmt(Number(r[3]))}</td></tr>)}</tbody></table></CardContent></Card>
 <Card className="rounded-2xl"><CardHeader><CardTitle>سجل العمليات ({state.payments.length})</CardTitle></CardHeader><CardContent><Button onClick={exportCsv} className="w-full bg-teal-700">تصدير سجل العمليات CSV</Button></CardContent></Card>
 </div>;
}