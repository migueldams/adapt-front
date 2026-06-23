import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { Icon } from "../components/icons";
import { toast } from "../components/ui";

interface Relaxation { lessonId: string; label: string; type: string; detail: string; }
interface RunResult {
  runId: string; status: string;
  stats: { placed: number; total: number; gaps: number; morningRatio: number; attempts: number; elapsedMs: number };
  unplaced: { lessonId: string; label: string; reason: string }[];
  relaxations: Relaxation[];
}

interface MissingTeacher { id: string; name: string; type: string; email: string | null; }

export function GeneratePage() {
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<RunResult | null>(null);
  const [degraded, setDegraded] = useState(false);
  const [attempts, setAttempts] = useState(4);
  const [missing, setMissing] = useState<MissingTeacher[]>([]);

  useEffect(() => { api.get<MissingTeacher[]>("/availability/missing-availability").then(setMissing).catch(() => {}); }, []);

  async function run() {
    setRunning(true); setResult(null);
    try {
      const r = await api.post<RunResult>("/generate", { degradedMode: degraded, attempts });
      setResult(r);
      toast(r.status === "OK" ? "Génération réussie." : r.status === "PARTIEL" ? "Génération partielle." : "Génération impossible.", r.status === "ECHEC");
    } catch (e: any) { toast(e.message, true); }
    finally { setRunning(false); }
  }

  return (
    <div>
      <div className="crumb">Moteur</div>
      <h1>Génération d'emplois du temps</h1>
      <p className="page-intro">Le moteur place chaque heure de cours en respectant disponibilité, capacité, type de salle et non-chevauchement, puis optimise le confort (matin pour les matières exigeantes, peu de trous). Plusieurs tentatives avec ordre randomisé augmentent les chances de réussite.</p>

      {missing.length > 0 && (
        <div className="card mt" style={{ borderColor: "var(--chalk)", background: "var(--chalk-tint)" }}>
          <div className="card-pad between">
            <div className="flex" style={{ gap: 12 }}>
              <span style={{ color: "#876C00" }}><Icon.warn /></span>
              <div>
                <strong>{missing.length} enseignant{missing.length > 1 ? "s" : ""} sans disponibilités saisies</strong>
                <div className="hint" style={{ color: "#876C00" }}>
                  Ils seront considérés <strong>disponibles partout</strong> (comportement le plus permissif). Pensez à les relancer pour un EDT réaliste.
                </div>
              </div>
            </div>
            <details><summary style={{ cursor: "pointer", fontSize: 13.5, color: "#876C00", fontWeight: 600 }}>Voir la liste</summary>
              <div style={{ marginTop: 10, fontSize: 13 }}>
                {missing.map((m) => <div key={m.id}>· {m.name}{m.email ? ` (${m.email})` : ""}</div>)}
              </div>
            </details>
          </div>
        </div>
      )}

      <div className="card mt">
        <div className="card-pad">
          <div className="between">
            <div className="flex" style={{ gap: 14 }}>
              <span style={{ width: 44, height: 44, borderRadius: 10, background: "var(--plum-tint)", color: "var(--plum-d)", display: "grid", placeItems: "center", fontSize: 20 }}><Icon.bolt /></span>
              <div>
                <strong style={{ fontSize: 16, color: "var(--slate)" }}>Lancer une génération</strong>
                <div className="hint">À partir du référentiel actuel. Une génération précédente n'est pas écrasée.</div>
              </div>
            </div>
            <button className="btn accent" onClick={run} disabled={running}>
              {running ? <><span className="spinner" /> Calcul…</> : <><Icon.bolt /> Générer</>}
            </button>
          </div>

          <div className="mt" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, paddingTop: 16, borderTop: "1px solid var(--line)" }}>
            <label className="flex between" style={{ cursor: "pointer", padding: "8px 0" }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>Mode dégradé</div>
                <div className="hint">Si une génération stricte échoue, le moteur relâche certaines contraintes par paliers (disponibilité, type de salle, capacité), et indique exactement ce qui a été relâché.</div>
              </div>
              <button type="button" className="switch" aria-pressed={degraded} onClick={() => setDegraded(!degraded)} />
            </label>
            <label className="flex between" style={{ padding: "8px 0" }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: 14 }}>Nombre de tentatives</div>
                <div className="hint">Plus de tentatives = plus de chances d'aboutir sur des cas serrés (chaque tentative explore un ordre différent).</div>
              </div>
              <input className="input" type="number" min={1} max={8} value={attempts} onChange={(e) => setAttempts(Number(e.target.value))} style={{ width: 80 }} />
            </label>
          </div>
        </div>
      </div>

      {result && (
        <div className="mt">
          <div className="flex between">
            <h2 style={{ fontSize: 19 }}>Résultat</h2>
            <span className={"badge " + (result.status === "OK" ? "sage" : result.status === "PARTIEL" ? "accent" : "danger")}>
              <span className="dot" /> {result.status}
            </span>
          </div>

          <div className="stat-grid mt-sm">
            <div className="stat"><span className="label">Séances placées</span><div className="value"><span className="num">{result.stats.placed}</span><span className="unit">/{result.stats.total}</span></div></div>
            <div className="stat"><span className="label">Trous</span><div className="value"><span className="num">{result.stats.gaps}</span></div></div>
            <div className="stat"><span className="label">Matières exigeantes le matin</span><div className="value"><span className="num">{Math.round(result.stats.morningRatio * 100)}</span><span className="unit">%</span></div></div>
            <div className="stat"><span className="label">Tentatives</span><div className="value"><span className="num">{result.stats.attempts}</span><span className="unit"> · {result.stats.elapsedMs} ms</span></div></div>
          </div>

          {result.relaxations.length > 0 && (
            <div className="card mt">
              <div className="card-head"><h3>Contraintes relâchées</h3><span className="badge chalk">{result.relaxations.length}</span></div>
              <div className="card-pad">
                <p className="hint" style={{ marginTop: 0 }}>Le mode dégradé a permis de placer ces cours en assouplissant explicitement une contrainte. Vérifiez chaque cas avant de publier l'emploi du temps.</p>
                {result.relaxations.map((r, i) => (
                  <div className="relax-item" key={i}>
                    <div className="t">{r.label}</div>
                    <div className="r">{r.detail}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.unplaced.length > 0 && (
            <div className="card mt">
              <div className="card-head"><h3>Cours non placés</h3><span className="badge danger">{result.unplaced.length}</span></div>
              <div className="card-pad">
                <p className="hint" style={{ marginTop: 0 }}>Chaque cas est expliqué. Activez le mode dégradé, ajoutez une salle adaptée, ou ajustez la disponibilité.</p>
                {result.unplaced.map((u) => (
                  <div className="unplaced-item" key={u.lessonId}>
                    <div className="t">{u.label}</div>
                    <div className="r">{u.reason}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.stats.placed > 0 && (
            <Link to="/timetable" className="btn accent mt"><Icon.grid /> Voir l'emploi du temps</Link>
          )}
        </div>
      )}
    </div>
  );
}
