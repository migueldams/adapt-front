import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api, Session, RunSummary, DAYS } from "../lib/api";
import { Icon } from "../components/icons";
import { toast } from "../components/ui";

type View = "klass" | "teacher" | "room";

export function TimetablePage() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [run, setRun] = useState<RunSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<View>("klass");
  const [selected, setSelected] = useState<string>("");

  useEffect(() => {
    (async () => {
      try {
        const latest = await api.get<RunSummary | null>("/generate/latest");
        setRun(latest);
        if (latest) setSessions(await api.get<Session[]>(`/generate/${latest.id}/sessions`));
      } catch (e: any) { toast(e.message, true); }
      finally { setLoading(false); }
    })();
  }, []);

  // Entités disponibles selon la vue.
  const entities = useMemo(() => {
    const m = new Map<string, string>();
    for (const s of sessions) {
      if (view === "klass") m.set(s.klassId, s.klass);
      else if (view === "teacher") m.set(s.teacherId, s.teacher);
      else m.set(s.roomId, s.room);
    }
    return Array.from(m, ([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [sessions, view]);

  useEffect(() => { if (entities.length && !entities.find((e) => e.id === selected)) setSelected(entities[0].id); }, [entities, selected]);

  // Créneaux (rangs) ordonnés + horaires.
  const orders = useMemo(() => {
    const m = new Map<number, { startTime: string; endTime: string; period: string }>();
    for (const s of sessions) if (!m.has(s.order)) m.set(s.order, { startTime: s.startTime, endTime: s.endTime, period: s.period });
    return Array.from(m, ([order, t]) => ({ order, ...t })).sort((a, b) => a.order - b.order);
  }, [sessions]);

  const filtered = useMemo(
    () => sessions.filter((s) => (view === "klass" ? s.klassId : view === "teacher" ? s.teacherId : s.roomId) === selected),
    [sessions, view, selected]
  );
  const cellOf = (day: number, order: number) => filtered.find((s) => s.day === day && s.order === order);

  async function exportPdfAll() {
    try { await api.downloadPdf("/export/pdf?scope=all", "emplois-du-temps.pdf"); }
    catch (e: any) { toast(e.message, true); }
  }
  async function exportPdfSelection() {
    const scope = view === "klass" ? "klass" : "teacher";
    const name = entities.find((e) => e.id === selected)?.name ?? "edt";
    try { await api.downloadPdf(`/export/pdf?scope=${scope}&id=${selected}`, `EDT_${name}.pdf`); }
    catch (e: any) { toast(e.message, true); }
  }

  function exportCsv() {
    const head = ["Jour", "Début", "Fin", "Classe", "Matière", "Enseignant", "Salle"];
    const lines = [head.join(",")];
    for (const s of [...filtered].sort((a, b) => a.day - b.day || a.order - b.order))
      lines.push([DAYS[s.day - 1], s.startTime, s.endTime, s.klass, s.subject, s.teacher, s.room].map((x) => `"${x}"`).join(","));
    const blob = new Blob(["\uFEFF" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `EDT_${entities.find((e) => e.id === selected)?.name ?? "export"}.csv`;
    a.click();
  }

  if (loading) return <div className="empty">Chargement…</div>;
  if (!run || sessions.length === 0) return (
    <div className="empty" style={{ marginTop: 40 }}>
      <h3>Aucun emploi du temps</h3>
      <p>Lancez d'abord une génération.</p>
      <Link to="/generate" className="btn accent mt-sm"><Icon.bolt /> Aller à la génération</Link>
    </div>
  );

  const viewLabel = view === "klass" ? "classe" : view === "teacher" ? "enseignant" : "salle";

  return (
    <div>
      <div className="between no-print">
        <div>
          <div className="crumb">Généré le {new Date(run.createdAt).toLocaleDateString("fr-FR")}</div>
          <h1>Emplois du temps</h1>
        </div>
        <div className="btn-row">
          <button className="btn ghost" onClick={exportPdfAll}><Icon.download /> PDF (toutes les classes)</button>
          {(view === "klass" || view === "teacher") && (
            <button className="btn ghost" onClick={exportPdfSelection}><Icon.download /> PDF (sélection)</button>
          )}
          <button className="btn ghost" onClick={exportCsv}><Icon.download /> CSV</button>
          <button className="btn ghost" onClick={() => window.print()}><Icon.print /> Imprimer</button>
        </div>
      </div>

      <div className="between mt no-print" style={{ alignItems: "center" }}>
        <div className="segment">
          <button className={view === "klass" ? "active" : ""} onClick={() => setView("klass")}>Par classe</button>
          <button className={view === "teacher" ? "active" : ""} onClick={() => setView("teacher")}>Par enseignant</button>
          <button className={view === "room" ? "active" : ""} onClick={() => setView("room")}>Par salle</button>
        </div>
        <div className="flex">
          <span className="hint">Afficher la {viewLabel} :</span>
          <select className="select" style={{ width: "auto", minWidth: 160 }} value={selected} onChange={(e) => setSelected(e.target.value)}>
            {entities.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </div>
      </div>

      <div className="mt">
        <h2 style={{ fontSize: 18, marginBottom: 12 }}>{entities.find((e) => e.id === selected)?.name}</h2>
        <div className="tt">
          <div className="tt-grid" style={{ gridTemplateColumns: `92px repeat(${DAYS.length}, 1fr)` }}>
            <div className="tt-corner" />
            {DAYS.map((d) => <div key={d} className="tt-dayhead">{d}</div>)}

            {orders.map((o, idx) => {
              const prev = orders[idx - 1];
              const lunch = prev && prev.period === "MATIN" && o.period === "APRESMIDI";
              return (
                <Row key={o.order} o={o} lunch={!!lunch} view={view} cellOf={cellOf} />
              );
            })}
          </div>
        </div>
        <p className="hint mt-sm no-print">Survolez un cours pour le mettre en évidence. Basculez la vue pour vérifier les enseignants et l'occupation des salles.</p>
      </div>
    </div>
  );
}

function Row({ o, lunch, view, cellOf }: { o: { order: number; startTime: string; endTime: string }; lunch: boolean; view: View; cellOf: (d: number, order: number) => Session | undefined }) {
  return (
    <>
      {lunch && <div className="tt-lunch">Pause déjeuner</div>}
      <div className="tt-time"><span>{o.startTime}</span><span className="sub">{o.endTime}</span></div>
      {DAYS.map((_, i) => {
        const s = cellOf(i + 1, o.order);
        if (!s) return <div key={i} className="tt-cell" />;
        const secondary = view === "klass" ? s.teacher : s.klass;
        const tertiary = view === "room" ? s.teacher : s.room;
        return (
          <div key={i} className="tt-cell">
            <div className="tt-block" style={{ ["--bl" as any]: s.color, ["--bg" as any]: s.color + "22" }}>
              <span className="s">{s.subject}</span>
              <span className="m">{secondary}</span>
              <span className="r">{tertiary}</span>
            </div>
          </div>
        );
      })}
    </>
  );
}
