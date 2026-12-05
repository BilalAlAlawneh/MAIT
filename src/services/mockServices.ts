export type Answer = { question: string; answer: string; score: number; adaptive?: boolean };
export type SessionStatus = "completed" | "early";
export type Session = {
  id: string;
  userId: string;
  createdAt: string;
  role: string;
  type: string;
  level: string;
  duration: number;
  score: number;
  change: number;
  evaluationPending?: boolean;
  answers: Answer[];
  status: SessionStatus;
};

export type AccountRole = "user" | "admin";
export type UserProfile = {
  id: string;
  name: string;
  email: string;
  initials: string;
  targetRole: string;
  experience: string;
  role: AccountRole;
};
export type LoginInput = { email: string; password: string };
export type SignupInput = { name: string; email: string; password: string };
export type ProfileInput = Pick<UserProfile, "name" | "email" | "targetRole" | "experience">;
export type InterviewSetup = {
  role: string;
  type: string;
  level: string;
  difficulty: string;
  length: string;
};
export type FinishInterviewInput = {
  answers: Answer[];
  setup: InterviewSetup;
  status: SessionStatus;
};
export type AdminReport = {
  id: string;
  user: string;
  session: string;
  issue: string;
  status: "Open" | "Resolved";
};
export type AdminOption = { id: string; label: string; enabled: boolean };
export type QuestionEntry = { id: string; text: string; enabled: boolean };
export type AdminOptions = {
  positions: AdminOption[];
  experienceLevels: AdminOption[];
  interviewTypes: AdminOption[];
  questions: QuestionEntry[];
};

const wait = (ms = 220) => new Promise((resolve) => setTimeout(resolve, ms));
const initialsFor = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
const normalizeEmail = (email: string) => email.trim().toLowerCase();

const questionTexts = [
  "Tell me about yourself and your design experience.",
  "Tell me about a project you’re particularly proud of.",
  "How did you measure the success of that redesign, and what did you personally contribute to the outcome?",
  "How have you handled a disagreement with a stakeholder?",
  "Describe a time you had to design with incomplete information.",
  "What would you do differently on your next project?",
  "Tell me about a time you influenced a decision without direct authority.",
  "How do you prioritize when several important deadlines compete?",
  "What are you hoping to learn in your next role?",
];

const seededAdmin: UserProfile = {
  id: "user-demo-admin",
  name: "Alex Morgan",
  email: "alex.morgan@example.com",
  initials: "AM",
  targetRole: "Product Designer",
  experience: "Mid-level",
  role: "admin",
};
const readStoredAccounts = (): UserProfile[] => {
  try {
    const stored = localStorage.getItem("mait-mock-accounts");
    const storedAccounts = stored ? (JSON.parse(stored) as UserProfile[]) : [];
    const storedAdmin = storedAccounts.find((account) => account.id === seededAdmin.id);
    return [
      storedAdmin
        ? { ...storedAdmin, id: seededAdmin.id, role: "admin" as const }
        : { ...seededAdmin },
      ...storedAccounts
        .filter((account) => account.id !== seededAdmin.id)
        .map((account) => ({ ...account, role: "user" as const })),
    ];
  } catch {
    return [{ ...seededAdmin }];
  }
};
let accounts = readStoredAccounts();
const persistAccounts = () => {
  localStorage.setItem("mait-mock-accounts", JSON.stringify(accounts));
};
const readActiveUser = () => {
  const activeId = sessionStorage.getItem("mait-active-user");
  return accounts.find((account) => account.id === activeId) ?? null;
};
let activeUser: UserProfile | null = readActiveUser();

const seededSessions: Session[] = [
  {
    id: "s1",
    userId: seededAdmin.id,
    createdAt: "2026-10-20T10:00:00.000Z",
    role: "Product Designer",
    type: "Behavioral",
    level: "Mid-level",
    duration: 29,
    score: 86,
    change: 6,
    status: "completed",
    answers: questionTexts.slice(0, 6).map((question, i) => ({
      question,
      answer:
        "A focused answer from the October 20 practice session, with a specific example and clear outcome.",
      score: [84, 88, 82, 90, 86, 86][i],
      adaptive: i === 2,
    })),
  },
  {
    id: "s2",
    userId: seededAdmin.id,
    createdAt: "2026-10-16T10:00:00.000Z",
    role: "Product Designer",
    type: "Behavioral",
    level: "Mid-level",
    duration: 25,
    score: 80,
    change: 4,
    status: "completed",
    answers: questionTexts.slice(0, 5).map((question, i) => ({
      question,
      answer: "A concise practice response focused on collaboration and impact.",
      score: 78 + i,
    })),
  },
  {
    id: "s3",
    userId: seededAdmin.id,
    createdAt: "2026-10-12T10:00:00.000Z",
    role: "Product Designer",
    type: "Technical",
    level: "Mid-level",
    duration: 24,
    score: 76,
    change: 4,
    status: "completed",
    answers: questionTexts.slice(0, 4).map((question, i) => ({
      question,
      answer: "A technical response describing process, constraints and validation.",
      score: 74 + i,
    })),
  },
  {
    id: "s4",
    userId: seededAdmin.id,
    createdAt: "2026-10-09T10:00:00.000Z",
    role: "Product Designer",
    type: "Behavioral",
    level: "Mid-level",
    duration: 22,
    score: 72,
    change: 4,
    status: "completed",
    answers: questionTexts.slice(0, 4).map((question) => ({
      question,
      answer: "A practice response with room for more detail.",
      score: 72,
    })),
  },
  {
    id: "s5",
    userId: seededAdmin.id,
    createdAt: "2026-10-06T10:00:00.000Z",
    role: "Product Designer",
    type: "General",
    level: "Mid-level",
    duration: 20,
    score: 68,
    change: 6,
    status: "completed",
    answers: questionTexts
      .slice(0, 3)
      .map((question) => ({ question, answer: "An early practice answer.", score: 68 })),
  },
  {
    id: "s6",
    userId: seededAdmin.id,
    createdAt: "2026-10-03T10:00:00.000Z",
    role: "Product Designer",
    type: "Behavioral",
    level: "Mid-level",
    duration: 18,
    score: 62,
    change: 0,
    status: "completed",
    answers: questionTexts
      .slice(0, 3)
      .map((question) => ({ question, answer: "An initial baseline answer.", score: 62 })),
  },
];
const readStoredSessions = () => {
  try {
    const stored = localStorage.getItem("mait-mock-sessions");
    if (!stored) return seededSessions;
    return (JSON.parse(stored) as (Session & { userId?: string })[]).map((session) => ({
      ...session,
      userId: session.userId ?? seededAdmin.id,
    }));
  } catch {
    return seededSessions;
  }
};
const persistSessions = () => {
  localStorage.setItem("mait-mock-sessions", JSON.stringify(sessions));
};
let sessions: Session[] = readStoredSessions();

let reports: AdminReport[] = [
  {
    id: "R-104",
    user: "Jamie L.",
    session: "Product Designer",
    issue: "Feedback did not match my answer transcript.",
    status: "Open",
  },
  {
    id: "R-103",
    user: "Taylor K.",
    session: "Frontend Engineer",
    issue: "A question repeated during the interview.",
    status: "Open",
  },
  {
    id: "R-102",
    user: "Morgan S.",
    session: "Product Manager",
    issue: "Results took too long to generate.",
    status: "Resolved",
  },
];

let options: AdminOptions = {
  positions: ["Product Designer", "Product Manager", "Frontend Engineer"].map((label, index) => ({
    id: `position-${index}`,
    label,
    enabled: true,
  })),
  experienceLevels: ["Entry-level", "Mid-level", "Senior"].map((label, index) => ({
    id: `experience-${index}`,
    label,
    enabled: true,
  })),
  interviewTypes: ["Behavioral", "Technical", "General"].map((label, index) => ({
    id: `type-${index}`,
    label,
    enabled: true,
  })),
  questions: questionTexts.map((text, index) => ({
    id: `question-${index}`,
    text,
    enabled: true,
  })),
};

const cloneOptions = (): AdminOptions => ({
  positions: options.positions.map((item) => ({ ...item })),
  experienceLevels: options.experienceLevels.map((item) => ({ ...item })),
  interviewTypes: options.interviewTypes.map((item) => ({ ...item })),
  questions: options.questions.map((item) => ({ ...item })),
});

export const authService = {
  current() {
    return activeUser ? { ...activeUser } : null;
  },
  async login(input: LoginInput): Promise<UserProfile> {
    await wait();
    if (!input.email || !input.password) throw new Error("Enter your email and password.");
    const account = accounts.find(
      (candidate) => normalizeEmail(candidate.email) === normalizeEmail(input.email),
    );
    if (!account)
      throw new Error("No mock account exists for this email. Create an account first.");
    activeUser = { ...account };
    sessionStorage.setItem("mait-active-user", activeUser.id);
    return { ...activeUser };
  },
  async signup(input: SignupInput): Promise<UserProfile> {
    await wait();
    if (!input.name.trim() || !input.email.includes("@") || input.password.length < 8)
      throw new Error("Complete all fields with a valid password.");
    if (accounts.some((account) => normalizeEmail(account.email) === normalizeEmail(input.email)))
      throw new Error("A mock account already exists for this email.");
    activeUser = {
      id: `user-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
      name: input.name.trim(),
      email: normalizeEmail(input.email),
      initials: initialsFor(input.name),
      targetRole: "",
      experience: "",
      role: "user",
    };
    accounts = [...accounts, activeUser];
    persistAccounts();
    sessionStorage.setItem("mait-active-user", activeUser.id);
    return { ...activeUser };
  },
  async requestRecovery(email: string): Promise<{ sent: true }> {
    await wait();
    if (!email.includes("@")) throw new Error("Enter a valid email address.");
    return { sent: true };
  },
  async setPassword(password: string): Promise<{ updated: true }> {
    await wait();
    if (password.length < 8) throw new Error("Use at least 8 characters.");
    return { updated: true };
  },
  async saveProfile(input: ProfileInput): Promise<UserProfile> {
    await wait();
    if (!input.name.trim()) throw new Error("Enter your name.");
    if (!input.email.includes("@")) throw new Error("Enter a valid email address.");
    if (!input.targetRole) throw new Error("Choose a target role.");
    if (!input.experience) throw new Error("Choose an experience level.");
    if (!activeUser) throw new Error("Your session has expired. Log in again.");
    if (
      accounts.some(
        (account) =>
          account.id !== activeUser?.id &&
          normalizeEmail(account.email) === normalizeEmail(input.email),
      )
    )
      throw new Error("Another mock account already uses this email.");
    activeUser = {
      ...activeUser,
      ...input,
      name: input.name.trim(),
      email: normalizeEmail(input.email),
      initials: initialsFor(input.name),
    };
    accounts = accounts.map((account) =>
      account.id === activeUser?.id ? { ...activeUser } : account,
    );
    persistAccounts();
    return { ...activeUser };
  },
  async logout(): Promise<void> {
    await wait(80);
    activeUser = null;
    sessionStorage.removeItem("mait-active-user");
  },
  async deleteAccount(): Promise<void> {
    await wait();
    if (!activeUser) throw new Error("Your account is already signed out.");
    const deletedUserId = activeUser.id;
    accounts = accounts.filter((account) => account.id !== deletedUserId);
    sessions = sessions.filter((session) => session.userId !== deletedUserId);
    persistAccounts();
    persistSessions();
    activeUser = null;
    sessionStorage.removeItem("mait-active-user");
  },
};

export const interviewService = {
  get questions() {
    return options.questions
      .filter((question) => question.enabled)
      .map((question) => question.text);
  },
  async loadQuestion(index: number): Promise<string> {
    await wait();
    const question = options.questions.filter((item) => item.enabled)[index];
    if (!question) throw new Error("We couldn’t load this question.");
    return question.text;
  },
  async submitAnswer(index: number, answer: string): Promise<Answer> {
    await wait(300);
    if (!answer.trim()) throw new Error("Write an answer before submitting.");
    const question = options.questions.filter((item) => item.enabled)[index];
    if (!question) throw new Error("This question is no longer available.");
    return {
      question: question.text,
      answer,
      score: 78 + ((index * 3) % 13),
      adaptive: index === 2,
    };
  },
  async finish(input: FinishInterviewInput): Promise<Session> {
    await wait(450);
    if (!activeUser) throw new Error("Your session has expired. Log in again.");
    const score = input.answers.length
      ? Math.round(
          input.answers.reduce((sum, answer) => sum + answer.score, 0) / input.answers.length,
        )
      : 0;
    const session: Session = {
      id: `s${Date.now()}`,
      userId: activeUser.id,
      createdAt: new Date().toISOString(),
      role: input.setup.role,
      type: input.setup.type,
      level: input.setup.level,
      duration: Math.max(4, input.answers.length * 4),
      score,
      change: score - 80,
      answers: input.answers,
      status: input.status,
    };
    sessions = [session, ...sessions];
    persistSessions();
    return { ...session };
  },
};

export const historyService = {
  async list(): Promise<Session[]> {
    await wait(120);
    if (!activeUser) return [];
    return sessions
      .filter((session) => session.userId === activeUser?.id)
      .map((session) => ({ ...session }));
  },
  async get(id: string): Promise<Session | undefined> {
    await wait(120);
    if (!activeUser) return undefined;
    const session = sessions.find((item) => item.id === id && item.userId === activeUser?.id);
    return session ? { ...session } : undefined;
  },
  async delete(id: string): Promise<{ deletedId: string }> {
    await wait();
    if (!activeUser) throw new Error("Your session has expired. Log in again.");
    if (!sessions.some((session) => session.id === id && session.userId === activeUser?.id))
      throw new Error("Session not found.");
    sessions = sessions.filter((session) => session.id !== id || session.userId !== activeUser?.id);
    persistSessions();
    return { deletedId: id };
  },
  async report(sessionId: string, message: string): Promise<AdminReport> {
    await wait();
    if (!activeUser) throw new Error("Your session has expired. Log in again.");
    const session = sessions.find(
      (item) => item.id === sessionId && item.userId === activeUser?.id,
    );
    if (!session) throw new Error("This session is no longer available.");
    if (!message.trim()) throw new Error("Describe the issue before submitting.");
    const report: AdminReport = {
      id: `R-${Date.now().toString().slice(-6)}`,
      user: activeUser?.name ?? "Signed-out user",
      session: session.role,
      issue: message.trim(),
      status: "Open",
    };
    reports = [report, ...reports];
    return { ...report };
  },
};

export const adminService = {
  async reports(): Promise<AdminReport[]> {
    await wait(120);
    return reports.map((report) => ({ ...report }));
  },
  async resolve(id: string): Promise<AdminReport> {
    await wait();
    const report = reports.find((item) => item.id === id);
    if (!report) throw new Error("Report not found.");
    reports = reports.map((item) => (item.id === id ? { ...item, status: "Resolved" } : item));
    return { ...report, status: "Resolved" };
  },
  async getOptions(): Promise<AdminOptions> {
    await wait(120);
    return cloneOptions();
  },
  async saveOptions(next: AdminOptions): Promise<AdminOptions> {
    await wait();
    if (!next.positions.some((item) => item.enabled))
      throw new Error("Keep at least one supported position enabled.");
    if (!next.experienceLevels.some((item) => item.enabled))
      throw new Error("Keep at least one experience level enabled.");
    if (!next.interviewTypes.some((item) => item.enabled))
      throw new Error("Keep at least one interview type enabled.");
    if (next.questions.filter((item) => item.enabled).length < 9)
      throw new Error("Keep at least nine interview questions enabled for 45-minute sessions.");
    options = {
      positions: next.positions.map((item) => ({ ...item })),
      experienceLevels: next.experienceLevels.map((item) => ({ ...item })),
      interviewTypes: next.interviewTypes.map((item) => ({ ...item })),
      questions: next.questions.map((item) => ({ ...item })),
    };
    return cloneOptions();
  },
};
