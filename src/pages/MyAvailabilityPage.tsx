import { useEffect, useMemo, useRef, useState } from "react";
import { api, Timeslot, Settings, DAYS } from "../lib/api";
import { toast } from "../components/ui";
import { Icon } from "../components/icons";

export function MyAvailabilityPage() {
  const [slots, setSlots] = useState<Timeslot[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [allowed, setAllowed] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const drag = useRef<{ active: boolean; mode: "add" | "remove" } | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [s, ids, settings] = await Promise.all([
          api.get<Timeslot[]>("/timeslots"),
          api.get<string[]>("/me/availability"),
          api.get<Settings>("/settings"),
        ]);
        setSlots(s); setSelected(new Set(ids)); setAllowed(settings.allowTeacherAvailabilityEdit);
      } catch (e: any) { toast(e.message, true); }
      finally { setLoading(false); }
    })();
  }, []);

  const orders = useMemo(() => Array.from(new Set(slots.map((s) => s.order))).sort((a, b) => a - b), [slots]);
  const byKey = useMemo(() => { const m = new Map<string, Timeslot>(); for (const s of slots) m.set(`${s.day}-${s.order}`, s); return m; }, [slots]);

  function apply(id: string, mode: "add" | "remove") {
    setSelected((p) => { const n = new Set(p); if (mode === "add") n.add(id); else n.delete(id); return n; });
  }
  function startDrag(id: string) {
    const mode: "add" | "remove" = selected.has(id) ? "remove" : "add";
    drag.current = { active: true, mode };
    apply(id, mode);
  }
  function overCell(id: string) { if (drag.current?.active) apply(id, drag.current.mode); }
  useEffect(() => {
    const stop = () => { if (drag.current) drag.current.active = false; };
    window.addEventListener("mouseup", stop); window.addEventListener("touchend", stop);
    return () => { window.removeEventListener("mouseup", stop); window.removeEventListener("touchend", stop); };
  }, []);

  function selectDay(day: number) {
    const ids = slots.filter((s) => s.day === day).map((s) => s.id);
    const allOn = ids.every((id) => selected.has(id));
    setSelected((p) => { const n = new Set(p); ids.forEach((id) => allOn ? n.delete(id) : n.add(id)); return n; });
  }
  function selectRow(order: number) {
    const ids = slots.filter((s) => s.order === order).map((s) => s.id);
    const allOn = ids.every((id) => selected.has(id));
    setSelected((p) => { const n = new Set(p); ids.forEach((id) => allOn ? n.delete(id) : n.add(id)); return n; });
  }
  function selectAllMornings() {
    const ids = slots.filter((s) => s.period === "MATIN").map((s) => s.id);
    setSelected((p) => new Set([...p, ...ids]));
  }
  function clearAll() { setSelected(new Set()); }

  async function save() {
    setSaving(true);
    try { await api.put("/me/availability", { timeslotIds: Array.from(selected) }); toast("Disponibilités enregistrées."); }
    catch (e: any) { toast(e.message, true); }
    finally { setSaving(false); }
  }

  if (loading) return <div className="empty">Chargement…</div>;

  return (
    <div>
      <div className="crumb">Mon espace</div>
      <h1>Mes disponibilités</h1>
      <p className="page-intro">Indiquez les créneaux où vous êtes présent. Cliquez-glissez pour sélectionner d'un trait, ou utilisez les en-têtes pour basculer un jour ou une plage entière. Sans aucune sélection, vous êtes considéré disponible partout.</p>

      {!allowed && (
        <div className="card mt" style={{ borderColor: "var(--plum)" }}>
          <div className="card-pad flex" style={{ gap: 12 }}>
            <span style={{ color: "var(--plum-d)" }}><Icon.warn /></span>
            <span>La saisie est actuellement désactivée par l'administration. Vos choix ne pourront pas être enregistrés.</span>
          </div>
        </div>
      )}

      <div className="card card-pad mt" style={{ display: "inline-block", maxWidth: "100%" }}>
        <div className="av-grid"
          style={{ gridTemplateColumns: `80px repeat(${DAYS.length}, minmax(72px, 1fr))`, minWidth: 480 }}
          onMouseLeave={() => { if (drag.current) drag.current.active = false; }}>
          <div />
          {DAYS.map((d, i) => (
            <div key={d} className="av-head av-row-action" title="Basculer toute la journée" onClick={() => selectDay(i + 1)}>{d.slice(0, 3)}</div>
          ))}
          {orders.map((o) => {
            const first = byKey.get(`1-${o}`);
            return (
              <div key={o} style={{ display: "contents" }}>
                <div className="av-head av-row-action" title="Basculer toute la ligne" onClick={() => selectRow(o)}
                  style={{ fontFamily: "var(--mono)", fontSize: 10.5, alignSelf: "center" }}>
                  {first ? first.startTime : `#${o}`}
                </div>
                {DAYS.map((_, i) => {
                  const slot = byKey.get(`${i + 1}-${o}`);
                  if (!slot) return <div key={i} />;
                  const on = selected.has(slot.id);
                  return (
                    <div key={i} className={"av-cell" + (on ? " on" : "")}
                      onMouseDown={() => allowed && startDrag(slot.id)}
                      onMouseEnter={() => allowed && overCell(slot.id)}
                      style={{ cursor: allowed ? "pointer" : "not-allowed" }}>
                      {on ? "✓" : ""}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      <div className="btn-row mt">
        <button className="btn accent" onClick={save} disabled={saving || !allowed}><Icon.check /> {saving ? "Enregistrement…" : "Enregistrer"}</button>
        <button className="btn ghost" onClick={selectAllMornings} disabled={!allowed}>Sélectionner les matins</button>
        <button className="btn ghost" onClick={clearAll} disabled={!allowed}>Tout effacer</button>
      </div>
      <p className="hint mt-sm">{selected.size} créneau{selected.size > 1 ? "x" : ""} sélectionné{selected.size > 1 ? "s" : ""}.</p>
    </div>
  );
}
