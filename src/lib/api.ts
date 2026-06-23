// Client HTTP typé vers l'API ADAPT-EDT, avec jeton d'authentification.

const BASE = "/api";
const TOKEN_KEY = "adapt_edt_token";

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(fn: () => void) { onUnauthorized = fn; }

function authHeaders(extra?: Record<string, string>): Record<string, string> {
  const t = tokenStore.get();
  return { ...(extra ?? {}), ...(t ? { Authorization: `Bearer ${t}` } : {}) };
}

async function http<T>(method: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(BASE + path, {
    method,
    headers: authHeaders(body ? { "Content-Type": "application/json" } : undefined),
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401) { tokenStore.clear(); onUnauthorized?.(); throw new Error("Session expirée."); }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as any).error || "Erreur réseau.");
  return data as T;
}

export const api = {
  get: <T>(p: string) => http<T>("GET", p),
  post: <T>(p: string, b?: unknown) => http<T>("POST", p, b),
  put: <T>(p: string, b?: unknown) => http<T>("PUT", p, b),
  del: (p: string) => http<void>("DELETE", p),
  upload: async (p: string, file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch(BASE + p, { method: "POST", headers: authHeaders(), body: fd });
    if (res.status === 401) { tokenStore.clear(); onUnauthorized?.(); throw new Error("Session expirée."); }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error((data as any).error || "Échec de l'import.");
    return data;
  },
  downloadPdf: async (path: string, filename: string) => {
    const res = await fetch(BASE + path, { headers: authHeaders() });
    if (!res.ok) throw new Error("Échec de l'export PDF.");
    const blob = await res.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    URL.revokeObjectURL(a.href);
  },
};

// ----- Types -----
export type Role = "ADMIN" | "CHARGE" | "ENSEIGNANT";
export interface AuthUser { id: string; name: string; role: Role; teacherId: string | null; }
export interface Teacher { id: string; name: string; type: "PERMANENT" | "VACATAIRE"; maxHoursPerWeek: number; otherSchools?: string | null; availabilities?: { timeslotId: string }[]; }
export interface Subject { id: string; name: string; code?: string | null; color: string; cognitiveLoad: number; requiresRoomType?: "ORDINAIRE" | "LABO" | "INFO" | "AMPHI" | null; }
export interface Room { id: string; name: string; capacity: number; type: "ORDINAIRE" | "LABO" | "INFO" | "AMPHI"; }
export interface Klass { id: string; name: string; level?: string | null; size: number; }
export interface Timeslot { id: string; day: number; order: number; startTime: string; endTime: string; period: "MATIN" | "APRESMIDI"; }
export interface Lesson { id: string; klassId: string; subjectId: string; teacherId: string; hoursPerWeek: number; klass?: Klass; subject?: Subject; teacher?: Teacher; }
export interface RunSummary { id: string; status: string; placed: number; total: number; gaps: number; morningRatio: number; unplaced?: { lessonId: string; label: string; reason: string }[] | null; createdAt: string; }
export interface Session { id: string; day: number; order: number; startTime: string; endTime: string; period: string; room: string; roomId: string; klass: string; klassId: string; subject: string; color: string; teacher: string; teacherId: string; }
export interface User { id: string; name: string; email: string; role: Role; active: boolean; teacherId?: string | null; teacher?: Teacher | null; }
export interface Settings { enforceMorningForHeavy: boolean; spreadSubjects: boolean; compactDays: boolean; allowTeacherAvailabilityEdit: boolean; allowRoomRequests: boolean; maxHoursPerDayPerClass: number; catchUpBehind: boolean; }
export interface CalendarEvent { id: string; type: "TRIMESTRE" | "FERIE" | "EXAMEN" | "EVENEMENT"; label: string; startDate: string; endDate?: string | null; }
export interface RoomRequest { id: string; teacherId: string; roomId: string; timeslotId: string; klassId?: string | null; reason: string; status: "EN_ATTENTE" | "APPROUVE" | "REFUSE"; createdAt: string; teacher?: Teacher; room?: Room; timeslot?: Timeslot; klass?: Klass; }
export interface ProgramItem { id: string; lessonId: string; order: number; title: string; done: boolean; doneDate?: string | null; notes?: string | null; }
export interface Progression { lessonId: string; klass: string; subject: string; teacher: string; color: string; done: number; total: number; ratio: number; behind: boolean; }

export const DAYS = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi"];
export const ROOM_TYPES = ["ORDINAIRE", "LABO", "INFO", "AMPHI"];
export const ROLE_LABELS: Record<Role, string> = { ADMIN: "Administrateur", CHARGE: "Chargé académique", ENSEIGNANT: "Enseignant" };
