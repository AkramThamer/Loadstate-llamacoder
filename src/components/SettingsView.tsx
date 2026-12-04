import { useMemo, useState } from "react";
import { BellRing, MessageSquareText, CloudUpload, ShieldCheck, Clock3, Save, CheckCircle2, Info, RotateCcw } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AppState } from "@/types";
import { toast } from "sonner";
import { LocalNotifications } from "@capacitor/local-notifications";
type Props={state:AppState;setState:React.Dispatch<React.SetStateAction<AppState>>;backupToDrive:(clientId:string)=>Promise<void>};
const defaults={
 rent:"مرحباً {name}، نذكركم بسداد إيجار {unit} عن شهر {month}. المبلغ {amount}، المدفوع {paid}، المتبقي {remaining}. موعد السداد {dueDate}.",
 bill:"مرحباً {name}، فاتورة {type} لشهر {month} على {unit}. الإجمالي {amount}، المدفوع {paid}، المتبقي {remaining}. الاستحقاق {dueDate}.",
 payment:"تم استلام مبلغ {amount} من {name} مقابل {purpose} بتاريخ {date}. شكراً لكم.",
 debt:"مرحباً {name}، نذكركم بالدين المستحق. الأصل {amount}، المسدد {paid}، المتبقي {remaining}، تاريخ الاستحقاق {dueDate}.",
};
const fields=[["rent","رسالة الإيجارات","تُستخدم عند تذكير المستأجر بالإيجار"],["bill","رسالة الفواتير","تُستخدم عند إرسال تفاصيل فاتورة الكهرباء أو المياه"],["payment","رسالة تأكيد السداد","نص إشعار استلام دفعة أو تحصيل"],["debt","رسالة المطالبة بالديون","تُستخدم للمطالبة بالمبالغ المتبقية"]] as const;
export function SettingsView({state,setState,backupToDrive}:Props){
 const [templates,setTemplates]=useState({...defaults,...state.settings?.messageTemplates});
 const [enabled,setEnabled]=useState(state.settings?.debtReminderEnabled??false);
 const [days,setDays]=useState(state.settings?.debtReminderDays??3);
 const [time,setTime]=useState(state.settings?.debtReminderTime??"09:00");
 const [driveClientId,setDriveClientId]=useState(state.settings?.googleDriveClientId??"");
 const [driveBusy,setDriveBusy]=useState(false),[saving,setSaving]=useState(false);
 const unpaid=useMemo(()=>state.debts.filter(d=>d.originalAmount>d.paidAmount),[state.debts]);
 const save=async()=>{
  if(!Number.isInteger(days)||days<0||days>60){toast.error("حدد فترة من 0 إلى 60 يوماً");return}
  setSaving(true);
  try{
   if(enabled){
    let permission=await LocalNotifications.checkPermissions();
    if(permission.display!=="granted")permission=await LocalNotifications.requestPermissions();
    if(permission.display!=="granted")throw new Error("لم يتم منح إذن الإشعارات");
   }
   setState(s=>({...s,settings:{...s.settings,messageTemplates:templates,debtReminderEnabled:enabled,debtReminderDays:days,debtReminderTime:time,googleDriveClientId:driveClientId.trim()}}));
   await LocalNotifications.cancel({notifications:[{id:8201}]});
   if(enabled){
    const [hour,minute]=time.split(":").map(Number);
    const due=unpaid.filter(d=>d.dueDate<=new Date(Date.now()+days*86400000).toISOString().slice(0,10));
    const detail=due.length?due.slice(0,3).map(d=>d.personName+" ("+Math.max(0,d.originalAmount-d.paidAmount).toLocaleString("ar")+" ريال)").join("، "):"لا توجد ديون ضمن فترة المتابعة";
    await LocalNotifications.schedule({notifications:[{id:8201,title:"عمارتنا — متابعة مطالبات الديون",body:`لديك ${due.length} ديناً ضمن فترة ${days} أيام. ${detail}`,schedule:{on:{hour,minute},allowWhileIdle:true},extra:{screen:"debts"}}]});
   }
   toast.success(enabled?"حُفظت الإعدادات وفُعّل تذكير المسؤول اليومي":"تم حفظ الإعدادات");
  }catch(e){toast.error(e instanceof Error?e.message:"تعذر حفظ الإعدادات");}
  finally{setSaving(false)}
 };
 const resetTemplates=()=>{setTemplates(defaults);toast.success("تمت استعادة النصوص الافتراضية؛ احفظ التغييرات لتطبيقها")};
 return <div className="space-y-5">
  <div><p className="text-sm font-semibold text-teal-700">تحكم النظام</p><h2 className="mt-1 text-2xl font-black text-slate-900">الإعدادات</h2><p className="mt-1 text-sm text-slate-500">خصص الرسائل والتنبيهات والنسخ الاحتياطي من مكان واحد</p></div>
  <Card className="overflow-hidden rounded-3xl border-0 shadow-sm"><div className="flex items-center gap-3 bg-gradient-to-l from-teal-800 to-teal-600 p-5 text-white"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/15"><MessageSquareText className="h-6 w-6"/></span><div><h3 className="font-black">مكتبة نصوص الرسائل</h3><p className="mt-1 text-xs text-teal-50">اكتب صياغتك الخاصة لكل نوع من العمليات</p></div></div><CardContent className="space-y-5 p-5">
   <div className="rounded-2xl bg-slate-50 p-4"><p className="text-xs font-bold text-slate-700">المتغيرات التي يمكن إدراجها في النص</p><div className="mt-2 flex flex-wrap gap-2">{["{name}","{unit}","{month}","{amount}","{paid}","{remaining}","{dueDate}","{type}","{purpose}","{date}"].map(x=><code key={x} className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-teal-800">{x}</code>)}</div></div>
   {fields.map(([key,label,help])=><div key={key} className="space-y-2"><div><Label className="text-sm font-bold">{label}</Label><p className="mt-1 text-xs text-slate-400">{help}</p></div><textarea className="min-h-28 w-full resize-y rounded-2xl border border-slate-200 bg-white p-3 text-sm leading-7 outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10" value={templates[key]} onChange={e=>setTemplates(t=>({...t,[key]:e.target.value}))}/></div>)}
   <Button variant="outline" onClick={resetTemplates} className="rounded-xl"><RotateCcw className="h-4 w-4"/>استعادة النصوص الافتراضية</Button>
  </CardContent></Card>
  <Card className="rounded-3xl border-0 shadow-sm"><CardContent className="space-y-4 p-5"><div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-amber-50 text-amber-700"><BellRing className="h-5 w-5"/></span><div><h3 className="font-black">جدولة تذكير مطالبات الديون</h3><p className="mt-1 text-xs text-slate-500">تنبيه يومي للمسؤول في الوقت الذي يحدده</p></div></div><label className="flex cursor-pointer items-center justify-between rounded-2xl bg-slate-50 p-4"><span><span className="block text-sm font-bold">تفعيل التذكير اليومي</span><span className="mt-1 block text-xs text-slate-500">إشعار محلي على هذا الهاتف</span></span><input type="checkbox" checked={enabled} onChange={e=>setEnabled(e.target.checked)} className="h-5 w-5 accent-teal-700"/></label><div className="grid gap-3 sm:grid-cols-2"><div className="space-y-2"><Label>التنبيه قبل الاستحقاق (أيام)</Label><Input className="h-12 rounded-xl" type="number" min="0" max="60" value={days} onChange={e=>setDays(Number(e.target.value))}/></div><div className="space-y-2"><Label>وقت التنبيه اليومي</Label><Input className="h-12 rounded-xl" type="time" value={time} onChange={e=>setTime(e.target.value)}/></div></div><div className="flex gap-2 rounded-2xl bg-amber-50 p-4 text-xs leading-6 text-amber-900"><Info className="mt-0.5 h-4 w-4 shrink-0"/><p>هذا التذكير ينبه المسؤول لفتح الديون ومراجعة المطالبات. لا يستطيع Android إرسال WhatsApp أو SMS تلقائياً دون تدخل المستخدم؛ افتح سجل الدين ثم اضغط زر الإرسال. يعتمد ظهور الإشعار على سماح النظام بالإشعارات وعدم تقييد التطبيق في الخلفية.</p></div><p className="text-xs text-slate-500">الديون المفتوحة حالياً: <b className="text-slate-800">{unpaid.length}</b></p></CardContent></Card>
  <Card className="rounded-3xl border-0 shadow-sm"><CardContent className="space-y-4 p-5"><div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-2xl bg-emerald-50 text-emerald-700"><CloudUpload className="h-5 w-5"/></span><div><h3 className="font-black">النسخ الاحتياطي المشفر</h3><p className="mt-1 text-xs text-slate-500">ارفع نسخة الخزنة المشفرة إلى حسابك في Google Drive</p></div></div><div className="space-y-2"><Label>Google OAuth Client ID</Label><Input className="h-12 rounded-xl" value={driveClientId} onChange={e=>setDriveClientId(e.target.value)} placeholder="xxxxx.apps.googleusercontent.com" dir="ltr"/></div><div className="flex items-start gap-2 rounded-2xl bg-emerald-50 p-4 text-xs leading-6 text-emerald-900"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0"/><p>يتم تشفير بيانات العمارة بكلمة مرور الخزنة قبل رفع الملف. لا ترفع النسخة إلى حساب مشترك، واحتفظ بكلمة المرور؛ لن يمكن استعادة البيانات بدونها.</p></div><Button disabled={driveBusy||!driveClientId.trim()} onClick={async()=>{setDriveBusy(true);try{await backupToDrive(driveClientId);toast.success("تم رفع النسخة المشفرة إلى Google Drive")}catch(e){toast.error(e instanceof Error?e.message:"تعذر الرفع")}finally{setDriveBusy(false)}}} className="h-11 w-full rounded-xl bg-emerald-700 hover:bg-emerald-800"><CloudUpload className="h-4 w-4"/>{driveBusy?"جارٍ الرفع...":"إنشاء نسخة مشفرة على Google Drive"}</Button></CardContent></Card>
  <div className="sticky bottom-24 z-10"><Button disabled={saving} onClick={save} className="h-12 w-full rounded-2xl bg-teal-700 text-base font-bold shadow-lg shadow-teal-900/15 hover:bg-teal-800"><Save className="h-5 w-5"/>{saving?"جارٍ الحفظ...":"حفظ الإعدادات والجدولة"}</Button></div>
  <div className="flex items-center justify-center gap-2 pb-2 text-xs text-slate-400"><CheckCircle2 className="h-4 w-4"/>بيانات الإعدادات تحفظ داخل الخزنة المشفرة المحلية</div>
 </div>
}
