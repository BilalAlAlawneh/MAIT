import { type FormEvent, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import {
  adminService,
  authService,
  historyService,
  interviewService,
} from "./services/apiServices";
import type {
  Answer,
  Session,
  AdminOptions,
  AdminReport,
  InterviewSetup,
  QuestionEntry,
  UserProfile,
} from "./services/mockServices";

const AUTH_ROUTES = [
  "login",
  "signup",
  "forgot",
  "email",
  "new-password",
  "password-success",
  "expired",
] as const;
const ROUTES = [
  ...AUTH_ROUTES,
  "dashboard",
  "setup",
  "interview",
  "results",
  "history",
  "profile",
  "admin",
  "admin-report",
  "admin-options",
] as const;
type Route = (typeof ROUTES)[number];
type Setup = InterviewSetup;
type Nav = (route: Route, sessionId?: string) => void;

const MAX_ANSWER_LENGTH = 10_000;
const MAX_REPORT_LENGTH = 2_000;

const DEFAULT_SETUP: Setup = {
  role: "Product Designer",
  level: "Mid-level",
  type: "Behavioral",
  difficulty: "Standard",
  length: "30 minutes",
};
const cx = (...items: (string | false | undefined)[]) => items.filter(Boolean).join(" ");
const questionCountFor = (length: string) =>
  length === "15 minutes" ? 3 : length === "45 minutes" ? 9 : 6;
const localDateKey = (value: string | Date) => {
  const date = typeof value === "string" ? new Date(value) : value;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};
const workspaceDateFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: "full",
});
const localMonthKey = (value: string) => localDateKey(value).slice(0, 7);
const formatSessionDate = (createdAt: string) =>
  new Date(createdAt).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
const formatMonth = (key: string) => {
  const [year, month] = key.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });
};

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#2862e9]">
        <img src="/assets/f9585.svg" alt="" className="h-[21px] w-[21px]" />
      </span>
      <b className="text-xl">MAIT</b>
    </div>
  );
}

function Button({
  children,
  onClick,
  kind = "primary",
  type = "button",
  disabled = false,
  className = "",
}: {
  children: ReactNode;
  onClick?: () => void;
  kind?: "primary" | "secondary" | "danger" | "ghost";
  type?: "button" | "submit";
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={cx(
        "rounded-lg border px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50",
        kind === "primary" && "border-[#2862e9] bg-[#2862e9] text-white hover:bg-[#1f55d6]",
        kind === "secondary" && "border-[#d7e0ea] bg-white text-[#18273f] hover:bg-[#f7f9fc]",
        kind === "danger" && "border-[#b82430] bg-[#b82430] text-white",
        kind === "ghost" && "border-transparent bg-transparent text-[#2862e9]",
        className,
      )}
    >
      {children}
    </button>
  );
}

function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={cx(
        "rounded-xl border border-[#d7e0ea] bg-white shadow-[0_2px_8px_rgba(24,39,63,.03)]",
        className,
      )}
    >
      {children}
    </section>
  );
}

function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);
  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-[#18273f]/40 p-4"
      onMouseDown={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xl font-semibold">{title}</h2>
          <button autoFocus aria-label="Close" onClick={onClose} className="text-xl text-[#66758a]">
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen bg-[#f4f7fb] px-6 py-8 text-[#18273f]">
      <div className="mx-auto max-w-[1320px]">
        <Brand />
        <div className="grid min-h-[calc(100vh-100px)] items-center gap-20 lg:grid-cols-2">
          <div className="hidden max-w-lg lg:block">
            <h1 className="text-4xl font-semibold leading-[1.45]">
              Practice with purpose.
              <br />
              Interview with confidence.
            </h1>
            <p className="mt-5 max-w-md text-[#66758a]">
              Prepare for your next opportunity with a practice interview and a transcript you can
              revisit.
            </p>
            <Card className="mt-6 max-w-md p-7">
              <h3 className="font-semibold">Built around your next role</h3>
              {[
                "Choose a role and session length",
                "Practice with sample interview questions",
                "Revisit your answers in History",
              ].map((x, i) => (
                <p key={x} className="mt-4 text-sm text-[#66758a]">
                  0{i + 1}　{x}
                </p>
              ))}
            </Card>
            <p className="mt-5 text-xs text-[#66758a]">For students, graduates and job seekers.</p>
          </div>
          <div className="mx-auto w-full max-w-[480px]">{children}</div>
        </div>
      </div>
    </main>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-[13px] font-medium">{label}</span>
      <input
        required
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="h-12 w-full rounded-lg border border-[#d7e0ea] bg-white px-3.5 outline-none focus:border-[#2862e9] focus:ring-2 focus:ring-[#2862e9]/10"
      />
    </label>
  );
}

function AuthScreen({ mode, nav }: { mode: Route; nav: Nav }) {
  const [name, setName] = useState(""),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [confirm, setConfirm] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "login") {
        await authService.login({ email, password });
        sessionStorage.removeItem("mait-new");
        nav("dashboard");
      } else if (mode === "signup") {
        if (password !== confirm) throw new Error("Passwords do not match.");
        await authService.signup({ name, email, password });
        sessionStorage.setItem("mait-new", "1");
        nav("dashboard");
      } else if (mode === "forgot") {
        await authService.requestRecovery(email);
        nav("email");
      } else if (mode === "new-password") {
        if (password !== confirm) throw new Error("Passwords do not match.");
        await authService.setPassword(password);
        nav("password-success");
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const copy: Record<string, [string, string]> = {
    login: ["Welcome back", "Log in to continue your interview practice."],
    signup: ["Create your account", "Build confidence, one conversation at a time."],
    forgot: ["Reset your password", "Password recovery is not enabled in this local version."],
    "new-password": ["Set a new password", "Choose a secure password you haven’t used before."],
  };
  if (mode === "email" || mode === "password-success" || mode === "expired")
    return (
      <AuthLayout>
        <Card className="p-7">
          <h1 className="text-3xl font-semibold">
            {mode === "email"
              ? "Check your email"
              : mode === "expired"
                ? "This link has expired"
                : "Password updated"}
          </h1>
          <p className="my-5 text-sm leading-6 text-[#66758a]">
            {mode === "email"
              ? `We sent a recovery link to ${email}. It expires in 30 minutes.`
              : mode === "expired"
                ? "Request a new recovery link to continue."
                : "Your new password is ready. You can now log in."}
          </p>
          <Button className="w-full" onClick={() => nav(mode === "expired" ? "forgot" : "login")}>
            {mode === "expired" ? "Request New Link" : "Back to Log In"}
          </Button>
          {mode === "email" && (
            <>
              <Button kind="ghost" className="mt-2 w-full" onClick={() => nav("new-password")}>
                Open mock recovery link
              </Button>
              <button className="mt-2 w-full text-xs text-[#66758a]" onClick={() => nav("expired")}>
                Preview an expired recovery link
              </button>
            </>
          )}
        </Card>
      </AuthLayout>
    );
  return (
    <AuthLayout>
      <Card className="p-7">
        <h1 className="text-3xl font-semibold">{copy[mode]?.[0]}</h1>
        <p className="mt-2 text-sm text-[#66758a]">{copy[mode]?.[1]}</p>
        <form className="mt-6 space-y-5" onSubmit={submit}>
          {mode === "signup" && <Field label="Name" value={name} onChange={setName} />}{" "}
          {(mode === "login" || mode === "signup" || mode === "forgot") && (
            <Field label="Email" type="email" value={email} onChange={setEmail} />
          )}{" "}
          {(mode === "login" || mode === "signup" || mode === "new-password") && (
            <Field
              label={mode === "new-password" ? "New password" : "Password"}
              type="password"
              value={password}
              onChange={setPassword}
            />
          )}{" "}
          {(mode === "signup" || mode === "new-password") && (
            <Field label="Confirm password" type="password" value={confirm} onChange={setConfirm} />
          )}{" "}
          {error && (
            <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-[#b82430]">
              {error}
            </p>
          )}
          <Button type="submit" disabled={busy} className="w-full">
            {busy
              ? "Please wait…"
              : mode === "login"
                ? "Log In"
                : mode === "signup"
                  ? "Create Account"
                  : mode === "forgot"
                    ? "Send Recovery Link"
                    : "Set New Password"}
          </Button>
        </form>
        <button
          onClick={() => nav(mode === "login" ? "signup" : "login")}
          className="mt-5 text-sm font-medium text-[#2862e9]"
        >
          {mode === "login" ? "New to MAIT? Create Account" : "Already have an account? Log In"}
        </button>
        {mode === "signup" && (
          <p className="mt-4 text-xs text-[#66758a]">
            By creating an account, you agree to the Terms and Privacy Policy.
          </p>
        )}
      </Card>
    </AuthLayout>
  );
}

function Shell({
  route,
  nav,
  children,
  user,
  admin = false,
}: {
  route: Route;
  nav: Nav;
  children: ReactNode;
  user: UserProfile;
  admin?: boolean;
}) {
  const items: [Route, string][] = admin
    ? [
        ["admin", "Report queue"],
        ["admin-options", "Interview options"],
      ]
    : [
        ["dashboard", "Dashboard"],
        ["setup", "Practice"],
        ["history", "History"],
        ["profile", "Profile"],
      ];
  const [today, setToday] = useState(() => new Date());
  useEffect(() => {
    const midnight = new Date(today);
    midnight.setHours(24, 0, 0, 0);
    const timer = window.setTimeout(() => setToday(new Date()), midnight.getTime() - Date.now());
    return () => window.clearTimeout(timer);
  }, [today]);
  return (
    <div className="min-h-screen bg-[#f4f7fb] text-[#18273f]">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-[236px] flex-col border-r border-[#d7e0ea] bg-white p-5 md:flex">
        <Brand />
        <p className="mb-3 mt-10 text-[10px] font-semibold uppercase text-[#8896aa]">
          {admin ? "Administration" : "Workspace"}
        </p>
        <nav className="space-y-1">
          {items.map(([r, label]) => (
            <button
              key={r}
              onClick={() => nav(r)}
              className={cx(
                "flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm",
                route === r
                  ? "bg-[#edf3ff] font-medium text-[#2862e9]"
                  : "text-[#53647c] hover:bg-[#f4f7fb]",
              )}
            >
              <span className="w-5 text-center">
                {r === "dashboard"
                  ? "▦"
                  : r === "setup"
                    ? "▱"
                    : r === "history"
                      ? "⌁"
                      : r === "profile"
                        ? "♙"
                        : "□"}
              </span>
              {label}
            </button>
          ))}
        </nav>
        <div className="mt-auto">
          {!admin && (
            <Card className="mb-8 p-4">
              <span className="text-[#2862e9]">◎</span>
              <p className="mt-3 text-sm font-semibold">
                A little practice.
                <br />A lot more confidence.
              </p>
              <p className="mt-3 text-xs leading-5 text-[#66758a]">
                Build your interview skills, one conversation at a time.
              </p>
            </Card>
          )}
          <button
            className="flex items-center gap-3 text-sm"
            onClick={() => nav(admin ? "dashboard" : "profile")}
          >
            <span className="grid h-8 w-8 place-items-center rounded-full bg-[#eee9ff] text-xs">
              {user.initials}
            </span>
            <span className="text-left">
              <b className="block">{user.name}</b>
              <small className="text-[#66758a]">
                {admin ? "Admin workspace" : "Personal workspace"}
              </small>
            </span>
          </button>
          {!admin && user.role === "admin" && (
            <button onClick={() => nav("admin")} className="mt-4 text-xs text-[#66758a]">
              Open admin workspace
            </button>
          )}
        </div>
      </aside>
      <div className="md:pl-[236px]">
        <header className="sticky top-0 z-10 flex h-20 items-center justify-between border-b border-[#d7e0ea] bg-white px-5 lg:px-10">
          <span className="text-xs text-[#66758a]">
            {admin ? "Admin" : "Workspace"}　/　
            <b className="text-[#18273f]">{route.replace("-", " ")}</b>
          </span>
          <time dateTime={localDateKey(today)} className="text-right text-xs text-[#66758a]">
            {workspaceDateFormat.format(today)}
          </time>
        </header>
        <nav
          aria-label="Workspace"
          className="flex flex-wrap gap-1 border-b border-[#d7e0ea] bg-white px-3 py-2 md:hidden"
        >
          {items.map(([destination, label]) => (
            <button
              key={destination}
              type="button"
              aria-current={route === destination ? "page" : undefined}
              onClick={() => nav(destination)}
              className="rounded-lg px-2.5 py-2 text-sm text-[#53647c] aria-[current=page]:bg-[#edf3ff] aria-[current=page]:text-[#2862e9]"
            >
              {label}
            </button>
          ))}
        </nav>
        <main className="mx-auto max-w-[1240px] p-5 lg:p-10">{children}</main>
      </div>
    </div>
  );
}

const sessionsFallback: Session[] = [];
function PageHead({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-3xl font-semibold">{title}</h1>
        {sub && <p className="mt-2 text-sm text-[#66758a]">{sub}</p>}
      </div>
      {action}
    </div>
  );
}
function Metric({ label, value, note }: { label: string; value: string; note: string }) {
  return (
    <Card className="p-6">
      <p className="text-sm text-[#66758a]">{label}</p>
      <p className="mt-3 text-3xl font-semibold">{value}</p>
      <p className="mt-3 text-xs text-[#66758a]">{note}</p>
    </Card>
  );
}

function Dashboard({
  nav,
  sessions,
  isNew,
  user,
}: {
  nav: Nav;
  sessions: Session[];
  isNew: boolean;
  user: UserProfile;
}) {
  if (isNew)
    return (
      <>
        <PageHead
          title="Welcome to MAIT"
          sub="Your practice journey starts with one conversation."
          action={<Button onClick={() => nav("setup")}>＋ Start New Interview</Button>}
        />
        <Card className="grid min-h-[360px] place-items-center p-10 text-center">
          <div>
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#edf3ff] text-2xl text-[#2862e9]">
              ▱
            </div>
            <h2 className="mt-5 text-xl font-semibold">No practice sessions yet</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#66758a]">
              Set up a role, choose your focus, and start a realistic mock interview when you’re
              ready.
            </p>
            <Button className="mt-6" onClick={() => nav("setup")}>
              Start Your First Interview
            </Button>
          </div>
        </Card>
      </>
    );
  return (
    <>
      <PageHead
        title={`Welcome back, ${user.name.split(" ")[0]}`}
        sub="Every conversation is a step forward. Let’s keep your momentum going."
        action={<Button onClick={() => nav("setup")}>＋ Start New Interview</Button>}
      />
      {sessions.some((session) => session.evaluationPending) ? (
        <Card className="p-6">
          <h2 className="font-semibold">Practice sessions: {sessions.length}</h2>
          <p className="mt-2 text-sm text-[#66758a]">
            Your transcripts are saved. AI scoring and progress insights aren’t connected yet.
          </p>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Metric
              label="Average score"
              value={`${Math.round(sessions.reduce((sum, session) => sum + session.score, 0) / (sessions.length || 1))} / 100`}
              note={`Across all ${sessions.length} sessions`}
            />
            <Metric
              label="Best score"
              value={`${Math.max(...sessions.map((session) => session.score), 0)} / 100`}
              note="Your strongest practice session"
            />
            <Metric
              label="Sessions completed"
              value={`${sessions.length}`}
              note="Keep building your momentum"
            />
            <Metric label="Time invested" value="2h 18m" note="Building interview confidence" />
          </div>
          <div className="mt-6 grid gap-6 lg:grid-cols-[2fr_1fr]">
            <Card className="p-6">
              <h2 className="text-lg font-semibold">Your progress, at a glance</h2>
              <p className="text-xs text-[#66758a]">A stronger answer with every session.</p>
              <div className="chart mt-6">
                <div className="chart-line" />
                {[62, 68, 72, 76, 80, 86].map((n, i) => (
                  <span key={n} style={{ left: `${i * 18 + 4}%`, bottom: `${n - 54}%` }}>
                    {n}
                  </span>
                ))}
              </div>
            </Card>
            <Card className="p-6">
              <h2 className="text-lg font-semibold">Your next focus</h2>
              <p className="my-5 text-sm text-[#66758a]">
                Small changes that can make your answers more compelling.
              </p>
              <b className="text-sm">↗　Make your impact measurable</b>
              <p className="ml-7 mt-1 text-xs text-[#66758a]">
                Add a metric or tangible outcome to each project story.
              </p>
              <b className="mt-5 block text-sm">↗　Clarify your own contribution</b>
            </Card>
          </div>
        </>
      )}
      <Card className="mt-6 overflow-hidden">
        <div className="flex justify-between p-6">
          <h2 className="text-lg font-semibold">Recent sessions</h2>
          <button onClick={() => nav("history")} className="text-sm text-[#2862e9]">
            View all history →
          </button>
        </div>
        {sessions.slice(0, 3).map((s) => (
          <button
            key={s.id}
            onClick={() => nav("results", s.id)}
            className="grid w-full grid-cols-[1fr_auto_auto] items-center border-t border-[#e7edf4] px-6 py-4 text-left text-sm hover:bg-[#f8faff]"
          >
            <span>
              <b className="block">{s.role}</b>
              <small className="text-[#66758a]">
                {s.type} · {s.level}
              </small>
            </span>
            <span className="mr-10 text-[#66758a]">{formatSessionDate(s.createdAt)}</span>
            <span className="rounded bg-[#e9f7f0] px-2 py-1 text-[#087c54]">
              {s.evaluationPending ? "Transcript" : `${s.score} / 100`}
            </span>
          </button>
        ))}
      </Card>
    </>
  );
}

function SelectOption({
  title,
  sub,
  selected,
  onClick,
}: {
  title: string;
  sub?: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cx(
        "min-h-20 rounded-lg border p-4 text-left",
        selected
          ? "border-[#2862e9] bg-[#f2f6ff] ring-1 ring-[#2862e9]"
          : "border-[#d7e0ea] bg-[#f9fbfd]",
      )}
    >
      <span className={cx("block text-sm font-semibold", selected && "text-[#2862e9]")}>
        {title}
        <span className="float-right">{selected ? "●" : "○"}</span>
      </span>
      {sub && <small className="mt-2 block text-[#66758a]">{sub}</small>}
    </button>
  );
}
function SetupScreen({
  setup,
  setSetup,
  nav,
}: {
  setup: Setup;
  setSetup: (s: Setup) => void;
  nav: Nav;
}) {
  const [available, setAvailable] = useState<AdminOptions>();
  useEffect(() => {
    adminService.getOptions().then(setAvailable);
  }, []);
  useEffect(() => {
    if (!available) return;
    const firstPosition = available.positions.find((item) => item.enabled)?.label;
    const firstLevel = available.experienceLevels.find((item) => item.enabled)?.label;
    const firstType = available.interviewTypes.find((item) => item.enabled)?.label;
    if (
      !available.positions.some((item) => item.enabled && item.label === setup.role) ||
      !available.experienceLevels.some((item) => item.enabled && item.label === setup.level) ||
      !available.interviewTypes.some((item) => item.enabled && item.label === setup.type)
    ) {
      setSetup({
        ...setup,
        role: available.positions.some((item) => item.enabled && item.label === setup.role)
          ? setup.role
          : (firstPosition ?? setup.role),
        level: available.experienceLevels.some((item) => item.enabled && item.label === setup.level)
          ? setup.level
          : (firstLevel ?? setup.level),
        type: available.interviewTypes.some((item) => item.enabled && item.label === setup.type)
          ? setup.type
          : (firstType ?? setup.type),
      });
    }
  }, [available]);
  const group = (key: keyof Setup, options: [string, string?][]) => (
    <div className="grid gap-3 sm:grid-cols-3">
      {options.map(([x, s]) => (
        <SelectOption
          key={x}
          title={x}
          sub={s}
          selected={setup[key] === x}
          onClick={() => setSetup({ ...setup, [key]: x })}
        />
      ))}
    </div>
  );
  return (
    <>
      <PageHead
        title="Make this practice yours"
        sub="Choose your settings. This version uses sample questions for all roles."
      />
      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Card className="space-y-7 p-6">
          <div>
            <h2 className="mb-4 font-semibold">
              <span className="mr-3 text-xs text-[#2862e9]">01</span>Role & experience
            </h2>
            <label className="text-sm">
              Job position
              <select
                value={setup.role}
                onChange={(e) => setSetup({ ...setup, role: e.target.value })}
                className="mt-2 block h-12 w-full rounded-lg border border-[#d7e0ea] bg-[#f9fbfd] px-3"
              >
                {(available?.positions ?? [])
                  .filter((item) => item.enabled)
                  .map((item) => (
                    <option key={item.id}>{item.label}</option>
                  ))}
              </select>
            </label>
            <p className="mb-2 mt-5 text-sm">Experience level</p>
            {group(
              "level",
              (available?.experienceLevels ?? [])
                .filter((item) => item.enabled)
                .map((item) => [
                  item.label,
                  item.label === "Entry-level"
                    ? "0–2 years"
                    : item.label === "Mid-level"
                      ? "3–5 years"
                      : "6+ years",
                ]),
            )}
          </div>
          <hr className="border-[#e5ebf2]" />
          <div>
            <h2 className="mb-4 font-semibold">
              <span className="mr-3 text-xs text-[#2862e9]">02</span>What would you like to
              practice?
            </h2>
            {group(
              "type",
              (available?.interviewTypes ?? [])
                .filter((item) => item.enabled)
                .map((item) => [
                  item.label,
                  item.label === "Behavioral"
                    ? "Your experience, decisions and ways of working."
                    : item.label === "Technical"
                      ? "Role-specific knowledge and problem solving."
                      : "Career goals, motivation and role fit.",
                ]),
            )}
          </div>
          <hr className="border-[#e5ebf2]" />
          <div>
            <h2 className="mb-4 font-semibold">
              <span className="mr-3 text-xs text-[#2862e9]">03</span>Set your pace
            </h2>
            <p className="mb-2 text-sm">Difficulty</p>
            {group("difficulty", [["Warm-up"], ["Standard"], ["Challenging"]])}
            <p className="mb-2 mt-5 text-sm">Session length</p>
            {group("length", [
              ["15 minutes", "3 questions"],
              ["30 minutes", "6 questions"],
              ["45 minutes", "9 questions"],
            ])}
          </div>
        </Card>
        <div className="space-y-6">
          <Card className="p-6">
            <h2 className="text-lg font-semibold">▱　Your session</h2>
            <h3 className="mt-6 text-xl font-semibold">{setup.role}</h3>
            <p className="text-sm text-[#66758a]">
              {setup.level} · {setup.type} interview
            </p>
            <hr className="my-5 border-[#e5ebf2]" />
            <p className="flex justify-between text-sm">
              <span className="text-[#66758a]">Difficulty</span>
              {setup.difficulty}
            </p>
            <p className="mt-4 flex justify-between text-sm">
              <span className="text-[#66758a]">Estimated duration</span>
              {setup.length}
            </p>
            <Button className="mt-6 w-full" onClick={() => nav("interview")}>
              Start Interview　→
            </Button>
            <p className="mt-4 text-center text-xs text-[#66758a]">
              ♧ Private practice. No pressure.
            </p>
          </Card>
          <Card className="p-6">
            <h3 className="font-semibold">What to expect</h3>
            <p className="mt-4 text-sm text-[#66758a]">
              Answer sample questions and save your transcript. Adaptive questions and AI feedback
              are not connected yet.
            </p>
          </Card>
        </div>
      </div>
    </>
  );
}

function InterviewScreen({
  setup,
  nav,
  onComplete,
}: {
  setup: Setup;
  nav: Nav;
  onComplete: (s: Session) => void;
}) {
  const [index, setIndex] = useState(0),
    [draft, setDraft] = useState(""),
    [answers, setAnswers] = useState<Answer[]>([]),
    [ending, setEnding] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [resultError, setResultError] = useState(false);
  const [pendingFinish, setPendingFinish] = useState<{
    answers: Answer[];
    status: "completed" | "early";
  }>();
  const submitPending = useRef(false);
  const finishPending = useRef(false);
  const completionId = useRef<string | undefined>(undefined);
  const [loadedQuestion, setLoadedQuestion] = useState("");
  const [loadError, setLoadError] = useState("");
  const questionCount = questionCountFor(setup.length);
  const answerTooLong = Array.from(draft.trim()).length > MAX_ANSWER_LENGTH;
  const loadQuestion = () => {
    setLoadError("");
    setLoadedQuestion("");
    interviewService
      .loadQuestion(index)
      .then(setLoadedQuestion)
      .catch((e) => setLoadError((e as Error).message));
  };
  useEffect(loadQuestion, [index]);
  const completeInterview = async (payload: {
    answers: Answer[];
    status: "completed" | "early";
  }) => {
    if (finishPending.current) return;
    finishPending.current = true;
    setBusy(true);
    setResultError(false);
    try {
      completionId.current ??= crypto.randomUUID();
      const session = await interviewService.finish({
        ...payload,
        setup,
        requestId: completionId.current,
      });
      setPendingFinish(undefined);
      onComplete(session);
      nav("results", session.id);
    } catch {
      setPendingFinish(payload);
      setResultError(true);
    } finally {
      finishPending.current = false;
      setBusy(false);
      setEnding(false);
    }
  };
  const submit = async () => {
    if (submitPending.current || finishPending.current || answerTooLong) return;
    submitPending.current = true;
    setBusy(true);
    setError("");
    try {
      const answer = await interviewService.submitAnswer(index, draft);
      const next = [...answers, answer];
      setAnswers(next);
      setDraft("");
      if (index >= questionCount - 1) {
        submitPending.current = false;
        setBusy(false);
        await completeInterview({ answers: next, status: "completed" });
      } else {
        setIndex(index + 1);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      if (submitPending.current) {
        submitPending.current = false;
        setBusy(false);
      }
    }
  };
  const roadmap = [
    "Your background",
    "A project you’re proud of",
    "Measuring your impact",
    "Working through disagreement",
    "Navigating ambiguity",
    "Reflection & growth",
    "Influencing decisions",
    "Prioritizing your work",
    "Your next opportunity",
  ].slice(0, questionCount);
  return (
    <>
      <PageHead
        title="Your next opportunity starts here"
        sub={`${setup.role} · ${setup.level} · ${setup.type} interview`}
        action={
          <Button
            kind="secondary"
            disabled={busy || !!pendingFinish}
            onClick={() => setEnding(true)}
          >
            End Interview
          </Button>
        }
      />
      <Card className="mb-6 flex items-center gap-5 p-5">
        <div>
          <b>
            Question {index + 1} of {questionCount}
          </b>
          <small className="block text-[#66758a]">{answers.length} answers submitted</small>
        </div>
        <div className="flex flex-1 gap-2">
          {roadmap.map((_, i) => (
            <span
              key={i}
              className={cx(
                "h-1 flex-1 rounded",
                i < index ? "bg-[#18845f]" : i === index ? "bg-[#2862e9]" : "bg-[#e3e9f1]",
              )}
            />
          ))}
        </div>
        <b>{setup.length} planned</b>
      </Card>
      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-6">
          <Card className="p-7">
            <div className="flex items-center justify-between">
              <b>▱　Sample interview questions</b>
              <span className="rounded bg-[#e9f7f0] px-2 py-1 text-xs text-[#087c54]">
                ● In progress
              </span>
            </div>
            {loadError ? (
              <div className="mt-5 rounded-lg bg-red-50 p-4 text-sm text-[#b82430]">
                {loadError}
                <button onClick={loadQuestion} className="ml-3 font-semibold">
                  Retry
                </button>
              </div>
            ) : (
              <h2 className="mt-5 min-h-16 text-2xl font-medium leading-9">
                {loadedQuestion || "Loading your next question…"}
              </h2>
            )}
            <p className="mt-4 text-sm text-[#66758a]">
              Take a moment to think. Specific examples help bring your experience to life.
            </p>
          </Card>
          <Card className="p-6">
            <div className="flex justify-between">
              <h3 className="font-semibold">Your answer</h3>
              <span className="text-xs text-[#66758a]">⌨　Text response</span>
            </div>
            <textarea
              autoFocus
              disabled={busy || !!pendingFinish}
              aria-label="Your answer"
              aria-invalid={answerTooLong}
              aria-describedby={answerTooLong ? "answer-length-error" : undefined}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Type your answer here…"
              className="mt-5 min-h-52 w-full resize-none rounded-lg border border-[#d7e0ea] p-4 leading-7 outline-none focus:border-[#2862e9]"
            />
            {answerTooLong && (
              <p id="answer-length-error" role="alert" className="mt-3 text-sm text-[#b82430]">
                Shorten your answer to {MAX_ANSWER_LENGTH.toLocaleString()} characters or fewer.
              </p>
            )}
            {error && (
              <div className="mt-3 flex items-center justify-between rounded-lg bg-red-50 p-3 text-sm text-[#b82430]">
                <span>{error} Your draft is safe.</span>
                <button onClick={submit} className="font-semibold">
                  Retry
                </button>
              </div>
            )}
            <div className="mt-4 flex items-center justify-between">
              <span className="text-xs text-[#66758a]">
                Drafts stay on this screen until submitted.
              </span>
              <Button
                disabled={busy || !!pendingFinish || !draft.trim() || !loadedQuestion || answerTooLong}
                onClick={submit}
              >
                {busy ? "Submitting…" : "Submit Answer　→"}
              </Button>
            </div>
          </Card>
          {pendingFinish && !resultError && (
            <Button onClick={() => setResultError(true)}>Recover Interview Save</Button>
          )}
        </div>
        <div className="space-y-5">
          <Card className="p-6">
            <div className="flex justify-between">
              <h3 className="font-semibold">Session roadmap</h3>
              <span className="text-xs text-[#66758a]">{questionCount} questions</span>
            </div>
            <div className="mt-5 space-y-5">
              {roadmap.map((q, i) => (
                <div key={q} className="flex gap-3">
                  <span
                    className={cx(
                      "grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs",
                      i < index
                        ? "bg-[#e9f7f0] text-[#087c54]"
                        : i === index
                          ? "bg-[#2862e9] text-white"
                          : "bg-[#eef2f7] text-[#66758a]",
                    )}
                  >
                    {i < index ? "✓" : i + 1}
                  </span>
                  <span className={cx("text-sm", i === index && "font-medium text-[#2862e9]")}>
                    {q}
                    <small className="block text-[#8896aa]">
                      {i < index ? "Answered" : i === index ? "Current question" : "Upcoming"}
                    </small>
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
      {ending && (
        <Modal title="End this interview?" onClose={() => setEnding(false)}>
          <p className="text-sm leading-6 text-[#66758a]">
            Your {answers.length} submitted {answers.length === 1 ? "answer" : "answers"} will be
            saved. Your current draft will not be submitted.
          </p>
          <div className="mt-6 flex justify-end gap-3">
            <Button kind="secondary" onClick={() => setEnding(false)}>
              Cancel
            </Button>
            <Button
              kind="danger"
              disabled={busy}
              onClick={() => completeInterview({ answers, status: "early" })}
            >
              {busy ? "Ending…" : "End & View Results"}
            </Button>
          </div>
        </Modal>
      )}
      {resultError && (
        <Modal
          title="Couldn’t confirm the interview was saved"
          onClose={() => setResultError(false)}
        >
          <p className="text-sm text-[#66758a]">
            Your answers are still on this screen. Retry to confirm the save, or go to History to
            check for the interview.
          </p>
          <Button
            className="mt-5 w-full"
            disabled={busy || !pendingFinish}
            onClick={() => pendingFinish && completeInterview(pendingFinish)}
          >
            {busy ? "Trying again…" : "Retry Save"}
          </Button>
          <Button
            kind="secondary"
            disabled={busy}
            className="mt-2 w-full"
            onClick={() => nav("history")}
          >
            Go to History
          </Button>
        </Modal>
      )}
    </>
  );
}

function Results({ session, nav }: { session: Session; nav: Nav }) {
  const s = session;
  const [open, setOpen] = useState(0),
    [report, setReport] = useState(false),
    [message, setMessage] = useState(""),
    [sent, setSent] = useState(false),
    [reportBusy, setReportBusy] = useState(false),
    [reportError, setReportError] = useState("");
  return (
    <>
      <PageHead
        title={s.status === "early" ? "Practice ended early" : "Good practice. Real progress."}
        sub={`${s.role} · ${s.type} · ${formatSessionDate(s.createdAt)} · ${s.duration} minutes planned`}
        action={<Button onClick={() => nav("setup")}>Practice Again</Button>}
      />
      {s.evaluationPending ? (
        <Card className="p-6">
          <h2 className="text-lg font-semibold">Saved transcript</h2>
          <p className="mt-2 text-sm text-[#66758a]">
            This session used sample questions. AI scores and feedback aren’t available yet.
          </p>
          {s.answers.length === 0 && <p className="mt-5">No answers were submitted.</p>}
          {s.answers.map((answer, index) => (
            <div className="mt-5 border-t border-[#e7edf4] pt-4" key={index}>
              <h3 className="font-medium">
                {index + 1}. {answer.question}
              </h3>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm text-[#66758a]">
                {answer.answer}
              </p>
            </div>
          ))}
          <div className="mt-6 flex gap-3">
            <Button onClick={() => nav("history")}>View History</Button>
            <Button kind="secondary" onClick={() => setReport(true)}>
              Report a Problem
            </Button>
          </div>
        </Card>
      ) : (
        <>
          <div className="grid gap-5 lg:grid-cols-3">
            <Card className="p-6">
              <b>Overall score</b>
              <span className="float-right rounded bg-[#e9f7f0] px-2 py-1 text-xs text-[#087c54]">
                ● {s.status === "early" ? "Early end" : "Completed"}
              </span>
              <div className="my-6 flex items-center gap-5">
                <div className="grid h-24 w-24 place-items-center rounded-full border-4 border-[#18845f] text-3xl font-semibold">
                  {s.score}
                  <small className="block text-[9px]">out of 100</small>
                </div>
                <b className="text-lg">
                  {s.score >= 80 ? "Strong" : "Developing"}
                  <br />
                  performance
                </b>
              </div>
              <p className="text-sm leading-6 text-[#66758a]">
                You communicate with clarity and show strong design judgment. More specific outcomes
                will make your stories stand out.
              </p>
            </Card>
            <Card className="p-6">
              <h3 className="font-semibold text-[#087c54]">✓　What you did well</h3>
              {["Structured communication", "Thoughtful collaboration", "Reflective mindset"].map(
                (x) => (
                  <div className="mt-5" key={x}>
                    <b className="text-sm">{x}</b>
                    <p className="text-xs text-[#66758a]">
                      You shared a clear situation, action and result.
                    </p>
                  </div>
                ),
              )}
            </Card>
            <Card className="p-6">
              <h3 className="font-semibold text-[#2862e9]">◎　Where to go next</h3>
              {["Quantify the impact", "Separate “I” from “we”", "Close with a takeaway"].map(
                (x) => (
                  <div className="mt-5" key={x}>
                    <b className="text-sm">{x}</b>
                    <p className="text-xs text-[#66758a]">
                      Add one specific detail to strengthen your answer.
                    </p>
                  </div>
                ),
              )}
            </Card>
          </div>
          <div className="mt-7 flex justify-between">
            <div>
              <h2 className="text-xl font-semibold">Question-by-question feedback</h2>
              <p className="text-sm text-[#66758a]">
                Review what you said, what worked and how to make it stronger.
              </p>
            </div>
            <span className="rounded bg-[#eef2f7] px-2 py-1 text-xs">
              {s.answers.length} questions reviewed
            </span>
          </div>
          <Card className="mt-4 overflow-hidden">
            {s.answers.map((a, i) => (
              <div key={i} className="border-b border-[#e2e8f0] last:border-0">
                <button
                  onClick={() => setOpen(open === i ? -1 : i)}
                  className="flex w-full items-center gap-4 p-5 text-left"
                >
                  <span className="grid h-7 w-7 place-items-center rounded bg-[#eef2f7] text-xs">
                    {i + 1}
                  </span>
                  <span className="flex-1">
                    <b className="block text-sm">{a.question}</b>
                    <small className="text-[#66758a]">
                      Clear context. Connect your background more directly to the role.
                    </small>
                  </span>
                  {a.adaptive && (
                    <span className="rounded bg-[#edf3ff] px-2 py-1 text-xs text-[#2862e9]">
                      Adaptive follow-up
                    </span>
                  )}
                  <span className="rounded bg-[#e9f7f0] px-2 py-1 text-xs text-[#087c54]">
                    {a.score} / 100
                  </span>
                  <span>{open === i ? "⌃" : "⌄"}</span>
                </button>
                {open === i && (
                  <div className="grid gap-6 bg-[#fbfcfe] px-5 pb-6 pt-2 md:grid-cols-2">
                    <div>
                      <b className="text-sm">▧　Your answer transcript</b>
                      <p className="mt-3 rounded-lg bg-[#f4f7fb] p-4 text-sm leading-6 text-[#53647c]">
                        {a.answer}
                      </p>
                    </div>
                    <div>
                      <b className="text-sm text-[#2862e9]">✎　A stronger way to frame it</b>
                      <p className="mt-3 rounded-lg bg-[#f4f7fb] p-4 text-sm leading-6">
                        I owned the work, clarified the outcome, and validated the change with a
                        measurable result.
                      </p>
                    </div>
                    <button
                      onClick={() => setReport(true)}
                      className="text-left text-xs font-semibold text-[#2862e9]"
                    >
                      Report a problem
                    </button>
                  </div>
                )}
              </div>
            ))}
          </Card>
          <Card className="mt-6 flex items-center justify-between p-6">
            <div>
              <b>Turn this feedback into your next best answer.</b>
              <p className="text-sm text-[#66758a]">
                Practice again with a focus on measurable impact and personal contribution.
              </p>
            </div>
            <Button onClick={() => nav("history")}>View Progress</Button>
          </Card>
        </>
      )}
      {report && (
        <Modal title="Report a problem" onClose={() => setReport(false)}>
          {sent ? (
            <>
              <p className="text-sm text-[#087c54]">Thanks. Your report was saved.</p>
              <Button className="mt-5 w-full" onClick={() => setReport(false)}>
                Done
              </Button>
            </>
          ) : (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setReportBusy(true);
                setReportError("");
                try {
                  await historyService.report(s.id, message);
                  setSent(true);
                } catch (error) {
                  setReportError((error as Error).message);
                } finally {
                  setReportBusy(false);
                }
              }}
            >
              <label className="text-sm">
                What went wrong?
                <textarea
                  required
                  maxLength={MAX_REPORT_LENGTH}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="mt-2 min-h-28 w-full rounded-lg border border-[#d7e0ea] p-3"
                />
              </label>
              {reportError && (
                <p role="alert" className="mt-3 text-sm text-[#b82430]">
                  {reportError}
                </p>
              )}
              <Button type="submit" disabled={reportBusy || !message.trim()} className="mt-4 w-full">
                {reportBusy ? "Sending…" : "Submit Report"}
              </Button>
            </form>
          )}
        </Modal>
      )}
    </>
  );
}

function History({
  sessions,
  setSessions,
  nav,
}: {
  sessions: Session[];
  setSessions: (s: Session[]) => void;
  nav: Nav;
}) {
  const [date, setDate] = useState("all"),
    [role, setRole] = useState("All job roles"),
    [type, setType] = useState("All interview types"),
    [menu, setMenu] = useState<string>(),
    [deleting, setDeleting] = useState<Session>(),
    [deleteBusy, setDeleteBusy] = useState(false),
    [deleteError, setDeleteError] = useState("");
  const monthOptions = [
    ...new Set(sessions.map((session) => localMonthKey(session.createdAt))),
  ].sort((a, b) => b.localeCompare(a));
  const today = localDateKey(new Date());
  const shown = sessions.filter(
    (s) =>
      (date === "all" ||
        (date === "today" && localDateKey(s.createdAt) === today) ||
        (date.startsWith("month:") && localMonthKey(s.createdAt) === date.slice(6))) &&
      (role === "All job roles" || s.role === role) &&
      (type === "All interview types" || s.type === type),
  );
  return (
    <>
      <PageHead
        title="Look how far you’ve come"
        sub="Your practice, your progress. See what’s improving and what to work on next."
        action={<Button onClick={() => nav("setup")}>＋ Start New Interview</Button>}
      />
      {sessions.every((session) => session.evaluationPending) ? (
        <Card className="p-6">
          <h2 className="font-semibold">Practice sessions: {sessions.length}</h2>
          <p className="mt-2 text-sm text-[#66758a]">
            AI scores and progress insights aren’t connected yet.
          </p>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Metric
              label="Sessions completed"
              value={`${sessions.length}`}
              note={
                sessions.length
                  ? `Since ${formatSessionDate(
                      sessions.reduce((earliest, session) =>
                        session.createdAt < earliest.createdAt ? session : earliest,
                      ).createdAt,
                    )}`
                  : "No sessions yet"
              }
            />
            <Metric
              label="Average score"
              value={`${Math.round(sessions.reduce((a, s) => a + s.score, 0) / (sessions.length || 1))} / 100`}
              note="Across all sessions"
            />
            <Metric label="Overall improvement" value="+24 points" note="From 62 to 86" />
          </div>
          <div className="mt-6 grid gap-6 lg:grid-cols-[2fr_1fr]">
            <Card className="p-6">
              <h2 className="font-semibold">Your scores are trending up</h2>
              <div className="chart mt-4">
                <div className="chart-line" />
                {sessions
                  .slice()
                  .reverse()
                  .map((s, i) => (
                    <span key={s.id} style={{ left: `${i * 17 + 4}%`, bottom: `${s.score - 54}%` }}>
                      {s.score}
                    </span>
                  ))}
              </div>
            </Card>
            <Card className="p-6">
              <h2 className="font-semibold">Most improved skills</h2>
              {[
                ["Problem solving", 88],
                ["Specificity & impact", 82],
                ["Structured communication", 90],
                ["Role alignment", 84],
              ].map(([n, v]) => (
                <div className="mt-5" key={n}>
                  <p className="flex justify-between text-sm">
                    <span>{n}</span>
                    <b>{v}%</b>
                  </p>
                  <div className="mt-2 h-1.5 rounded bg-[#e7ecf3]">
                    <div className="h-full rounded bg-[#2862e9]" style={{ width: `${v}%` }} />
                  </div>
                </div>
              ))}
            </Card>
          </div>
        </>
      )}
      <Card className="mt-6 overflow-visible">
        <div className="flex flex-wrap items-center justify-between gap-3 p-6">
          <h2 className="text-lg font-semibold">
            All practice sessions{" "}
            <span className="rounded bg-[#eef2f7] px-2 py-1 text-xs">{shown.length}</span>
          </h2>
          <div className="flex gap-2">
            <select
              value={date}
              onChange={(e) => setDate(e.target.value)}
              aria-label="Filter by date"
              className="rounded-lg border border-[#d7e0ea] px-3 py-2 text-sm"
            >
              <option value="all">All dates</option>
              <option value="today">Today</option>
              {monthOptions.map((month) => (
                <option key={month} value={`month:${month}`}>
                  {formatMonth(month)}
                </option>
              ))}
            </select>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              aria-label="Filter by job role"
              className="rounded-lg border border-[#d7e0ea] px-3 py-2 text-sm"
            >
              <option>All job roles</option>
              {[...new Set(sessions.map((session) => session.role))].map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              aria-label="Filter by interview type"
              className="rounded-lg border border-[#d7e0ea] px-3 py-2 text-sm"
            >
              <option>All interview types</option>
              {[...new Set(sessions.map((session) => session.type))].map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-[#f7f9fc] text-xs text-[#66758a]">
              <tr>
                {[
                  "Date",
                  "Job role",
                  "Type",
                  "Planned length",
                  "Score",
                  "Change",
                  "Details",
                  "",
                ].map((x) => (
                  <th className="px-5 py-3 font-medium" key={x}>
                    {x}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shown.map((s) => (
                <tr className="border-t border-[#e5ebf2]" key={s.id}>
                  <td className="px-5 py-4 text-[#66758a]">{formatSessionDate(s.createdAt)}</td>
                  <td className="px-5 py-4">
                    <b>{s.role}</b>
                    <small className="block text-[#66758a]">{s.level}</small>
                  </td>
                  <td className="px-5 py-4 text-[#66758a]">{s.type}</td>
                  <td className="px-5 py-4 text-[#66758a]">{s.duration} min</td>
                  <td className="px-5 py-4">
                    <span className="rounded bg-[#e9f7f0] px-2 py-1 text-[#087c54]">
                      {s.evaluationPending ? "Not scored" : `${s.score} / 100`}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-[#087c54]">
                    {s.change ? `↑ ${s.change} pts` : "—"}
                  </td>
                  <td>
                    <button
                      onClick={() => {
                        nav("results", s.id);
                      }}
                      className="text-[#2862e9]"
                    >
                      View results →
                    </button>
                  </td>
                  <td className="relative px-5">
                    <button
                      onClick={() => setMenu(menu === s.id ? undefined : s.id)}
                      className="px-2 text-xl"
                    >
                      •••
                    </button>
                    {menu === s.id && (
                      <div className="absolute right-5 top-11 z-10 w-40 rounded-lg border border-[#d7e0ea] bg-white p-2 shadow-lg">
                        <button
                          onClick={() => {
                            nav("results", s.id);
                          }}
                          className="w-full rounded px-3 py-2 text-left hover:bg-[#f4f7fb]"
                        >
                          View results
                        </button>
                        <button
                          onClick={() => setDeleting(s)}
                          className="w-full rounded px-3 py-2 text-left text-[#b82430] hover:bg-red-50"
                        >
                          Delete session
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
              {shown.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center">
                    <b className="block">
                      {sessions.length === 0 ? "No interview history yet" : "No matching sessions"}
                    </b>
                    <span className="mt-2 block text-sm text-[#66758a]">
                      {sessions.length === 0
                        ? "Complete your first practice interview to see it here."
                        : "Try changing or clearing your selected filters."}
                    </span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
      {deleting && (
        <Modal
          title="Delete this session?"
          onClose={() => {
            if (!deleteBusy) setDeleting(undefined);
          }}
        >
          <p className="text-sm text-[#66758a]">
            This removes the {formatSessionDate(deleting.createdAt)} session and its feedback from
            your history.
          </p>
          {deleteError && (
            <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-[#b82430]">
              {deleteError}
            </p>
          )}
          <div className="mt-6 flex justify-end gap-3">
            <Button kind="secondary" disabled={deleteBusy} onClick={() => setDeleting(undefined)}>
              Cancel
            </Button>
            <Button
              kind="danger"
              disabled={deleteBusy}
              onClick={async () => {
                setDeleteBusy(true);
                setDeleteError("");
                try {
                  await historyService.delete(deleting.id);
                  setSessions(sessions.filter((s) => s.id !== deleting.id));
                  setDeleting(undefined);
                } catch (error) {
                  setDeleteError((error as Error).message);
                } finally {
                  setDeleteBusy(false);
                }
              }}
            >
              {deleteBusy ? "Deleting…" : "Delete Session"}
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}

function Profile({
  nav,
  user,
  onUserChange,
}: {
  nav: Nav;
  user: UserProfile;
  onUserChange: (user: UserProfile | null) => void;
}) {
  const [name, setName] = useState(user.name),
    [targetRole, setTargetRole] = useState(user.targetRole),
    [experience, setExperience] = useState(user.experience),
    [saved, setSaved] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [deleting, setDeleting] = useState(false);
  const save = async () => {
    setBusy(true);
    setSaved(false);
    setError("");
    try {
      const updated = await authService.saveProfile({
        name,
        email: user.email,
        targetRole,
        experience,
      });
      onUserChange(updated);
      setSaved(true);
    } catch (saveError) {
      setError((saveError as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <PageHead
        title="Your profile"
        sub="Manage your personal details and workspace preferences."
      />
      <Card className="max-w-2xl p-7">
        <div className="mb-7 flex items-center gap-4">
          <span className="grid h-14 w-14 place-items-center rounded-full bg-[#eee9ff]">
            {user.initials}
          </span>
          <div>
            <b className="text-lg">{user.name}</b>
            <p className="text-sm text-[#66758a]">{user.email}</p>
            <p className="text-sm text-[#66758a]">Personal workspace</p>
          </div>
        </div>
        <div className="space-y-5">
          <Field label="Name" value={name} onChange={setName} />
          <p className="text-sm text-[#66758a]">Email changes aren’t available yet.</p>
          <label className="block">
            <span className="mb-2 block text-[13px] font-medium">Target role</span>
            <select
              required
              value={targetRole}
              onChange={(event) => setTargetRole(event.target.value)}
              className="h-12 w-full rounded-lg border border-[#d7e0ea] bg-white px-3.5 outline-none focus:border-[#2862e9]"
            >
              <option value="">Select a target role</option>
              <option>Product Designer</option>
              <option>Product Manager</option>
              <option>Frontend Engineer</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-2 block text-[13px] font-medium">Experience level</span>
            <select
              required
              value={experience}
              onChange={(event) => setExperience(event.target.value)}
              className="h-12 w-full rounded-lg border border-[#d7e0ea] bg-white px-3.5 outline-none focus:border-[#2862e9]"
            >
              <option value="">Select an experience level</option>
              <option>Entry-level</option>
              <option>Mid-level</option>
              <option>Senior</option>
            </select>
          </label>
        </div>
        {saved && <p className="mt-4 text-sm text-[#087c54]">Changes saved.</p>}
        {error && (
          <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-[#b82430]">
            {error}
          </p>
        )}
        <div className="mt-6 flex gap-3">
          <Button disabled={busy} onClick={save}>
            {busy ? "Saving…" : "Save Changes"}
          </Button>
          <Button
            kind="secondary"
            onClick={async () => {
              try {
                await authService.logout();
                onUserChange(null);
                nav("login");
              } catch (logoutError) {
                setError((logoutError as Error).message);
              }
            }}
          >
            Log Out
          </Button>
        </div>
      </Card>
      <Card className="mt-6 max-w-2xl p-7">
        <h2 className="text-lg font-semibold">Delete account</h2>
        <p className="mt-2 text-sm text-[#66758a]">
          Permanently remove your account and practice history. This action cannot be undone.
        </p>
        <Button
          kind="danger"
          className="mt-5"
          onClick={() => {
            setError("");
            setDeleting(true);
          }}
        >
          Delete Account
        </Button>
      </Card>
      {deleting && (
        <Modal title="Delete your account?" onClose={() => !busy && setDeleting(false)}>
          <p className="text-sm leading-6 text-[#66758a]">
            This permanently removes your MAIT account and all interview history.
          </p>
          {error && <p className="mt-4 text-sm text-[#b82430]">{error}</p>}
          <div className="mt-6 flex justify-end gap-3">
            <Button kind="secondary" disabled={busy} onClick={() => setDeleting(false)}>
              Cancel
            </Button>
            <Button
              kind="danger"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                setError("");
                try {
                  await authService.deleteAccount();
                  onUserChange(null);
                  nav("login");
                } catch (deleteError) {
                  setError((deleteError as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy ? "Deleting…" : "Delete Account"}
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}

function Admin({ route, nav }: { route: Route; nav: Nav }) {
  const [reports, setReports] = useState<AdminReport[]>([]),
    [selected, setSelected] = useState<AdminReport>(),
    [saved, setSaved] = useState(false),
    [options, setOptions] = useState<AdminOptions>(),
    [editingQuestion, setEditingQuestion] = useState<string | "new">(),
    [questionDraft, setQuestionDraft] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    adminService.reports().then(setReports);
    adminService.getOptions().then(setOptions);
  }, []);
  const toggleOption = (group: "positions" | "experienceLevels" | "interviewTypes", id: string) => {
    if (!options) return;
    setSaved(false);
    setOptions({
      ...options,
      [group]: options[group].map((item) =>
        item.id === id ? { ...item, enabled: !item.enabled } : item,
      ),
    });
  };
  if (route === "admin-options")
    return (
      <>
        <PageHead
          title="Interview options"
          sub="Manage the choices available in interview setup and the mock question bank."
        />
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <Card className="p-6">
            <h2 className="text-lg font-semibold">Setup controls</h2>
            {options ? (
              (
                [
                  ["positions", "Supported positions"],
                  ["experienceLevels", "Experience levels"],
                  ["interviewTypes", "Interview types"],
                ] as const
              ).map(([group, title]) => (
                <div className="mt-6" key={group}>
                  <h3 className="text-sm font-semibold">{title}</h3>
                  {options[group].map((item) => (
                    <label
                      key={item.id}
                      className="mt-3 flex items-center justify-between rounded-lg border border-[#d7e0ea] p-3"
                    >
                      <span className="text-sm">{item.label}</span>
                      <input
                        type="checkbox"
                        checked={item.enabled}
                        onChange={() => toggleOption(group, item.id)}
                      />
                    </label>
                  ))}
                </div>
              ))
            ) : (
              <p className="mt-4 text-sm text-[#66758a]">Loading controls…</p>
            )}
            <Button
              className="mt-5"
              disabled={busy || !options}
              onClick={async () => {
                if (!options) return;
                setBusy(true);
                setSaved(false);
                setError("");
                try {
                  setOptions(await adminService.saveOptions(options));
                  setSaved(true);
                } catch (saveError) {
                  setError((saveError as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy ? "Saving…" : "Save Options"}
            </Button>
            {saved && <span className="ml-3 text-sm text-[#087c54]">Saved</span>}
            {error && (
              <p role="alert" className="mt-4 text-sm text-[#b82430]">
                {error}
              </p>
            )}
          </Card>
          <Card className="p-6">
            <div className="flex justify-between">
              <h2 className="text-lg font-semibold">Question bank</h2>
              <Button
                onClick={() => {
                  setError("");
                  setQuestionDraft("");
                  setEditingQuestion("new");
                }}
              >
                ＋ Add Question
              </Button>
            </div>
            {options?.questions.map((question, i) => (
              <div
                key={question.id}
                className="mt-4 flex flex-wrap items-start gap-3 rounded-lg border border-[#d7e0ea] p-4"
              >
                <span className="text-[#66758a]">{i + 1}</span>
                <span
                  className={cx(
                    "min-w-[220px] flex-1 text-sm",
                    !question.enabled && "text-[#8896aa]",
                  )}
                >
                  {question.text}
                </span>
                <label className="flex items-center gap-1 text-xs text-[#66758a]">
                  <input
                    type="checkbox"
                    checked={question.enabled}
                    onChange={() => {
                      setSaved(false);
                      setOptions({
                        ...options,
                        questions: options.questions.map((item) =>
                          item.id === question.id ? { ...item, enabled: !item.enabled } : item,
                        ),
                      });
                    }}
                  />
                  Active
                </label>
                <button
                  className="text-[#2862e9]"
                  onClick={() => {
                    setError("");
                    setQuestionDraft(question.text);
                    setEditingQuestion(question.id);
                  }}
                >
                  Edit
                </button>
                <button
                  className="text-[#b82430]"
                  onClick={() => {
                    setSaved(false);
                    setOptions({
                      ...options,
                      questions: options.questions.filter((item) => item.id !== question.id),
                    });
                  }}
                >
                  Delete
                </button>
              </div>
            ))}
          </Card>
        </div>
        {editingQuestion !== undefined && (
          <Modal
            title={editingQuestion === "new" ? "Add question" : "Edit question"}
            onClose={() => setEditingQuestion(undefined)}
          >
            <form
              onSubmit={async (event) => {
                event.preventDefault();
                if (!options) return;
                const questions: QuestionEntry[] =
                  editingQuestion === "new"
                    ? [
                        ...options.questions,
                        {
                          id: `question-${Date.now()}`,
                          text: questionDraft.trim(),
                          enabled: true,
                        },
                      ]
                    : options.questions.map((question) =>
                        question.id === editingQuestion
                          ? { ...question, text: questionDraft.trim() }
                          : question,
                      );
                setBusy(true);
                setSaved(false);
                setError("");
                try {
                  setOptions(await adminService.saveOptions({ ...options, questions }));
                  setSaved(true);
                  setEditingQuestion(undefined);
                } catch (saveError) {
                  setError((saveError as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              <label className="text-sm">
                Interview question
                <textarea
                  required
                  value={questionDraft}
                  onChange={(event) => setQuestionDraft(event.target.value)}
                  className="mt-2 min-h-28 w-full rounded-lg border border-[#d7e0ea] p-3"
                />
              </label>
              {error && (
                <p role="alert" className="mt-3 text-sm text-[#b82430]">
                  {error}
                </p>
              )}
              <Button type="submit" disabled={busy} className="mt-4 w-full">
                {busy ? "Saving…" : "Save Question"}
              </Button>
            </form>
          </Modal>
        )}
      </>
    );
  return (
    <>
      <PageHead
        title="Report queue"
        sub="Review user-reported issues and resolve them for the support team."
      />
      <Card className="overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#f7f9fc]">
            <tr>
              <th className="p-4">Report</th>
              <th>User</th>
              <th>Session</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {reports.map((r) => (
              <tr key={r.id} className="border-t border-[#e5ebf2]">
                <td className="p-4">
                  <b>{r.id}</b>
                  <small className="block text-[#66758a]">{r.issue}</small>
                </td>
                <td>{r.user}</td>
                <td>{r.session}</td>
                <td>
                  <span
                    className={cx(
                      "rounded px-2 py-1 text-xs",
                      r.status === "Open"
                        ? "bg-amber-50 text-amber-700"
                        : "bg-[#e9f7f0] text-[#087c54]",
                    )}
                  >
                    {r.status}
                  </span>
                </td>
                <td>
                  <Button kind="ghost" onClick={() => setSelected(r)}>
                    View details
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      {selected && (
        <Modal title={`Report ${selected.id}`} onClose={() => setSelected(undefined)}>
          <p className="text-sm text-[#66758a]">
            {selected.user} · {selected.session}
          </p>
          <p className="my-5 rounded-lg bg-[#f4f7fb] p-4 text-sm">{selected.issue}</p>
          {selected.status === "Open" ? (
            <>
              {error && <p className="mb-4 text-sm text-[#b82430]">{error}</p>}
              <Button
                className="w-full"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  setError("");
                  try {
                    const resolved = await adminService.resolve(selected.id);
                    setReports(
                      reports.map((report) => (report.id === resolved.id ? resolved : report)),
                    );
                    setSelected(undefined);
                  } catch (resolveError) {
                    setError((resolveError as Error).message);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                {busy ? "Resolving…" : "Resolve Report"}
              </Button>
            </>
          ) : (
            <p className="text-sm text-[#087c54]">This report has been resolved.</p>
          )}
        </Modal>
      )}
    </>
  );
}

export default function App() {
  const readLocation = () => {
    const [screen, id] = location.hash.slice(1).split("/");
    let sessionId: string | undefined;
    try {
      sessionId = id ? decodeURIComponent(id) : undefined;
    } catch {
      sessionId = undefined;
    }
    return {
      route: ROUTES.find((route) => route === screen) ?? (screen ? "dashboard" : "login"),
      sessionId,
    };
  };
  const initial = readLocation();
  const [route, setRoute] = useState<Route>(initial.route),
    [setup, setSetup] = useState(DEFAULT_SETUP),
    [sessions, setSessions] = useState<Session[]>(),
    [current, setCurrent] = useState<Session>(),
    [requestedId, setRequestedId] = useState<string | undefined>(initial.sessionId),
    [resultLoading, setResultLoading] = useState(initial.route === "results"),
    [user, setUser] = useState<UserProfile | null>(authService.current()),
    [booting, setBooting] = useState(true),
    [bootError, setBootError] = useState(""),
    [historyError, setHistoryError] = useState(""),
    [resultError, setResultError] = useState("");
  const nav: Nav = (r, sessionId) => {
    const target =
      r === "results" && sessionId ? `#results/${encodeURIComponent(sessionId)}` : `#${r}`;
    history.pushState({}, "", target);
    setRoute(r);
    setRequestedId(sessionId);
    const nextUser = authService.current();
    if (nextUser?.id !== user?.id) {
      setSessions(undefined);
      setCurrent(undefined);
    }
    setUser(nextUser);
    window.scrollTo(0, 0);
  };
  useEffect(() => {
    let active = true;
    authService
      .restore()
      .then((restored) => {
        if (!active) return;
        setUser(restored);
        if (restored && ["", "#login"].includes(location.hash)) {
          history.replaceState({}, "", "#dashboard");
          setRoute("dashboard");
        }
      })
      .catch((error: Error) => {
        if (active) setBootError(error.message);
      })
      .finally(() => {
        if (active) setBooting(false);
      });
    const pop = () => {
      const next = readLocation();
      setRoute(next.route);
      setRequestedId(next.sessionId);
    };
    addEventListener("popstate", pop);
    return () => {
      active = false;
      removeEventListener("popstate", pop);
    };
  }, []);
  useEffect(() => {
    if (!user || (route !== "dashboard" && route !== "history")) return;
    let active = true;
    setHistoryError("");
    historyService
      .list()
      .then((nextSessions) => {
        if (active) setSessions(nextSessions);
      })
      .catch((error: Error) => {
        if (active) setHistoryError(error.message);
      });
    return () => {
      active = false;
    };
  }, [user?.id, route]);
  useEffect(() => {
    if (route === "results" && user) {
      let active = true;
      setCurrent(undefined);
      setResultError("");
      if (!requestedId) {
        setResultLoading(false);
        return;
      }
      setResultLoading(true);
      historyService
        .get(requestedId)
        .then((session) => {
          if (active) {
            setCurrent(session);
            setResultLoading(false);
          }
        })
        .catch((error: Error) => {
          if (active) {
            setResultError(error.message);
            setResultLoading(false);
          }
        });
      return () => {
        active = false;
      };
    }
  }, [route, requestedId, user?.id]);
  const isAuth = AUTH_ROUTES.some((authRoute) => authRoute === route);
  const content = useMemo(() => {
    if (booting)
      return (
        <main className="p-8" role="status">
          Connecting to MAIT…
        </main>
      );
    if (bootError)
      return (
        <main className="p-8">
          <p role="alert">{bootError}</p>
          <Button className="mt-4" onClick={() => location.reload()}>
            Retry
          </Button>
        </main>
      );
    if (isAuth) return <AuthScreen key={route} mode={route} nav={nav} />;
    if (!user) return <AuthScreen mode="login" nav={nav} />;
    if (historyError && (route === "dashboard" || route === "history"))
      return (
        <Card className="p-8">
          <p role="alert">{historyError}</p>
          <Button className="mt-4" onClick={() => location.reload()}>
            Retry
          </Button>
        </Card>
      );
    if (!sessions && (route === "dashboard" || route === "history"))
      return (
        <Card className="p-8">
          <p role="status">Loading practice sessions…</p>
        </Card>
      );
    if (route === "dashboard" && sessions)
      return <Dashboard nav={nav} sessions={sessions} isNew={sessions.length === 0} user={user} />;
    if (route === "setup") return <SetupScreen setup={setup} setSetup={setSetup} nav={nav} />;
    if (route === "interview")
      return (
        <InterviewScreen
          setup={setup}
          nav={nav}
          onComplete={(s) => {
            setCurrent(s);
            setSessions((previous) => [s, ...(previous ?? []).filter((session) => session.id !== s.id)]);
            sessionStorage.removeItem("mait-new");
          }}
        />
      );
    if (route === "results") {
      if (resultLoading) return <Card className="p-8">Loading results…</Card>;
      if (resultError)
        return (
          <Card className="p-8">
            <p role="alert">{resultError}</p>
            <Button className="mt-4" onClick={() => nav("history")}>
              Back to History
            </Button>
          </Card>
        );
      if (!requestedId || current?.id !== requestedId || current.userId !== user.id)
        return (
          <Card className="p-8 text-center">
            <h1 className="text-2xl font-semibold">Session not found</h1>
            <p className="mt-2 text-sm text-[#66758a]">
              This interview session is unavailable or may have been deleted.
            </p>
            <Button className="mt-6" onClick={() => nav("history")}>
              Back to History
            </Button>
          </Card>
        );
      return <Results key={current.id} session={current} nav={nav} />;
    }
    if (route === "history" && sessions)
      return <History sessions={sessions} setSessions={setSessions} nav={nav} />;
    if (route === "profile") return <Profile nav={nav} user={user} onUserChange={setUser} />;
    if (user.role !== "admin")
      return (
        <Card className="p-8">
          <h1 className="text-2xl font-semibold">Admin access required</h1>
          <p className="mt-2 text-sm text-[#66758a]">
            This mock account is not assigned to the admin workspace.
          </p>
          <Button className="mt-6" onClick={() => nav("dashboard")}>
            Back to Dashboard
          </Button>
        </Card>
      );
    return <Admin route={route} nav={nav} />;
  }, [
    route,
    sessions,
    current,
    setup,
    isAuth,
    user,
    requestedId,
    resultLoading,
    booting,
    bootError,
    historyError,
    resultError,
  ]);
  if (isAuth || !user) return content;
  const admin = route.startsWith("admin");
  return (
    <Shell route={route} nav={nav} user={user} admin={admin}>
      {content}
    </Shell>
  );
}
