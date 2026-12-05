import { adminService, interviewService as sampleInterview } from "./mockServices";
import type {
  AdminReport,
  FinishInterviewInput,
  LoginInput,
  ProfileInput,
  Session,
  SignupInput,
  UserProfile,
} from "./mockServices";

class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      credentials: "same-origin",
      headers: {
        "X-MAIT-Client": "web",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new Error("Couldn’t reach the MAIT server. Please try again.");
  }
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    const detail = error?.detail;
    throw new ApiError(
      response.status,
      typeof detail === "string"
        ? detail
        : response.status === 422
          ? "Check the form fields and try again."
          : "The MAIT server couldn’t complete that request.",
    );
  }
  return response.status === 204 ? (undefined as T) : await response.json();
}

let user: UserProfile | null = null;
export const authService = {
  current: () => user,
  async restore() {
    try {
      user = await request<UserProfile>("/auth/me");
    } catch (error) {
      if (!(error instanceof ApiError && error.status === 401)) throw error;
      user = null;
    }
    return user;
  },
  async login(input: LoginInput) {
    return (user = await request<UserProfile>("/auth/login", "POST", input));
  },
  async signup(input: SignupInput) {
    return (user = await request<UserProfile>("/auth/signup", "POST", input));
  },
  async logout() {
    await request<void>("/auth/logout", "POST");
    user = null;
  },
  async saveProfile(input: ProfileInput) {
    return (user = await request<UserProfile>("/profile", "PATCH", input));
  },
  async deleteAccount() {
    await request<void>("/profile", "DELETE");
    user = null;
  },
  async requestRecovery(_email: string) {
    throw new Error("Password recovery isn’t available in this local version.");
  },
  async setPassword(_password: string) {
    throw new Error("Password recovery isn’t available in this local version.");
  },
};

export const interviewService = {
  loadQuestion: sampleInterview.loadQuestion,
  submitAnswer: sampleInterview.submitAnswer,
  finish: (input: FinishInterviewInput & { requestId: string }) =>
    request<Session>("/interviews", "POST", input),
};

export const historyService = {
  list: () => request<Session[]>("/interviews"),
  async get(id: string) {
    try {
      return await request<Session>(`/interviews/${encodeURIComponent(id)}`);
    } catch (error) {
      if (error instanceof ApiError && [404, 422].includes(error.status)) return undefined;
      throw error;
    }
  },
  delete: (id: string) =>
    request<{ deletedId: string }>(`/interviews/${encodeURIComponent(id)}`, "DELETE"),
  report: (id: string, message: string) =>
    request<AdminReport>(`/interviews/${encodeURIComponent(id)}/reports`, "POST", { message }),
};

// Only sample setup options are exposed in this phase; server accounts cannot enter Admin.
export { adminService };
