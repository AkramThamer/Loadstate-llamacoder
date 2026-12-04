import { useEffect, useMemo, useState, type FormEvent, type ReactNode, type Dispatch, type SetStateAction, type ChangeEvent, useRef } from "react";
import { Building2, Eye, EyeOff, Fingerprint, KeyRound, LockKeyhole, ShieldCheck } from "lucide-react";
import type { AppState } from "@/types";

const VAULT_KEY = "omartna.secure.v1";
const PBKDF2_ITERATIONS = 310_000;

declare global { interface Window { google?: { accounts: { oauth2: { initTokenClient: (config: { client_id: string; scope: string; callback: (response: { access_token?: string; error?: string }) => void }) => { requestAccessToken: () => void } } } } } }

type VaultRecord = {
  version: 1;
  username: string;
  salt: string;
  iv: string;
  ciphertext: string;
};

type RenderProps = {
  state: AppState;
  setState: Dispatch<SetStateAction<AppState>>;
  lock: () => void;
  backup: () => Promise<void>;
  backupToDrive: (clientId: string) => Promise<void>;
};

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return btoa(binary);
}

function fromBase64(value: string): Uint8Array {
  const binary = atob(value);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: PBKDF2_ITERATIONS, hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

async function encryptState(state: AppState, key: CryptoKey): Promise<{ iv: string; ciphertext: string }> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plain = new TextEncoder().encode(JSON.stringify(state));
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plain);
  return { iv: toBase64(iv), ciphertext: toBase64(new Uint8Array(encrypted)) };
}

async function decryptState(record: VaultRecord, password: string): Promise<{ state: AppState; key: CryptoKey }> {
  const key = await deriveKey(password, fromBase64(record.salt));
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromBase64(record.iv) },
    key,
    fromBase64(record.ciphertext)
  );
  const parsed = JSON.parse(new TextDecoder().decode(plain)) as AppState;
  if (!parsed || !Array.isArray(parsed.units) || !Array.isArray(parsed.rents) ||
      !Array.isArray(parsed.bills) || !Array.isArray(parsed.debts) || !Array.isArray(parsed.payments)) {
    throw new Error("بيانات الخزنة غير صالحة");
  }
  return { state: parsed, key };
}

function readVault(): VaultRecord | null {
  try {
    const raw = localStorage.getItem(VAULT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as VaultRecord;
    if (parsed.version !== 1 || !parsed.username || !parsed.salt || !parsed.iv || !parsed.ciphertext) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function AuthGate({ children }: { children: (props: RenderProps) => ReactNode }) {
  const existingVault = useMemo(() => readVault(), []);
  const [vault, setVault] = useState<VaultRecord | null>(existingVault);
  const [mode, setMode] = useState<"setup" | "login">(existingVault ? "login" : "setup");
  const [username, setUsername] = useState(existingVault?.username ?? "");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [unlocked, setUnlocked] = useState<AppState | null>(null);
  const [key, setKey] = useState<CryptoKey | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const backupInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!unlocked || !key) return;
    let cancelled = false;
    void encryptState(unlocked, key).then((encrypted) => {
      if (cancelled) return;
      const current = readVault();
      if (!current) return;
      localStorage.setItem(VAULT_KEY, JSON.stringify({ ...current, ...encrypted }));
    }).catch(() => {
      if (!cancelled) setError("تعذر حفظ البيانات المشفرة. تحقق من مساحة التخزين.");
    });
    return () => { cancelled = true; };
  }, [unlocked, key]);

  const backup = async () => {
    if (!unlocked || !key) return;
    const current = readVault();
    if (!current) throw new Error("الخزنة غير متاحة");
    const encrypted = await encryptState(unlocked, key);
    const payload = {
      format: "omartna-encrypted-backup",
      version: 1,
      exportedAt: new Date().toISOString(),
      vault: { ...current, ...encrypted },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `omartna-backup-${new Date().toISOString().slice(0, 10)}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const backupToDrive = async (clientId: string) => {
    if (!unlocked || !key) throw new Error("افتح الخزنة أولاً");
    if (!clientId.trim()) throw new Error("أدخل Google OAuth Client ID");
    if (!window.google?.accounts?.oauth2) throw new Error("تعذر تحميل خدمة تسجيل الدخول إلى Google");
    const token = await new Promise<string>((resolve, reject) => {
      const client = window.google!.accounts.oauth2.initTokenClient({
        client_id: clientId.trim(),
        scope: "https://www.googleapis.com/auth/drive.file",
        callback: (response) => response.access_token ? resolve(response.access_token) : reject(new Error(response.error || "تعذر الحصول على إذن Google Drive")),
      });
      client.requestAccessToken();
    });
    const current = readVault();
    if (!current) throw new Error("الخزنة غير متاحة");
    const encrypted = await encryptState(unlocked, key);
    const payload = { format: "omartna-encrypted-backup", version: 1, exportedAt: new Date().toISOString(), vault: { ...current, ...encrypted } };
    const boundary = "omartna_" + crypto.randomUUID().replace(/-/g, "");
    const body = new Blob([
      "--" + boundary + "\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n" + JSON.stringify({ name: "omartna-backup-" + new Date().toISOString().slice(0,10) + ".json", mimeType: "application/json" }) + "\r\n",
      "--" + boundary + "\r\nContent-Type: application/json\r\n\r\n" + JSON.stringify(payload) + "\r\n",
      "--" + boundary + "--",
    ], { type: "multipart/related; boundary=" + boundary });
    const response = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name", { method: "POST", headers: { Authorization: "Bearer " + token }, body });
    if (!response.ok) throw new Error("فشل رفع النسخة إلى Google Drive: " + response.status);
  };

  const restoreBackup = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      const payload = JSON.parse(await file.text()) as {
        format: string;
        version: number;
        vault: VaultRecord;
      };
      if (payload.format !== "omartna-encrypted-backup" || payload.version !== 1 || !payload.vault) {
        throw new Error("صيغة النسخة الاحتياطية غير مدعومة");
      }
      if (!username.trim() || payload.vault.username.toLowerCase() !== username.trim().toLowerCase()) {
        throw new Error("اسم المستخدم لا يطابق النسخة الاحتياطية");
      }
      const restored = await decryptState(payload.vault, password);
      localStorage.setItem(VAULT_KEY, JSON.stringify(payload.vault));
      setVault(payload.vault);
      setKey(restored.key);
      setUnlocked(restored.state);
    } catch {
      setError("تعذرت استعادة النسخة. تحقق من الملف واسم المستخدم وكلمة المرور.");
    } finally {
      setBusy(false);
      event.target.value = "";
    }
  };

  const lock = () => {
    setUnlocked(null);
    setKey(null);
    setPassword("");
    setConfirmPassword("");
    setMode("login");
    setError("");
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (!username.trim()) {
      setError("أدخل اسم المستخدم.");
      return;
    }
    if (password.length < 10) {
      setError("كلمة المرور يجب ألا تقل عن 10 أحرف.");
      return;
    }
    if (mode === "setup" && password !== confirmPassword) {
      setError("كلمتا المرور غير متطابقتين.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "setup") {
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const derived = await deriveKey(password, salt);
        const initialState: AppState = { units: [], rents: [], bills: [], debts: [], payments: [] };
        const encrypted = await encryptState(initialState, derived);
        const nextVault: VaultRecord = {
          version: 1,
          username: username.trim(),
          salt: toBase64(salt),
          ...encrypted,
        };
        localStorage.setItem(VAULT_KEY, JSON.stringify(nextVault));
        setVault(nextVault);
        setKey(derived);
        setUnlocked(initialState);
      } else {
        const stored = vault ?? readVault();
        if (!stored || stored.username.toLowerCase() !== username.trim().toLowerCase()) {
          throw new Error("اسم المستخدم أو كلمة المرور غير صحيحة.");
        }
        const result = await decryptState(stored, password);
        setKey(result.key);
        setUnlocked(result.state);
      }
    } catch {
      setError(mode === "login" ? "اسم المستخدم أو كلمة المرور غير صحيحة." : "تعذر إنشاء الخزنة الآمنة على هذا الجهاز.");
    } finally {
      setBusy(false);
    }
  };

  const updateState: Dispatch<SetStateAction<AppState>> = (next) => {
    setUnlocked((current) => {
      if (!current) return current;
      return typeof next === "function" ? next(current) : next;
    });
  };

  if (unlocked && key) return <>{children({ state: unlocked, setState: updateState, lock, backup, backupToDrive })}</>;

  return (
    <main dir="rtl" className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 px-4 py-10">
      <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-teal-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-emerald-400/10 blur-3xl" />
      <section className="relative w-full max-w-md overflow-hidden rounded-[2rem] border border-white/10 bg-white shadow-2xl">
        <div className="bg-gradient-to-br from-teal-800 via-teal-700 to-emerald-600 px-8 pb-8 pt-9 text-center text-white">
          <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-2xl border border-white/20 bg-white/10 shadow-inner">
            <Building2 className="h-8 w-8" />
          </div>
          <h1 className="text-3xl font-black tracking-tight">عمارتنا</h1>
          <p className="mt-2 text-sm text-teal-50/90">نظام إدارة عقارك وحساباتك</p>
          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-teal-50">
            <ShieldCheck className="h-4 w-4" /> حماية وتشفير على هذا الجهاز
          </div>
        </div>

        <form onSubmit={submit} className="space-y-5 px-7 py-7">
          <input ref={backupInput} type="file" accept="application/json,.json" className="hidden" onChange={restoreBackup} />
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">{mode === "setup" ? "إنشاء حساب المالك" : "مرحباً بعودتك"}</h2>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              {mode === "setup" ? "أنشئ بيانات الدخول لتأمين سجلات العمارة." : "سجّل الدخول لفك تشفير بياناتك وفتح التطبيق."}
            </p>
          </div>

          <label className="block space-y-2">
            <span className="text-sm font-bold text-slate-700">اسم المستخدم</span>
            <span className="relative block">
              <Fingerprint className="absolute right-3 top-3 h-5 w-5 text-slate-400" />
              <input value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pr-11 pl-4 text-left text-sm outline-none transition focus:border-teal-600 focus:bg-white focus:ring-4 focus:ring-teal-600/10" placeholder="اسم المستخدم" />
            </span>
          </label>

          <label className="block space-y-2">
            <span className="text-sm font-bold text-slate-700">كلمة المرور</span>
            <span className="relative block">
              <KeyRound className="absolute right-3 top-3 h-5 w-5 text-slate-400" />
              <input value={password} onChange={(e) => setPassword(e.target.value)} type={showPassword ? "text" : "password"} autoComplete={mode === "setup" ? "new-password" : "current-password"} className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pr-11 pl-12 text-left text-sm outline-none transition focus:border-teal-600 focus:bg-white focus:ring-4 focus:ring-teal-600/10" placeholder="10 أحرف على الأقل" />
              <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute left-3 top-3 text-slate-400" aria-label="إظهار كلمة المرور">
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </button>
            </span>
          </label>

          {mode === "setup" && (
            <label className="block space-y-2">
              <span className="text-sm font-bold text-slate-700">تأكيد كلمة المرور</span>
              <input value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} type={showPassword ? "text" : "password"} autoComplete="new-password" className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-left text-sm outline-none transition focus:border-teal-600 focus:bg-white focus:ring-4 focus:ring-teal-600/10" placeholder="أعد كتابة كلمة المرور" />
            </label>
          )}

          {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm font-medium text-rose-700">{error}</p>}

          <button type="submit" disabled={busy} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 font-bold text-white shadow-lg shadow-teal-700/20 transition hover:bg-teal-800 disabled:cursor-wait disabled:opacity-60">
            <LockKeyhole className="h-5 w-5" /> {busy ? "جارٍ التحقق..." : mode === "setup" ? "إنشاء الحساب وتأمين البيانات" : "تسجيل الدخول"}
          </button>

          <button type="button" onClick={() => backupInput.current?.click()} disabled={busy || !password || !username.trim()} className="h-11 w-full rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40">استعادة نسخة احتياطية مشفرة</button>

          <div className="rounded-xl bg-slate-50 p-3 text-xs leading-6 text-slate-500">
            <strong className="text-slate-700">تنبيه أمني:</strong> تُشفّر سجلات التطبيق بخوارزمية AES-256-GCM، ويُشتق مفتاحها من كلمة المرور. لا يمكن استعادة البيانات إذا نسيت كلمة المرور أو حذفت بيانات التطبيق دون نسخة احتياطية.
          </div>
          {mode === "login" && (
            <p className="text-center text-xs text-slate-400">بيانات الدخول محلية على هذا الجهاز ولا تمثل حساباً سحابياً.</p>
          )}
        </form>
      </section>
    </main>
  );
}
