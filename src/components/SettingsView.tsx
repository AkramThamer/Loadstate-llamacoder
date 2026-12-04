import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { AppState } from "@/types";
import { toast } from "sonner";
import { LocalNotifications } from "@capacitor/local-notifications";

type Props = { state: AppState; setState: React.Dispatch<React.SetStateAction<AppState>>; backupToDrive: (clientId: string) => Promise<void> };
const defaults = {
  rent: "مرحباً {name}، نذكركم بسداد إيجار {unit} عن شهر {month}. المبلغ {amount}، المدفوع {paid}، المتبقي {remaining}. موعد السداد {dueDate}.",
  bill: "مرحباً {name}، فاتورة {type} لشهر {month} على {unit}. الإجمالي {amount}، المدفوع {paid}، المتبقي {remaining}. الاستحقاق {dueDate}.",
  payment: "تم استلام مبلغ {amount} من {name} مقابل {purpose} بتاريخ {date}. شكراً لكم.",
  debt: "مرحباً {name}، نذكركم بالدين المستحق. الأصل {amount}، المسدد {paid}، المتبقي {remaining}، تاريخ الاستحقاق {dueDate}.",
};
export function SettingsView({state,setState,backupToDrive}:Props) {
 const current={...defaults,...state.settings?.messageTemplates};
 const [templates,setTemplates]=useState(current);
 const [enabled,setEnabled]=useState(state.settings?.debtReminderEnabled ?? false);
 const [days,setDays]=useState(state.settings?.debtReminderDays ?? 3);
 const [time,setTime]=useState(state.settings?.debtReminderTime ?? "09:00");
 const [driveClientId,setDriveClientId]=useState(state.settings?.googleDriveClientId ?? "");
 const [driveBusy,setDriveBusy]=useState(false);
 const save=async()=>{setState(s=>({...s,settings:{...s.settings,messageTemplates:templates,debtReminderEnabled:enabled,debtReminderDays:days,debtReminderTime:time,googleDriveClientId:driveClientId.trim()}}));try{await LocalNotifications.cancel({notifications:[{id:8201}]});if(enabled){let permission=await LocalNotifications.checkPermissions();if(permission.display!=="granted")permission=await LocalNotifications.requestPermissions();if(permission.display!=="granted"){toast.error("لم يتم منح إذن الإشعارات");return;}const [hour,minute]=time.split(":").map(Number);await LocalNotifications.schedule({notifications:[{id:8201,title:"عمارتنا — تذكير الديون",body:`راجع الديون المستحقة خلال ${days} أيام وأرسل المطالبات`,schedule:{on:{hour,minute},allowWhileIdle:true},extra:{screen:"debts"}}]});}toast.success(enabled?"تم حفظ الإعدادات وجدولة التذكير اليومي":"تم حفظ الإعدادات وإيقاف التذكير");}catch{toast.error("تعذر جدولة الإشعار على هذا الجهاز");}};
 const fields=[["rent","رسالة الإيجارات"],["bill","رسالة الفواتير"],["payment","رسالة تأكيد السداد"],["debt","رسالة المطالبة بالديون"]] as const;
 return <div className="space-y-5">
  <div><h2 className="text-2xl font-black">الإعدادات</h2><p className="text-sm text-slate-500">تخصيص الرسائل ومواعيد تذكير الديون</p></div>
  <Card className="rounded-2xl"><CardHeader><CardTitle>قوالب الرسائل القابلة للتحرير</CardTitle></CardHeader><CardContent className="space-y-4">
   <p className="text-xs leading-6 text-slate-500">يمكنك كتابة نص الرسالة كما تريد. المتغيرات المتاحة: <code>{"{name}"}</code>، <code>{"{unit}"}</code>، <code>{"{month}"}</code>، <code>{"{amount}"}</code>، <code>{"{paid}"}</code>، <code>{"{remaining}"}</code>، <code>{"{dueDate}"}</code>، <code>{"{type}"}</code>، <code>{"{purpose}"}</code>، <code>{"{date}"}</code>.</p>
   {fields.map(([key,label])=><div key={key} className="space-y-2"><Label>{label}</Label><textarea className="min-h-24 w-full rounded-xl border border-slate-200 p-3 text-sm" value={templates[key]} onChange={e=>setTemplates(t=>({...t,[key]:e.target.value}))}/></div>)}
  </CardContent></Card>
  <Card className="rounded-2xl"><CardHeader><CardTitle>جدولة المطالبة بالديون</CardTitle></CardHeader><CardContent className="space-y-4">
   <label className="flex items-center gap-3 text-sm font-semibold"><input type="checkbox" checked={enabled} onChange={e=>setEnabled(e.target.checked)}/> تفعيل إشعار يومي على الجهاز</label>
   <div className="grid gap-3 sm:grid-cols-2"><div className="space-y-2"><Label>قبل الاستحقاق (أيام)</Label><Input type="number" min="0" max="60" value={days} onChange={e=>setDays(Math.max(0,Number(e.target.value)))}/></div><div className="space-y-2"><Label>وقت التذكير المفضل</Label><Input type="time" value={time} onChange={e=>setTime(e.target.value)}/></div></div>
   <p className="rounded-xl bg-amber-50 p-3 text-xs leading-6 text-amber-800">ملاحظة: سيظهر إشعار يومي في الوقت المحدد لتذكير المسؤول بمراجعة الديون. الإشعار لا يرسل رسائل WhatsApp أو SMS تلقائياً؛ يلزم فتح التطبيق ثم تأكيد الإرسال من خلال التطبيق المختار.</p>
  </CardContent></Card>
  <Card className="rounded-2xl"><CardHeader><CardTitle>النسخ الاحتياطي المشفر إلى Google Drive</CardTitle></CardHeader><CardContent className="space-y-3"><div className="space-y-2"><Label>Google OAuth Client ID</Label><Input value={driveClientId} onChange={e=>setDriveClientId(e.target.value)} placeholder="xxxxx.apps.googleusercontent.com" dir="ltr"/></div><p className="text-xs leading-6 text-slate-500">يتطلب إنشاء OAuth Client من Google Cloud وتفعيل Google Drive API وإضافة نطاق التطبيق ضمن Authorized JavaScript origins. يتم تشفير البيانات قبل الرفع، ولا نحفظ رمز دخول Google.</p><Button disabled={driveBusy||!driveClientId.trim()} onClick={async()=>{setDriveBusy(true);try{await backupToDrive(driveClientId);toast.success("تم رفع النسخة المشفرة إلى Google Drive");}catch(e){toast.error(e instanceof Error?e.message:"تعذر النسخ إلى Google Drive");}finally{setDriveBusy(false);}}} className="w-full bg-emerald-700">{driveBusy?"جارٍ الرفع...":"نسخ مشفر إلى Google Drive"}</Button></CardContent></Card>
  <Button onClick={save} className="w-full bg-teal-700">حفظ جميع الإعدادات</Button>
 </div>;
}