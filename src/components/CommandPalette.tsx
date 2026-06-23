import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Icon } from "./icons";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";

interface Cmd { id: string; label: string; section: string; icon: JSX.Element; action: () => void; meta?: string; }

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const [q, setQ] = useState("");
  const [searchHits, setSearchHits] = useState<any[]>([]);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) { setQ(""); setActive(0); setSearchHits([]); setTimeout(() => inputRef.current?.focus(), 30); }
  }, [open]);

  // Recherche dans l'EDT quand q n'est pas vide.
  useEffect(() => {
    if (!q.trim()) { setSearchHits([]); return; }
    const id = setTimeout(async () => {
      try { setSearchHits(await api.get<any[]>(`/search?q=${encodeURIComponent(q)}`)); }
      catch { /* silencieux */ }
    }, 180);
    return () => clearTimeout(id);
  }, [q]);

  const staticCmds = useMemo<Cmd[]>(() => {
    if (!user) return [];
    const go = (path: string) => () => { nav(path); onClose(); };
    const all: Cmd[] = [];
    if (user.role !== "ENSEIGNANT") {
      all.push({ id: "home", label: "Tableau de bord", section: "Aller à", icon: <Icon.dash />, action: go("/") });
      all.push({ id: "teachers", label: "Enseignants", section: "Aller à", icon: <Icon.teacher />, action: go("/teachers") });
      all.push({ id: "classes", label: "Classes", section: "Aller à", icon: <Icon.klass />, action: go("/classes") });
      all.push({ id: "rooms", label: "Salles", section: "Aller à", icon: <Icon.room />, action: go("/rooms") });
      all.push({ id: "subjects", label: "Matières", section: "Aller à", icon: <Icon.subject />, action: go("/subjects") });
      all.push({ id: "lessons", label: "Cours", section: "Aller à", icon: <Icon.link />, action: go("/lessons") });
      all.push({ id: "timeslots", label: "Créneaux", section: "Aller à", icon: <Icon.clock />, action: go("/timeslots") });
      all.push({ id: "calendar", label: "Calendrier académique", section: "Aller à", icon: <Icon.cal />, action: go("/calendar") });
      all.push({ id: "generate", label: "Générer un emploi du temps", section: "Actions", icon: <Icon.bolt />, action: go("/generate") });
      all.push({ id: "timetable", label: "Voir les emplois du temps", section: "Aller à", icon: <Icon.grid />, action: go("/timetable") });
      all.push({ id: "progression", label: "Suivi pédagogique", section: "Aller à", icon: <Icon.chart />, action: go("/progression") });
    }
    if (user.role === "ENSEIGNANT") {
      all.push({ id: "mtt", label: "Mon emploi du temps", section: "Aller à", icon: <Icon.grid />, action: go("/my-timetable") });
      all.push({ id: "mav", label: "Mes disponibilités", section: "Aller à", icon: <Icon.clock />, action: go("/my-availability") });
      all.push({ id: "mca", label: "Cahier de texte", section: "Aller à", icon: <Icon.subject />, action: go("/my-cahier") });
    }
    all.push({ id: "rr", label: "Demandes de salle", section: "Aller à", icon: <Icon.room />, action: go("/room-requests") });
    if (user.role === "ADMIN") {
      all.push({ id: "users", label: "Utilisateurs", section: "Administration", icon: <Icon.users />, action: go("/users") });
      all.push({ id: "settings", label: "Réglages du moteur", section: "Administration", icon: <Icon.gear />, action: go("/settings") });
    }
    all.push({ id: "logout", label: "Se déconnecter", section: "Compte", icon: <Icon.logout />, action: () => { logout(); onClose(); } });
    return all;
  }, [user, nav, onClose, logout]);

  const filtered = useMemo(() => {
    if (!q.trim()) return staticCmds;
    const needle = q.toLowerCase();
    return staticCmds.filter((c) => c.label.toLowerCase().includes(needle));
  }, [q, staticCmds]);

  const items: (Cmd | { id: string; hit: any })[] = useMemo(() => {
    const out: any[] = [...filtered];
    for (const h of searchHits.slice(0, 8)) out.push({ id: `hit-${h.day}-${h.order}-${h.klass}-${h.subject}`, hit: h });
    return out;
  }, [filtered, searchHits]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") { e.preventDefault(); onClose(); }
      else if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, items.length - 1)); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
      else if (e.key === "Enter") {
        const it: any = items[active];
        if (!it) return;
        e.preventDefault();
        if (it.action) it.action();
        else if (it.hit) { nav("/timetable"); onClose(); }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, items, active, nav, onClose]);

  if (!open) return null;

  // Regroupement par section.
  const grouped = new Map<string, Cmd[]>();
  for (const it of items) if ((it as Cmd).action) {
    const c = it as Cmd;
    if (!grouped.has(c.section)) grouped.set(c.section, []);
    grouped.get(c.section)!.push(c);
  }
  let idx = -1;

  return (
    <div className="cmd-backdrop" onMouseDown={onClose}>
      <div className="cmd-panel" onMouseDown={(e) => e.stopPropagation()}>
        <input ref={inputRef} className="cmd-input" placeholder="Aller à, ou chercher un cours, un prof, une classe…"
          value={q} onChange={(e) => { setQ(e.target.value); setActive(0); }} />
        <div className="cmd-results">
          {grouped.size === 0 && searchHits.length === 0 && (
            <div className="empty" style={{ padding: "30px 16px", fontSize: 13 }}>Aucun résultat.</div>
          )}
          {Array.from(grouped.entries()).map(([section, cmds]) => (
            <div key={section}>
              <div className="cmd-section">{section}</div>
              {cmds.map((c) => { idx++; const isActive = idx === active; return (
                <div key={c.id} className={"cmd-item" + (isActive ? " active" : "")} onClick={() => c.action()}
                  onMouseEnter={() => setActive(idx)}>
                  <span className="ic">{c.icon}</span><span>{c.label}</span>
                </div>
              ); })}
            </div>
          ))}
          {searchHits.length > 0 && (
            <div>
              <div className="cmd-section">Cours dans l'emploi du temps</div>
              {searchHits.slice(0, 8).map((h, j) => {
                idx++; const isActive = idx === active;
                return (
                  <div key={j} className={"cmd-item" + (isActive ? " active" : "")} onClick={() => { nav("/timetable"); onClose(); }}
                    onMouseEnter={() => setActive(idx)}>
                    <span className="ic"><span style={{ width: 10, height: 10, borderRadius: 3, background: h.color, display: "inline-block" }} /></span>
                    <span><strong>{h.subject}</strong> · {h.klass} · {h.teacher}</span>
                    <span className="meta">{h.dayLabel} {h.startTime}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
