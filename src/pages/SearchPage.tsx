import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api, DAYS } from "../lib/api";
import { Icon } from "../components/icons";

interface Hit { day: number; order: number; dayLabel: string; startTime: string; endTime: string; klass: string; subject: string; color: string; teacher: string; room: string; }

export function SearchPage() {
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const [hits, setHits] = useState<Hit[]>([]);
  const [searched, setSearched] = useState(false);

  async function run(query: string) {
    setParams(query ? { q: query } : {});
    if (!query.trim()) { setHits([]); setSearched(false); return; }
    const r = await api.get<Hit[]>(`/search?q=${encodeURIComponent(query)}`);
    setHits(r); setSearched(true);
  }
  useEffect(() => { if (params.get("q")) run(params.get("q")!); /* eslint-disable-next-line */ }, []);

  return (
    <div>
      <div className="crumb">Recherche</div>
      <h1>Quel cours, où et quand ?</h1>
      <p className="page-intro">Cherchez par matière, enseignant, classe ou salle pour savoir quand et où se déroule un cours.</p>

      <div className="flex" style={{ gap: 10, maxWidth: 560 }}>
        <div className="grow" style={{ position: "relative" }}>
          <span style={{ position: "absolute", left: 12, top: 11, color: "var(--muted)" }}><Icon.grid /></span>
          <input className="input" style={{ paddingLeft: 36 }} value={q} autoFocus placeholder="Ex. Mathématiques, M. Abena, Tle D, Salle Info…"
            onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && run(q)} />
        </div>
        <button className="btn accent" onClick={() => run(q)}>Rechercher</button>
      </div>

      {searched && (
        <div className="card mt">
          {hits.length === 0 ? <div className="empty"><p>Aucun résultat. Vérifiez qu'un emploi du temps a été généré.</p></div> : (
            <div className="table-wrap">
              <table className="data">
                <thead><tr><th>Jour</th><th>Heure</th><th>Classe</th><th>Matière</th><th>Enseignant</th><th>Salle</th></tr></thead>
                <tbody>
                  {hits.map((h, i) => (
                    <tr key={i}>
                      <td><strong>{h.dayLabel ?? DAYS[h.day - 1]}</strong></td>
                      <td style={{ fontFamily: "var(--mono)", fontSize: 13 }}>{h.startTime}–{h.endTime}</td>
                      <td>{h.klass}</td>
                      <td><span className="flex"><span style={{ width: 11, height: 11, borderRadius: 3, background: h.color }} />{h.subject}</span></td>
                      <td>{h.teacher}</td>
                      <td>{h.room}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
