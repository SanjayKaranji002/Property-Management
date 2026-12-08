import { useEffect, useRef, useState, type ComponentType, type FormEvent } from "react";
import { Building2, Eye, EyeOff, Handshake, KeyRound, Landmark, LogIn, RefreshCw, ShieldCheck, User as UserIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { ROLE_LABEL, type Role } from "../data";
import { useStore } from "../store";

/** Sign-in role choices; each has its own address, e.g. /signin/landlord. */
export const SIGNIN_ROLES: { role: Role; slug: string; icon: ComponentType<{ className?: string }>; blurb: string }[] = [
  { role: "admin", slug: "admin", icon: ShieldCheck, blurb: "Full control of the platform" },
  { role: "manager", slug: "manager", icon: Building2, blurb: "Day-to-day property operations" },
  { role: "broker", slug: "broker", icon: Handshake, blurb: "Your assigned properties" },
  { role: "finance", slug: "finance", icon: Landmark, blurb: "Collections and approvals" },
  { role: "landlord", slug: "landlord", icon: KeyRound, blurb: "Your portfolio and payments" },
  { role: "tenant", slug: "tenant", icon: UserIcon, blurb: "Your tenancy and rent" },
];

// No 0/O, 1/I/l: easy to read.
const CAPTCHA_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
const newCode = () => Array.from({ length: 5 }, () => CAPTCHA_CHARS[Math.floor(Math.random() * CAPTCHA_CHARS.length)]).join("");

/** Draws the code with rotated letters, lines and dots so it is hard for scripts to read. */
function Captcha({ code, onRefresh }: { code: string; onRefresh: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const dpr = window.devicePixelRatio || 1, w = 168, h = 52;
    c.width = w * dpr; c.height = h * dpr;
    const g = c.getContext("2d")!; g.scale(dpr, dpr);
    g.fillStyle = "#efe7dd"; g.fillRect(0, 0, w, h);
    const r = (a: number, b: number) => a + Math.random() * (b - a);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(12,29,55,${r(0.1, 0.35)})`; g.beginPath(); g.arc(r(0, w), r(0, h), r(0.6, 1.6), 0, Math.PI * 2); g.fill(); }
    [...code].forEach((ch, i) => {
      g.save();
      g.translate(18 + i * 29 + r(-3, 3), h / 2 + r(-5, 5));
      g.rotate(r(-0.45, 0.45));
      g.font = `${Math.round(r(24, 30))}px Georgia, serif`;
      g.fillStyle = i % 2 ? "#0c1d37" : "#8a6a24";
      g.textBaseline = "middle";
      g.fillText(ch, -8, 0);
      g.restore();
    });
    for (let i = 0; i < 4; i++) {
      g.strokeStyle = i % 2 ? "rgba(12,29,55,.55)" : "rgba(200,162,78,.8)"; g.lineWidth = r(1, 1.8);
      g.beginPath(); g.moveTo(r(0, 20), r(0, h)); g.bezierCurveTo(r(40, 80), r(0, h), r(90, 130), r(0, h), r(w - 20, w), r(0, h)); g.stroke();
    }
  }, [code]);
  return (
    <div className="flex items-center gap-2">
      {/* Local dev builds expose the code for automated tests (like a captcha provider's test keys); production builds do not. */}
      <canvas ref={ref} style={{ width: 168, height: 52 }} data-test-code={import.meta.env.DEV ? code : undefined} className="rounded-xl border border-border" role="img" aria-label="Captcha image. Use the refresh button for a new one." />
      <button type="button" onClick={onRefresh} className="flex h-10 w-10 items-center justify-center rounded-full border border-border hover:bg-muted" aria-label="New captcha" title="New captcha"><RefreshCw className="h-4 w-4" /></button>
    </div>
  );
}

function Logo({ big }: { big?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <svg width={big ? 52 : 36} height={big ? 52 : 36} viewBox="0 0 40 40" aria-hidden fill="none" stroke="#c8a24e" strokeWidth="1.6">
        <path d="M9 34V17l5-3v20" /><path d="M16 34V8l5-3v29" /><path d="M23 34V11l5 3v20" /><path d="M30 34V20l3 2v12" /><path d="M4 34.5h32" strokeLinecap="round" />
      </svg>
      <div className="leading-none">
        <div className={cn("font-display font-semibold tracking-[0.14em]", big ? "text-[2.6rem] text-white" : "text-[1.6rem] text-[#0c1d37] dark:text-[#efe7dd]")}>VOLK</div>
        <div className={cn("mt-1 font-medium tracking-[0.42em] text-[#c8a24e]", big ? "text-[11px]" : "text-[9px]")}>PROPERTIES</div>
      </div>
    </div>
  );
}

export function SignInPage() {
  const s = useStore();
  const fromPath = () => SIGNIN_ROLES.find((r) => window.location.pathname === `/signin/${r.slug}`)?.role ?? "admin";
  const [role, setRole] = useState<Role>(fromPath);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [code, setCode] = useState(newCode);
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState<string | null>(null);

  const pick = (r: Role) => {
    setRole(r); setError(null);
    history.replaceState(null, "", `/signin/${SIGNIN_ROLES.find((x) => x.role === r)!.slug}`);
  };
  useEffect(() => { if (!window.location.pathname.startsWith("/signin/")) pick(role); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const refresh = () => { setCode(newCode()); setAnswer(""); };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return setError("Enter your email and password.");
    if (answer.trim().toLowerCase() !== code.toLowerCase()) { refresh(); return setError("The captcha did not match. Try the new one."); }
    const err = s.signIn(email, password, role);
    if (err) { refresh(); setError(err); return; }
    history.replaceState(null, "", "/");
  };

  const current = SIGNIN_ROLES.find((r) => r.role === role)!;
  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Brand panel */}
      <aside className="relative hidden w-[42%] flex-col justify-between overflow-hidden bg-[#0c1d37] p-12 text-[#efe7dd] lg:flex">
        <div className="absolute inset-y-0 right-0 w-1.5 bg-[#c8a24e]" />
        <Logo big />
        <div>
          <div className="mb-6 h-[2px] w-16 bg-[#c8a24e]" />
          <h1 className="font-display text-[2.6rem] leading-tight text-white">Property Management Platform</h1>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-[#d9d2c7]">Properties, tenants, agreements, Ejari &amp; DEWA, collections and reminders in one place, with a dedicated view for every role.</p>
        </div>
        <p className="font-display text-2xl italic text-[#c8a24e]">Your Property. Our Priority.</p>
      </aside>

      {/* Form */}
      <main className="flex flex-1 items-center justify-center p-5 sm:p-10">
        <div className="w-full max-w-[520px]">
          <div className="mb-8 lg:hidden"><Logo /></div>
          <h2 className="text-[1.9rem] font-semibold tracking-tight">Sign in</h2>
          <p className="mt-1 text-sm text-muted-foreground">Choose how you are signing in, then enter your login details.</p>

          <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-3" role="tablist" aria-label="Sign in as">
            {SIGNIN_ROLES.map(({ role: r, icon: Icon }) => (
              <button key={r} type="button" role="tab" aria-selected={role === r} onClick={() => pick(r)}
                className={cn("flex items-center gap-2 rounded-2xl border px-3 py-2.5 text-left text-sm transition-colors",
                  role === r ? "border-[#0c1d37] bg-[#0c1d37] text-[#f9f5f2] dark:border-[#c8a24e] dark:bg-[#c8a24e] dark:text-[#0c1d37]" : "border-border bg-card hover:bg-muted")}>
                <Icon className="h-4 w-4 shrink-0" />{ROLE_LABEL[r]}
              </button>))}
          </div>

          <form onSubmit={submit} className="pm-card mt-5 space-y-4 rounded-[1.5rem] border border-border/70 bg-card p-6" noValidate>
            <div>
              <div className="text-base font-semibold">{ROLE_LABEL[role]} sign in</div>
              <div className="text-xs text-muted-foreground">{current.blurb}</div>
            </div>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium">Email</span>
              <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.ae"
                className="h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm outline-none focus:ring-2 focus:ring-ring" />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium">Password</span>
              <span className="relative block">
                <input type={show ? "text" : "password"} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)}
                  className="h-11 w-full rounded-xl border border-input bg-background px-3.5 pr-11 text-sm outline-none focus:ring-2 focus:ring-ring" />
                <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1.5 text-muted-foreground hover:bg-muted" aria-label={show ? "Hide password" : "Show password"}>
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </span>
            </label>
            <div className="space-y-1.5">
              <span className="text-xs font-medium">Type the characters you see</span>
              <div className="flex flex-wrap items-center gap-3">
                <Captcha code={code} onRefresh={refresh} />
                <input value={answer} onChange={(e) => setAnswer(e.target.value)} aria-label="Captcha answer" placeholder="Captcha" autoComplete="off" maxLength={5}
                  className="h-11 w-36 flex-1 rounded-xl border border-input bg-background px-3.5 font-mono text-sm tracking-[0.2em] outline-none focus:ring-2 focus:ring-ring" />
              </div>
            </div>
            {error && <p role="alert" className="rounded-xl bg-[#f6e1d8] px-3.5 py-2.5 text-sm text-[#9a3f22]">{error}</p>}
            <button type="submit" className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#0c1d37] text-sm font-medium text-[#f9f5f2] hover:brightness-110 dark:bg-[#c8a24e] dark:text-[#0c1d37]">
              <LogIn className="h-4 w-4" />Sign in as {ROLE_LABEL[role]}
            </button>
            <p className="text-center text-xs text-muted-foreground">Forgot your password? Ask your administrator to reset it.</p>
          </form>
        </div>
      </main>
    </div>
  );
}
