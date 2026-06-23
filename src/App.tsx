import { BrowserRouter, Routes, Route, NavLink, Outlet, Navigate, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { Icon } from "./components/icons";
import { Toaster } from "./components/ui";
import { CommandPalette } from "./components/CommandPalette";
import { AuthProvider, useAuth } from "./lib/auth";
import { Role, ROLE_LABELS } from "./lib/api";
import { Login } from "./pages/Login";
import { Dashboard } from "./pages/Dashboard";
import { TeachersPage } from "./pages/TeachersPage";
import { SubjectsPage, RoomsPage, ClassesPage, TimeslotsPage } from "./pages/DataPages";
import { LessonsPage } from "./pages/LessonsPage";
import { GeneratePage } from "./pages/GeneratePage";
import { TimetablePage } from "./pages/TimetablePage";
import { CalendarPage } from "./pages/CalendarPage";
import { UsersPage } from "./pages/UsersPage";
import { SettingsPage } from "./pages/SettingsPage";
import { RoomRequestsPage } from "./pages/RoomRequestsPage";
import { ProgressionPage } from "./pages/ProgressionPage";
import { SearchPage } from "./pages/SearchPage";
import { MyTimetablePage } from "./pages/MyTimetablePage";
import { MyAvailabilityPage } from "./pages/MyAvailabilityPage";
import { MyCahierPage } from "./pages/MyCahierPage";

interface NavItem { to: string; label: string; icon: JSX.Element; roles: Role[]; end?: boolean; }
interface NavGroup { group: string | null; roles: Role[]; items: NavItem[]; }

const STAFF: Role[] = ["ADMIN", "CHARGE"];
const ALL: Role[] = ["ADMIN", "CHARGE", "ENSEIGNANT"];

const NAV: NavGroup[] = [
  { group: null, roles: STAFF, items: [{ to: "/", label: "Tableau de bord", icon: <Icon.dash />, roles: STAFF, end: true }] },
  {
    group: "Mon espace", roles: ["ENSEIGNANT"], items: [
      { to: "/my-timetable", label: "Mon emploi du temps", icon: <Icon.grid />, roles: ["ENSEIGNANT"] },
      { to: "/my-availability", label: "Mes disponibilités", icon: <Icon.clock />, roles: ["ENSEIGNANT"] },
      { to: "/my-cahier", label: "Cahier de texte", icon: <Icon.subject />, roles: ["ENSEIGNANT"] },
      { to: "/room-requests", label: "Demandes de salle", icon: <Icon.room />, roles: ["ENSEIGNANT"] },
    ],
  },
  {
    group: "Données", roles: STAFF, items: [
      { to: "/teachers", label: "Enseignants", icon: <Icon.teacher />, roles: STAFF },
      { to: "/rooms", label: "Salles", icon: <Icon.room />, roles: STAFF },
      { to: "/subjects", label: "Matières", icon: <Icon.subject />, roles: STAFF },
      { to: "/classes", label: "Classes", icon: <Icon.klass />, roles: STAFF },
      { to: "/timeslots", label: "Créneaux", icon: <Icon.clock />, roles: STAFF },
      { to: "/lessons", label: "Cours", icon: <Icon.link />, roles: STAFF },
      { to: "/calendar", label: "Calendrier", icon: <Icon.cal />, roles: STAFF },
    ],
  },
  {
    group: "Production", roles: STAFF, items: [
      { to: "/generate", label: "Génération", icon: <Icon.bolt />, roles: STAFF },
      { to: "/timetable", label: "Emplois du temps", icon: <Icon.grid />, roles: STAFF },
      { to: "/progression", label: "Suivi pédagogique", icon: <Icon.chart />, roles: STAFF },
      { to: "/room-requests", label: "Demandes de salle", icon: <Icon.room />, roles: STAFF },
      { to: "/search", label: "Recherche", icon: <Icon.search />, roles: STAFF },
    ],
  },
  {
    group: "Administration", roles: ["ADMIN"], items: [
      { to: "/users", label: "Utilisateurs", icon: <Icon.users />, roles: ["ADMIN"] },
      { to: "/settings", label: "Réglages", icon: <Icon.gear />, roles: ["ADMIN"] },
    ],
  },
];

function Topbar({ onOpenPalette }: { onOpenPalette: () => void }) {
  const { user, logout } = useAuth();
  const isMac = typeof navigator !== "undefined" && /Mac/.test(navigator.platform);
  return (
    <div className="topbar">
      <button className="cmdk cmdk-btn" onClick={onOpenPalette}>
        <Icon.search />
        <span>Aller à, ou chercher un cours, un prof…</span>
        <span className="kbd">{isMac ? "⌘K" : "Ctrl K"}</span>
      </button>
      <div className="flex" style={{ gap: 14 }}>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontWeight: 600, fontSize: 13.5 }}>{user?.name}</div>
          {user && user.name !== ROLE_LABELS[user.role] && (
            <div className="hint" style={{ fontSize: 11.5 }}>{ROLE_LABELS[user.role]}</div>
          )}
        </div>
        <button className="icon-btn" onClick={logout} title="Se déconnecter"><Icon.logout /></button>
      </div>
    </div>
  );
}

function Layout() {
  const { user } = useAuth();
  const role = user!.role;
  const groups = NAV.filter((g) => g.roles.includes(role)).map((g) => ({ ...g, items: g.items.filter((i) => i.roles.includes(role)) }));
  const [paletteOpen, setPaletteOpen] = useState(false);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((p) => !p);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">A</div>
          <div>
            <div className="brand-name">ADAPT-EDT</div>
            <div className="brand-sub">Emplois du temps</div>
          </div>
        </div>
        <div style={{ display: "contents" }}>
          {groups.map((g, i) => (
            <div className="nav-group" key={i}>
              {g.group && <div className="nav-label">{g.group}</div>}
              {g.items.map((it) => (
                <NavLink key={it.to} to={it.to} end={it.end}
                  className={({ isActive }) => "nav-item" + (isActive ? " active" : "")}>
                  <span className="nav-ico">{it.icon}</span>{it.label}
                </NavLink>
              ))}
            </div>
          ))}
        </div>
        <div className="sidebar-foot">Astuce : Ctrl/⌘ K pour tout retrouver vite.</div>
      </aside>
      <main className="main">
        <Topbar onOpenPalette={() => setPaletteOpen(true)} />
        <div className="content"><Outlet /></div>
      </main>
      <Toaster />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}

function Routed() {
  const { user } = useAuth();
  const role = user!.role;
  const home = role === "ENSEIGNANT" ? "/my-timetable" : "/";
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          {role !== "ENSEIGNANT" && <>
            <Route path="/" element={<Dashboard />} />
            <Route path="/teachers" element={<TeachersPage />} />
            <Route path="/rooms" element={<RoomsPage />} />
            <Route path="/subjects" element={<SubjectsPage />} />
            <Route path="/classes" element={<ClassesPage />} />
            <Route path="/timeslots" element={<TimeslotsPage />} />
            <Route path="/lessons" element={<LessonsPage />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/generate" element={<GeneratePage />} />
            <Route path="/timetable" element={<TimetablePage />} />
            <Route path="/progression" element={<ProgressionPage />} />
          </>}
          {role === "ADMIN" && <>
            <Route path="/users" element={<UsersPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </>}
          {role === "ENSEIGNANT" && <>
            <Route path="/my-timetable" element={<MyTimetablePage />} />
            <Route path="/my-availability" element={<MyAvailabilityPage />} />
            <Route path="/my-cahier" element={<MyCahierPage />} />
          </>}
          <Route path="/room-requests" element={<RoomRequestsPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="*" element={<Navigate to={home} replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

function Root() {
  const { user, loading } = useAuth();
  if (loading) return <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "var(--paper)" }}><span className="spinner ink" /></div>;
  if (!user) return <Login />;
  return <Routed />;
}

export default function App() {
  return <AuthProvider><Root /></AuthProvider>;
}
