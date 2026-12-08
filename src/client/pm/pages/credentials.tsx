import { useState } from "react";
import { ArrowLeft, Check, Copy, Eye, EyeOff, KeyRound, Plus, RefreshCw, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { ROLE_LABEL, passwordProblem, type Role, type User } from "../data";
import { useStore } from "../store";
import { Field, Modal, NSelect, Page, Pill, SearchBox, Table, Td } from "../ui";
import { SIGNIN_ROLES } from "./signin";

export const genPassword = () => {
  const letters = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz", digits = "23456789", all = letters + digits + "@#$";
  const pick = (set: string) => set[Math.floor(Math.random() * set.length)];
  const rest = Array.from({ length: 8 }, () => pick(all)).join("");
  return pick(letters).toUpperCase() + rest + pick(digits);
};
export const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());
const signinUrl = (r: Role) => `${window.location.origin}/signin/${SIGNIN_ROLES.find((x) => x.role === r)!.slug}`;

/** Admin-only list of every sign-in account, with add, reset password and enable / disable. */
export function CredentialsPage() {
  const s = useStore();
  const [q, setQ] = useState("");
  const [role, setRole] = useState<Role | "all">("all");
  const [adding, setAdding] = useState(false);
  const [resetting, setResetting] = useState<User | null>(null);
  const rows = s.users.filter((u) => (role === "all" || u.role === role) && `${u.name} ${u.email}`.toLowerCase().includes(q.toLowerCase()));
  const linked = (u: User) => (u.landlord_id ? s.landlord(u.landlord_id)?.name : u.tenant_id ? s.tenantName(u.tenant_id) : "—");

  return (
    <Page title="Credentials" meta="Sign-in accounts for every role"
      actions={<Button onClick={() => setAdding(true)}><UserPlus className="h-4 w-4" />Add new user</Button>}>
      <div className="flex flex-wrap items-center gap-2">
        {(["all", ...SIGNIN_ROLES.map((r) => r.role)] as (Role | "all")[]).map((r) => {
          const n = r === "all" ? s.users.length : s.users.filter((u) => u.role === r).length;
          return (
            <button key={r} onClick={() => setRole(r)} className={cn("rounded-full border px-3.5 py-1.5 text-sm transition-colors",
              role === r ? "border-[#0c1d37] bg-[#0c1d37] text-[#f9f5f2] dark:border-[#c8a24e] dark:bg-[#c8a24e] dark:text-[#0c1d37]" : "border-border bg-card hover:bg-muted")}>
              {r === "all" ? "All" : ROLE_LABEL[r]} <span className="opacity-70">{n}</span>
            </button>);
        })}
        <div className="ml-auto"><SearchBox value={q} onChange={setQ} placeholder="Search name or email" /></div>
      </div>
      <Table head={["Name", "Email (login)", "Role", "Linked to", "Password", "Status", ""]} empty={!rows.length}>
        {rows.map((u) => (
          <tr key={u.id}>
            <Td className="font-medium">{u.name}{u.id === s.me.id && <span className="ml-2 text-xs text-muted-foreground">(you)</span>}</Td>
            <Td>{u.email}</Td>
            <Td><Pill tone={u.role === "admin" ? "green" : u.role === "landlord" ? "violet" : u.role === "tenant" ? "gray" : "blue"}>{ROLE_LABEL[u.role]}</Pill></Td>
            <Td>{linked(u)}</Td>
            <Td>{u.password ? <span className="font-mono tracking-widest text-muted-foreground">••••••••</span> : <Pill tone="amber">Not set</Pill>}</Td>
            <Td>{u.active ? <Pill tone="green">Active</Pill> : <Pill>Disabled</Pill>}</Td>
            <Td className="whitespace-nowrap text-right">
              <Button size="sm" variant="outline" onClick={() => setResetting(u)}><KeyRound className="h-3.5 w-3.5" />{u.password ? "Reset password" : "Set password"}</Button>
              {u.id !== s.me.id && <Button size="sm" variant="ghost" className="ml-1" onClick={() => { s.saveUser({ ...u, active: !u.active }); s.notify(u.active ? "Account disabled" : "Account enabled", u.email); }}>{u.active ? "Disable" : "Enable"}</Button>}
            </Td>
          </tr>))}
      </Table>
      <p className="text-xs text-muted-foreground">Passwords are never shown again after they are set. Each person signs in at the page for their role, with a captcha.</p>
      {adding && <AddUserDialog onClose={() => setAdding(false)} />}
      {resetting && <ResetDialog user={resetting} onClose={() => setResetting(null)} />}
    </Page>
  );
}

export function PasswordField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [show, setShow] = useState(true);
  return (
    <div className="flex gap-2">
      <div className="relative flex-1">
        <Input type={show ? "text" : "password"} value={value} onChange={(e) => onChange(e.target.value)} className="pr-10 font-mono" autoComplete="new-password" />
        <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-muted" aria-label={show ? "Hide password" : "Show password"}>
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      <Button type="button" variant="outline" onClick={() => onChange(genPassword())}><RefreshCw className="h-4 w-4" />Generate</Button>
    </div>
  );
}

/** Shown once after saving, so the admin can pass the login on. */
export function Summary({ user, password }: { user: User; password: string }) {
  const [copied, setCopied] = useState(false);
  const text = `Sign in: ${signinUrl(user.role)}\nRole: ${ROLE_LABEL[user.role]}\nEmail: ${user.email}\nPassword: ${password}`;
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-sm font-medium"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#0c1d37] text-[#f9f5f2]"><Check className="h-4 w-4" /></span>Login ready for {user.name}</div>
      <dl className="grid grid-cols-[110px_1fr] gap-y-2 rounded-2xl border border-border bg-muted/40 p-4 text-sm">
        <dt className="text-muted-foreground">Sign-in page</dt><dd className="break-all">{signinUrl(user.role)}</dd>
        <dt className="text-muted-foreground">Role</dt><dd>{ROLE_LABEL[user.role]}</dd>
        <dt className="text-muted-foreground">Email</dt><dd>{user.email}</dd>
        <dt className="text-muted-foreground">Password</dt><dd className="font-mono">{password}</dd>
      </dl>
      <Button variant="outline" onClick={() => { navigator.clipboard?.writeText(text); setCopied(true); }}>{copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copied ? "Copied" : "Copy login details"}</Button>
      <p className="text-xs text-muted-foreground">Share these privately. The password will not be shown again; use Reset password if it is lost.</p>
    </div>
  );
}

function AddUserDialog({ onClose }: { onClose: () => void }) {
  const s = useStore();
  const [step, setStep] = useState<"role" | "details" | "done">("role");
  const [role, setRole] = useState<Role>("manager");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState(genPassword);
  const [linkId, setLinkId] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<User | null>(null);

  const needsLink = role === "landlord" || role === "tenant";
  const linkOptions = role === "landlord"
    ? s.landlords.map((l) => ({ value: l.id, label: `${l.name}${s.users.some((u) => u.landlord_id === l.id) ? " (has a login)" : ""}` }))
    : s.tenants.map((t) => ({ value: t.id, label: `${t.first_name} ${t.last_name}${s.users.some((u) => u.tenant_id === t.id) ? " (has a login)" : ""}` }));

  const chooseLink = (v: string) => {
    setLinkId(v);
    if (!v) return;
    if (role === "landlord") { const l = s.landlord(Number(v)); if (l) { if (!name) setName(l.name); if (!email && l.email) setEmail(l.email); } }
    else { const t = s.tenants.find((x) => x.id === Number(v)); if (t) { if (!name) setName(`${t.first_name} ${t.last_name}`); if (!email && t.email) setEmail(t.email); } }
  };

  const save = () => {
    if (!name.trim()) return setError("Enter the person's name.");
    if (!validEmail(email)) return setError("Enter a valid email address.");
    if (s.users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) return setError("This email already has a login.");
    const pwErr = passwordProblem(password); if (pwErr) return setError(pwErr);
    if (needsLink && !linkId) return setError(`Choose which ${ROLE_LABEL[role].toLowerCase()} record this login belongs to.`);
    const u = s.saveUser({
      name: name.trim(), email: email.trim(), role, password, active: true,
      ...(role === "landlord" ? { landlord_id: Number(linkId) } : role === "tenant" ? { tenant_id: Number(linkId) } : {}),
      ...(role === "manager" ? { property_access: "all" as const } : role === "broker" ? { property_ids: [] } : {}),
    });
    s.notify("User added", `${ROLE_LABEL[role]} login created for ${u.email}`);
    setSaved(u); setStep("done");
  };

  return (
    <Modal open onClose={onClose} wide title={step === "role" ? "Add a new user" : step === "details" ? `New ${ROLE_LABEL[role]}` : "User added"}
      footer={step === "details" ? <>
        <Button variant="ghost" onClick={() => { setStep("role"); setError(null); }}><ArrowLeft className="h-4 w-4" />Back</Button>
        <Button onClick={save}><Plus className="h-4 w-4" />Create login</Button>
      </> : step === "done" ? <Button onClick={onClose}>Done</Button> : <Button variant="ghost" onClick={onClose}>Cancel</Button>}>
      {step === "role" && (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">What type of user is this?</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {SIGNIN_ROLES.map(({ role: r, icon: Icon, blurb }) => (
              <button key={r} onClick={() => { setRole(r); setLinkId(""); setError(null); setStep("details"); }}
                className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5 text-left transition-colors hover:border-[#0c1d37] hover:bg-muted dark:hover:border-[#c8a24e]">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0c1d37] text-[#c8a24e]"><Icon className="h-5 w-5" /></span>
                <span><span className="block text-sm font-medium">{ROLE_LABEL[r]}</span><span className="block text-xs text-muted-foreground">{blurb}</span></span>
              </button>))}
          </div>
        </div>)}
      {step === "details" && (
        <div className="grid gap-3 sm:grid-cols-2">
          {needsLink && (
            <Field label={role === "landlord" ? "Landlord record" : "Tenant record"} className="sm:col-span-2">
              <NSelect value={linkId} onChange={chooseLink} options={[{ value: "", label: "Select…" }, ...linkOptions]} />
            </Field>)}
          <Field label="Full name"><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label="Email (used to sign in)"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@company.ae" /></Field>
          <Field label="Password" className="sm:col-span-2"><PasswordField value={password} onChange={setPassword} /></Field>
          <p className="text-xs text-muted-foreground sm:col-span-2">At least 8 characters with letters and a number. {role === "manager" ? "The manager starts with access to all properties; limit it in Property Managers." : role === "broker" ? "Assign the broker's properties in Brokers." : ""}</p>
          {error && <p role="alert" className="rounded-xl bg-[#f6e1d8] px-3.5 py-2.5 text-sm text-[#9a3f22] sm:col-span-2">{error}</p>}
        </div>)}
      {step === "done" && saved && <Summary user={saved} password={password} />}
    </Modal>
  );
}

function ResetDialog({ user, onClose }: { user: User; onClose: () => void }) {
  const s = useStore();
  const [password, setPassword] = useState(genPassword);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  return (
    <Modal open onClose={onClose} title={done ? "Password updated" : `Reset password · ${user.name}`}
      footer={done ? <Button onClick={onClose}>Done</Button> : <>
        <Button variant="ghost" onClick={onClose}>Cancel</Button>
        <Button onClick={() => { const e = passwordProblem(password); if (e) return setError(e); s.saveUser({ ...user, password }); s.notify("Password updated", user.email); setDone(true); }}>Save password</Button>
      </>}>
      {done ? <Summary user={user} password={password} /> : (
        <div className="space-y-3">
          <Field label="New password"><PasswordField value={password} onChange={setPassword} /></Field>
          {error && <p role="alert" className="rounded-xl bg-[#f6e1d8] px-3.5 py-2.5 text-sm text-[#9a3f22]">{error}</p>}
        </div>)}
    </Modal>
  );
}
