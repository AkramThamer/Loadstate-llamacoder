import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { billStatus, fmt, type AppState, type Payment, type UtilityType } from "@/types";
import { toast } from "sonner";
import { Plus, Zap, Droplets, MessageCircle, MessageSquareText } from "lucide-react";
import { whatsappUrl, smsUrl } from "@/lib/messaging";
type Props={state:AppState;setState:React.Dispatch<React.SetStateAction<AppState>>;addPayment:(p:Omit<Payment,"id">)=>void};
const monthNow=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")};
export function UtilitiesView({state,setState,addPayment}:Props){
 const [open,setOpen]=useState(false),[editId,setEditId]=useState<string|null>(null);
 const [type,setType]=useState<UtilityType>("كهرباء"),[unitId,setUnitId]=useState("shared"),[month,setMonth]=useState(monthNow()),[dueDate,setDueDate]=useState(monthNow()+"-20"),[amount,setAmount]=useState(0),[notes,setNotes]=useState("");
 const [previousReading,setPreviousReading]=useState(0),[currentReading,setCurrentReading]=useState(0),[ratePerUnit,setRatePerUnit]=useState(0);
 const reset=()=>{setOpen(false);setEditId(null);setAmount(0);setNotes("");setPreviousReading(0);setCurrentReading(0);setRatePerUnit(0)};
 const save=()=>{
  if(!Number.isFinite(amount)||amount<=0){toast.error("أدخل قيمة فاتورة صحيحة");return}
  if(previousReading<0||currentReading<previousReading){toast.error("تحقق من قراءات العداد");return}
  const unit=state.units.find(x=>x.id===unitId),old=state.bills.find(x=>x.id===editId);
  const item={id:editId??crypto.randomUUID(),utilityType:type,unitId:unit?.id??null,unitLabel:unit?"شقة "+unit.unitNumber:"العمارة",billingMonth:month,dueDate,totalAmount:amount,paidAmount:old?.paidAmount??0,status:billStatus(amount,old?.paidAmount??0),notes,previousReading,currentReading,consumption:currentReading-previousReading,ratePerUnit};
  setState(s=>({...s,bills:editId?s.bills.map(x=>x.id===editId?item:x):[item,...s.bills]}));toast.success(editId?"تم تعديل الفاتورة":"تمت إضافة الفاتورة");reset();
 };
 const edit=(b:AppState["bills"][number])=>{setEditId(b.id);setType(b.utilityType);setUnitId(b.unitId??"shared");setMonth(b.billingMonth);setDueDate(b.dueDate);setAmount(b.totalAmount);setNotes(b.notes);setPreviousReading(b.previousReading??0);setCurrentReading(b.currentReading??0);setRatePerUnit(b.ratePerUnit??0);setOpen(true)};
 const pay=(id:string)=>{const b=state.bills.find(x=>x.id===id);if(!b)return;const remaining=b.totalAmount-b.paidAmount;if(remaining<=0)return;const paid=b.totalAmount;setState(s=>({...s,bills:s.bills.map(x=>x.id===id?{...x,paidAmount:paid,status:billStatus(x.totalAmount,paid)}:x)}));addPayment({type:b.utilityType==="كهرباء"?"دفع كهرباء":"دفع مياه",amount:remaining,date:new Date().toISOString().slice(0,10),unitLabel:b.unitLabel,personName:"",method:"نقدًا",notes:"سداد فاتورة "+b.utilityType});toast.success("تم تسجيل السداد")};
 return <div className="space-y-5">
  <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-2xl font-black">فواتير الكهرباء والمياه</h2><p className="text-sm text-slate-500">القراءات والاستهلاك والفواتير والسداد</p></div><Button onClick={()=>{reset();setOpen(true)}} className="bg-teal-700"><Plus className="ml-2 h-4 w-4"/>إضافة فاتورة</Button></div>
  {open&&<Card className="rounded-2xl border-teal-200"><CardHeader><CardTitle>{editId?"تعديل فاتورة":"فاتورة جديدة"}</CardTitle></CardHeader><CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
   <div><Label>النوع</Label><Select value={type} onValueChange={v=>setType(v as UtilityType)}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="كهرباء">كهرباء</SelectItem><SelectItem value="مياه">مياه</SelectItem></SelectContent></Select></div>
   <div><Label>الشقة/العمارة</Label><Select value={unitId} onValueChange={setUnitId}><SelectTrigger><SelectValue/></SelectTrigger><SelectContent><SelectItem value="shared">العمارة مشتركة</SelectItem>{state.units.map(x=><SelectItem key={x.id} value={x.id}>شقة {x.unitNumber}</SelectItem>)}</SelectContent></Select></div>
   <div><Label>الشهر</Label><Input type="month" value={month} onChange={e=>setMonth(e.target.value)}/></div>
   <div><Label>تاريخ الاستحقاق</Label><Input type="date" value={dueDate} onChange={e=>setDueDate(e.target.value)}/></div>
   <div><Label>القراءة السابقة</Label><Input type="number" min="0" value={previousReading||""} onChange={e=>setPreviousReading(Number(e.target.value))}/></div>
   <div><Label>القراءة الحالية</Label><Input type="number" min="0" value={currentReading||""} onChange={e=>setCurrentReading(Number(e.target.value))}/></div>
   <div><Label>معدل سعر الوحدة</Label><Input type="number" min="0" value={ratePerUnit||""} onChange={e=>setRatePerUnit(Number(e.target.value))}/></div>
   <div className="rounded-xl bg-teal-50 p-3 text-sm font-bold text-teal-800">معدل الاستهلاك: {Math.max(0,currentReading-previousReading)}</div>
   <div><Label>إجمالي قيمة الفاتورة</Label><Input type="number" min="1" value={amount||""} onChange={e=>setAmount(Number(e.target.value))}/></div>
   <div><Label>ملاحظات</Label><Input value={notes} onChange={e=>setNotes(e.target.value)}/></div>
   <div className="flex items-end gap-2"><Button onClick={save} className="bg-teal-700">حفظ</Button><Button variant="outline" onClick={reset}>إلغاء</Button></div>
  </CardContent></Card>}
  <div className="grid gap-3 lg:grid-cols-2">{state.bills.map(b=>{const phone=state.units.find(x=>x.id===b.unitId)?.tenantPhone??"";const template=state.settings?.messageTemplates?.bill??"تذكير فاتورة {type} لشهر {month}: المتبقي {remaining}، الاستحقاق {dueDate}";const msg=template.replace(/\{name\}/g,state.units.find(x=>x.id===b.unitId)?.tenantName??"").replace(/\{unit\}/g,b.unitLabel).replace(/\{month\}/g,b.billingMonth).replace(/\{type\}/g,b.utilityType).replace(/\{amount\}/g,fmt(b.totalAmount)).replace(/\{paid\}/g,fmt(b.paidAmount)).replace(/\{remaining\}/g,fmt(b.totalAmount-b.paidAmount)).replace(/\{dueDate\}/g,b.dueDate);const wa=whatsappUrl(phone,msg),sms=smsUrl(phone,msg);return <Card key={b.id} className="rounded-2xl"><CardContent className="space-y-3 p-4"><div className="flex items-start justify-between"><div className="flex items-center gap-2">{b.utilityType==="كهرباء"?<Zap className="text-amber-600"/>:<Droplets className="text-sky-600"/>}<div><p className="font-bold">{b.utilityType} — {b.unitLabel}</p><p className="text-xs text-slate-500">{b.billingMonth} • استحقاق {b.dueDate}</p></div></div><Badge>{b.status}</Badge></div>
   <div className="grid grid-cols-2 gap-2 text-sm"><p>الإجمالي: <b>{fmt(b.totalAmount)}</b></p><p>المتبقي: <b className="text-rose-700">{fmt(b.totalAmount-b.paidAmount)}</b></p><p>القراءة السابقة: {b.previousReading??"—"}</p><p>القراءة الحالية: {b.currentReading??"—"}</p><p>الاستهلاك: <b>{b.consumption??"—"}</b></p><p>سعر الوحدة: {b.ratePerUnit??"—"}</p></div>
   <div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={()=>edit(b)}>تعديل</Button><Button size="sm" variant="outline" disabled={b.paidAmount>0} onClick={()=>{if(window.confirm("هل تريد حذف الفاتورة؟"))setState(s=>({...s,bills:s.bills.filter(x=>x.id!==b.id)}))}}>حذف</Button>{b.totalAmount>b.paidAmount&&<Button size="sm" onClick={()=>pay(b.id)} className="bg-teal-700">تسجيل السداد</Button>}{wa&&<a href={wa} target="_blank" rel="noreferrer" className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700"><MessageCircle className="inline h-4 w-4"/> واتساب</a>}{sms&&<a href={sms} className="rounded-lg bg-sky-50 px-3 py-2 text-xs font-bold text-sky-700"><MessageSquareText className="inline h-4 w-4"/> SMS</a>}</div>
  </CardContent></Card>})}</div>
 </div>
}