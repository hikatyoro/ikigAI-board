import { API_URL } from "./config";

const TOKEN_KEY = "ikb_token";

export function getToken(): string {
  try {
    return localStorage.getItem(TOKEN_KEY) || "";
  } catch {
    return "";
  }
}

export function setToken(token: string) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    /* noop */
  }
}

export class ApiError extends Error {
  code: string;
  constructor(message: string, code: string) {
    super(message);
    this.code = code;
  }
}

type Listener = (code: string) => void;
let authListener: Listener | null = null;
export function onAuthError(fn: Listener) {
  authListener = fn;
}

/** API を呼ぶ。text/plain で送るのは、GAS で CORS の事前確認を避けるため。 */
export async function api<T = any>(action: string, payload: Record<string, unknown> = {}): Promise<T> {
  const token = getToken();
  let res: Response;
  try {
    res = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action, token, ...payload }),
    });
  } catch {
    throw new ApiError("通信できませんでした。電波のよいところでもう一度試してください。", "NETWORK");
  }
  const data = await res.json();
  if (!data.ok) {
    const err = new ApiError(data.error || "エラーが起きました", data.code || "ERROR");
    if ((err.code === "UNAUTHORIZED" || err.code === "PROFILE_REQUIRED") && authListener) authListener(err.code);
    throw err;
  }
  return data as T;
}

// ====== 型 ======

export type Mark = "great" | "good" | "soso" | "bad" | "skip" | "";
export type CheckItem = "sleep" | "meal" | "body" | "hobby" | "people";

export interface User {
  id: string;
  displayName: string;
  profileDone: boolean;
  publicSlug: string;
  isDemo: boolean;
}

export interface Checkin {
  id: string;
  date: string;
  sleep: Mark;
  meal: Mark;
  body: Mark;
  hobby: Mark;
  people: Mark;
  note: string;
  imageUrl: string;
  visibility: string;
}

export interface Reflection {
  id: string;
  weekStart: string;
  question: string;
  answer: string;
  visibility: string;
}

export interface Card {
  id: string;
  category: "like" | "strength" | "value" | "future";
  text: string;
  visibility: string;
}

export interface Mentor {
  id: string;
  name: string;
  type: string;
  relationship: string;
  admire: string;
  imitate: string;
  nextStep: string;
  viewToken: string;
}

export interface ViewBundle {
  owner: { displayName: string };
  cards: Card[];
  checkins: Checkin[];
  reflections: Reflection[];
  relation?: string;
  mentorName?: string;
}
