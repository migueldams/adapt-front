import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, Progression } from "../lib/api";
import { Icon } from "../components/icons";

export function ProgressionPage() {
  const [rows, setRows] = useState<Progression[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { api.get<Progression[]>("/program/progression").then((r) => { setRows(r); setLoading(false); }); }, []);

  const behind = rows.filter((r) => r.behind);

  return (
    <div>
      <div className="crumb">Pédagogie</div>
      <h1>Suivi de progression</h1>
      <p className="page-intro">Avancement réel du programme de chaque cours, d'après le cahier de texte coché par les enseignants. Les cours en retard sont signalés ; le rattrapage peut être activé dans les réglages pour leur accorder une heure de plus à la génération.</p>

      {behind.length > 0 && (
        <div className="card mt" style={{ borderColor: "var(--danger)" }}>
          <div className="card-pad flex between">
            <div className="flex" style={{ gap: 12 }}>
              <span style={{ color: "var(--danger)", fontSize: 22 }}><Icon.warn /></span>
              <div>
                <strong>{behind.length} cours en retard</strong>
                <div className="hint">Envisagez d'activer le rattrapage puis de régénérer.</div>
              </div>
            </div>
            <Link to="/generate" className="btn ghost"><Icon.bolt /> Régénérer</Link>
          </div>
        </div>
      )}

      <div className="card mt">
        {loading ? <div className="empty">Chargement…</div> : rows.length === 0 ? (
          <div className="empty"><h3>Aucun programme saisi</h3><p>Les enseignants n'ont pas encore renseigné de cahier de texte.</p></div>
        ) : (
          <div className="table-wrap">
            <table className="data">
              <thead><tr><th>Classe</th><th>Matière</th><th>Enseignant</th><th>Avancement</th><th style={{ textAlign: "center" }}>État</th></tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.lessonId}>
                    <td><strong>{r.klass}</strong></td>
                    <td><span className="flex"><span style={{ width: 11, height: 11, borderRadius: 3, background: r.color }} />{r.subject}</span></td>
                    <td>{r.teacher}</td>
                    <td style={{ minWidth: 200 }}>
                      <div className="flex" style={{ gap: 10 }}>
                        <div style={{ flex: 1, height: 8, borderRadius: 100, background: "var(--paper-2)", overflow: "hidden" }}>
                          <div style={{ width: `${r.ratio * 100}%`, height: "100%", background: r.behind ? "var(--danger)" : "var(--sage)" }} />
                        </div>
                        <span className="hint" style={{ fontFamily: "var(--mono)" }}>{r.done}/{r.total}</span>
                      </div>
                    </td>
                    <td style={{ textAlign: "center" }}>{r.behind ? <span className="badge danger">En retard</span> : <span className="badge sage">À jour</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
