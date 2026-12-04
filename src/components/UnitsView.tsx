import { useMemo, useState } from "react";
import { Building2, Plus, Pencil, Trash2, Search, Phone, Home, Wallet, X, UserRound, Layers3 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { fmt, type AppState, type Unit, type UnitStatus } from "@/types";
import { toast } from "sonner";

interface Props { state: AppState; setState: React.Dispatch<React.SetStateAction<AppState>>; }
const empty: Omit<Unit,"id"> = { unitNumber:"", floor:"", monthlyRent:0, status:"شاغرة", tenantName:"", tenantPhone:"", notes:"" };

export function UnitsView({state,setState}:Props) {
 const [form,setForm]=useState<Omit<Unit,"id">>(empty);
 const [editId,setEditId]=useState<string|null>(null);
 const [open,setOpen]=useState(false);
 const [query,setQuery]=useState("");
 const [filter,setFilter]=useState("الكل");
 const reset=()=>{setForm(empty);setEditId(null);setOpen(false)};
 const stats=useMemo(()=>({all:state.units.length,rented:state.units.filter(x=>x.status==="مؤجرة").length,vacant:state.units.filter(x=>x.status==="شاغرة").length,maintenance:state.units.filter(x=>x.status==="تحت الصيانة").length}),[state.units]);
 const visible=state.units.filter(u=>(filter==="الكل"||u.status===filter)&&[u.unitNumber,u.tenantName,u.floor].join(" ").toLowerCase().includes(query.toLowerCase()));
 const save=()=>{
  if(!form.unitNumber.trim()){toast.error("رقم الشقة مطلوب");return}
  if(!Number.isFinite(form.monthlyRent)||form.monthlyRent<0){toast.error("قيمة الإيجار غير صحيحة");return}
  if(form.status==="مؤجرة"&&!form.tenantName.trim()){toast.error("أدخل اسم المستأجر للشقة المؤجرة");return}
  if(state.units.some(u=>u.unitNumber.trim().toLowerCase()===form.unitNumber.trim().toLowerCase()&&u.id!==editId)){toast.error("رقم الشقة مسجل مسبقاً");return}
  setState(s=>({...s,units:editId?s.units.map(u=>u.id===editId?{...form,id:editId}:u):[...s.units,{...form,id:crypto.randomUUID()}]}));
  toast.success(editId?"تم تحديث بيانات الشقة":"تمت إضافة الشقة");reset();
 };
 const edit=(u:Unit)=>{const {id,...rest}=u;setForm(rest);setEditId(id);setOpen(true)};
 const remove=(u:Unit)=>{
  const linked=state.rents.some(x=>x.unitId===u.id)||state.bills.some(x=>x.unitId===u.id);
  if(linked){toast.error("هذه الشقة مرتبطة بسجلات مالية. غيّر حالتها إلى شاغرة بدلاً من حذفها.");return}
  if(window.confirm("هل تريد حذف الشقة "+u.unitNumber+"؟")){setState(s=>({...s,units:s.units.filter(x=>x.id!==u.id)}));toast.success("تم حذف الشقة")}
 };
 return <div className="space-y-5">
  <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-semibold text-slate-500">إدارة الوحدات السكنية</p><h2 className="mt-1 text-2xl font-black text-slate-900">الشقق</h2><p className="mt-1 text-sm text-slate-500">كل بيانات وحداتك ومستأجريك في مكان واحد</p></div><Button onClick={()=>{reset();setOpen(true)}} className="h-11 rounded-2xl bg-teal-700 px-5 shadow-lg shadow-teal-900/10 hover:bg-teal-800"><Plus className="h-4 w-4"/>إضافة شقة</Button></div>
  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
   {[{label:"كل الشقق",value:stats.all,tone:"bg-slate-900",icon:Building2},{label:"مؤجرة",value:stats.rented,tone:"bg-teal-700",icon:Home},{label:"شاغرة",value:stats.vacant,tone:"bg-amber-500",icon:Layers3},{label:"صيانة",value:stats.maintenance,tone:"bg-sky-700",icon:Wallet}].map(x=><Card key={x.label} className="overflow-hidden rounded-2xl border-0 shadow-sm"><CardContent className="flex items-center justify-between p-4"><div><p className="text-xs font-semibold text-slate-500">{x.label}</p><p className="mt-1 text-2xl font-black text-slate-900">{x.value}</p></div><span className={`grid h-10 w-10 place-items-center rounded-xl text-white ${x.tone}`}><x.icon className="h-5 w-5"/></span></CardContent></Card>)}
  </div>
  {open&&<Card className="overflow-hidden rounded-3xl border border-teal-100 shadow-lg shadow-slate-900/5"><div className="flex items-center justify-between bg-teal-800 px-5 py-4 text-white"><div><p className="text-xs text-teal-100">{editId?"تحديث بيانات الوحدة":"تسجيل وحدة جديدة"}</p><h3 className="mt-1 text-lg font-black">{editId?"تعديل الشقة":"إضافة شقة"}</h3></div><button onClick={reset} className="rounded-xl bg-white/15 p-2"><X className="h-5 w-5"/></button></div><CardContent className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
   <div className="space-y-1.5"><Label>رقم الشقة *</Label><Input className="h-12 rounded-xl" placeholder="مثال: 101" value={form.unitNumber} onChange={e=>setForm({...form,unitNumber:e.target.value})}/></div>
   <div className="space-y-1.5"><Label>الطابق</Label><Input className="h-12 rounded-xl" placeholder="مثال: الثاني" value={form.floor} onChange={e=>setForm({...form,floor:e.target.value})}/></div>
   <div className="space-y-1.5"><Label>الإيجار الشهري</Label><Input className="h-12 rounded-xl" type="number" min="0" value={form.monthlyRent||""} onChange={e=>setForm({...form,monthlyRent:Number(e.target.value)})}/></div>
   <div className="space-y-1.5"><Label>حالة الشقة</Label><Select value={form.status} onValueChange={v=>setForm({...form,status:v as UnitStatus})}><SelectTrigger className="h-12 rounded-xl"><SelectValue/></SelectTrigger><SelectContent><SelectItem value="مؤجرة">مؤجرة</SelectItem><SelectItem value="شاغرة">شاغرة</SelectItem><SelectItem value="تحت الصيانة">تحت الصيانة</SelectItem></SelectContent></Select></div>
   <div className="space-y-1.5"><Label>اسم المستأجر</Label><Input className="h-12 rounded-xl" placeholder="اسم المستأجر" value={form.tenantName} onChange={e=>setForm({...form,tenantName:e.target.value})}/></div>
   <div className="space-y-1.5"><Label>رقم الهاتف</Label><Input className="h-12 rounded-xl" dir="ltr" placeholder="+967..." value={form.tenantPhone} onChange={e=>setForm({...form,tenantPhone:e.target.value})}/></div>
   <div className="space-y-1.5 sm:col-span-2 lg:col-span-3"><Label>ملاحظات</Label><Input className="h-12 rounded-xl" placeholder="ملاحظات إضافية (اختياري)" value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})}/></div>
   <div className="flex gap-2 sm:col-span-2 lg:col-span-3"><Button onClick={save} className="h-11 flex-1 rounded-xl bg-teal-700">{editId?"حفظ التعديلات":"حفظ الشقة"}</Button><Button onClick={reset} variant="outline" className="h-11 rounded-xl px-6">إلغاء</Button></div>
  </CardContent></Card>}
  <div className="flex flex-col gap-3 sm:flex-row"><div className="relative flex-1"><Search className="absolute right-3 top-3 h-4 w-4 text-slate-400"/><Input className="h-11 rounded-xl border-slate-200 bg-white pr-10" placeholder="ابحث برقم الشقة أو اسم المستأجر..." value={query} onChange={e=>setQuery(e.target.value)}/></div><Select value={filter} onValueChange={setFilter}><SelectTrigger className="h-11 w-full rounded-xl bg-white sm:w-48"><SelectValue/></SelectTrigger><SelectContent>{["الكل","مؤجرة","شاغرة","تحت الصيانة"].map(x=><SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent></Select></div>
  {visible.length===0?<Card className="rounded-3xl border-dashed shadow-none"><CardContent className="flex flex-col items-center py-12 text-center"><Building2 className="h-10 w-10 text-slate-300"/><p className="mt-3 font-bold text-slate-700">لا توجد شقق مطابقة</p><p className="mt-1 text-sm text-slate-400">أضف شقة جديدة أو غيّر خيارات البحث</p></CardContent></Card>:<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{visible.map(u=>{const rents=state.rents.filter(r=>r.unitId===u.id);const remaining=rents.reduce((a,r)=>a+r.amount-r.paidAmount,0);const tone=u.status==="مؤجرة"?"bg-teal-50 text-teal-800":u.status==="شاغرة"?"bg-amber-50 text-amber-800":"bg-sky-50 text-sky-800";return <Card key={u.id} className="group overflow-hidden rounded-3xl border-0 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"><div className="h-1.5 bg-gradient-to-l from-teal-700 via-teal-500 to-emerald-300"/><CardContent className="space-y-4 p-4"><div className="flex items-start justify-between"><div className="flex items-center gap-3"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-700"><Home className="h-6 w-6"/></span><div><p className="text-xs font-semibold text-slate-400">الوحدة السكنية</p><h3 className="text-xl font-black text-slate-900">شقة {u.unitNumber}</h3><p className="text-xs text-slate-500">الطابق {u.floor||"—"}</p></div></div><Badge className={`rounded-full border-0 px-3 py-1 ${tone}`}>{u.status}</Badge></div><div className="grid grid-cols-2 gap-2"><div className="rounded-2xl bg-slate-50 p-3"><p className="text-[11px] font-semibold text-slate-500">الإيجار الشهري</p><p className="mt-1 text-base font-black text-slate-900">{fmt(u.monthlyRent)} <span className="text-[10px] font-medium text-slate-500">ريال</span></p></div><div className="rounded-2xl bg-rose-50 p-3"><p className="text-[11px] font-semibold text-rose-600">المتبقي</p><p className="mt-1 text-base font-black text-rose-700">{fmt(remaining)} <span className="text-[10px] font-medium">ريال</span></p></div></div><div className="flex items-center gap-2 text-sm text-slate-600"><UserRound className="h-4 w-4 text-slate-400"/><span className="truncate">{u.tenantName||"لا يوجد مستأجر مسجل"}</span></div>{u.tenantPhone&&<div className="flex items-center gap-2 text-sm text-slate-500" dir="ltr"><Phone className="h-4 w-4"/><span>{u.tenantPhone}</span></div>}<div className="flex gap-2 border-t border-slate-100 pt-3"><Button variant="outline" onClick={()=>edit(u)} className="h-10 flex-1 rounded-xl"><Pencil className="h-4 w-4"/>تعديل</Button><Button variant="outline" onClick={()=>remove(u)} className="h-10 w-10 rounded-xl px-0 text-rose-600 hover:bg-rose-50"><Trash2 className="h-4 w-4"/></Button></div></CardContent></Card>})}</div>}
 </div>
}
