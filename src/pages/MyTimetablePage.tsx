import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, RunSummary } from "../lib/api";
import { useAuth } from "../lib/auth";
import { TimetableGrid, GridSession } from "../components/TimetableGrid";
import { Icon } from "../components/icons";
import { toast } from "../components/ui";

export function MyTimetablePage() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<GridSession[]>([]);
  const [run, setRun] = useState<RunSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<{ run: RunSummary | null; sessions: any[] }>("/me/timetable").then((d) => {
      setRun(d.run);
      setSessions(d.sessions.map((s) => ({ day: s.day, order: s.order, startTime: s.startTime, endTime: s.endTime, period: s.period, subject: s.subject, color: s.color, line2: s.klass, line3: s.room })));
      setLoading(false);
    });
  }, []);

  async function pdf() {
    if (!user?.teacherId) return;
    try { await api.downloadPdf(`/export/pdf?scope=teacher&id=${user.teacherId}`, "mon-emploi-du-temps.pdf"); }
    catch (e: any) { toast(e.message, true); }
  }

  if (loading) return <div className="empty">Chargement…</div>;

  return (
    <div>
      <div className="between no-print">
        <div>
          <div className="crumb">Mon espace</div>
          <h1>Mon emploi du temps</h1>
        </div>
        {sessions.length > 0 && <button className="btn ghost" onClick={pdf}><Icon.download /> PDF</button>}
      </div>
      {!run || sessions.length === 0 ? (
        <div className="empty" style={{ marginTop: 30 }}>
          <h3>Aucun emploi du temps</h3>
          <p>Aucune génération ne vous concerne pour l'instant.</p>
          <Link to="/my-cahier" className="btn ghost mt-sm"><Icon.subject /> Mon cahier de texte</Link>
        </div>
      ) : (
        <div className="mt"><TimetableGrid sessions={sessions} /></div>
      )}
    </div>
  );
}
