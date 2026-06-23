import { useEffect, useState, ReactNode } from "react";
import { Link } from "react-router-dom";
import { api, RunSummary } from "../lib/api";
import { Icon } from "../components/icons";

interface Counts { teachers: number; subjects: number; rooms: number; classes: number; timeslots: number; lessons: number; }
interface MissingTeacher { id: string; name: string; }

export function Dashboard() {
  const [c, setC] = useState<Counts | null>(null);
  const [run, setRun] = useState<RunSummary | null>(null);
  const [missing, setMissing] = useState<MissingTeacher[]>([]);

  useEffect(() => {
    Promise.all([
      api.get<any[]>("/teachers"), api.get<any[]>("/subjects"), api.get<any[]>("/rooms"),
      api.get<any[]>("/classes"), api.get<any[]>("/timeslots"), api.get<any[]>("/lessons"),
    ]).then(([t, s, r, k, ts, l]) =>
      setC({ teachers: t.length, subjects: s.length, rooms: r.length, classes: k.length, timeslots: ts.length, lessons: l.length })
    );
    api.get<RunSummary | null>("/generate/latest").then(setRun);
    api.get<MissingTeacher[]>("/availability/missing-availability").then(setMissing).catch(() => {});
  }, []);

  const checks = c ? [
    { ok: c.timeslots > 0, label: "Définir la grille horaire", to: "/timeslots" },
    { ok: c.classes > 0, label: "Saisir les classes", to: "/classes" },
    { ok: c.rooms > 0, label: "Lister les salles", to: "/rooms" },
    { ok: c.subjects > 0, label: "Renseigner les matières", to: "/subjects" },
    { ok: c.teachers > 0, label: "Ajouter les enseignants", to: "/teachers" },
    { ok: c.lessons > 0, label: "Paramétrer les cours", to: "/lessons" },
  ] : [];
  const ready = checks.every((x) => x.ok);
  const empty = c && (c.teachers + c.classes + c.lessons === 0);

  return (
    <div>
      <div className="crumb">Vue d'ensemble</div>
      <h1>Tableau de bord</h1>
      <p className="page-intro">Préparez les données, lancez une génération, partagez les emplois du temps. Ctrl/⌘ K ouvre la palette pour naviguer ou retrouver un cours instantanément.</p>

      {empty ? <Onboarding /> : (
        <>
          <div className="stat-grid mt">
            <Stat label="Enseignants" value={c?.teachers} icon={<Icon.teacher />} />
            <Stat label="Classes" value={c?.classes} icon={<Icon.klass />} />
            <Stat label="Matières" value={c?.subjects} icon={<Icon.subject />} />
            <Stat label="Salles" value={c?.rooms} icon={<Icon.room />} />
            <Stat label="Créneaux" value={c?.timeslots} icon={<Icon.clock />} />
            <Stat label="Cours" value={c?.lessons} icon={<Icon.grid />} />
          </div>

          <div className="mt" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
            <div className="card">
              <div className="card-head"><h3>Préparation</h3>{ready && <span className="badge sage"><span className="dot" /> Prêt</span>}</div>
              <div className="card-pad" style={{ display: "grid", gap: 9 }}>
                {checks.map((ch) => (
                  <Link to={ch.to} key={ch.label} className="flex between" style={{ padding: "4px 0" }}>
                    <span className="flex">
                      <span style={{ width: 22, height: 22, borderRadius: 6, display: "grid", placeItems: "center", background: ch.ok ? "var(--sage-tint)" : "var(--paper-2)", color: ch.ok ? "var(--sage)" : "var(--muted)" }}>
                        {ch.ok ? <Icon.check /> : "·"}
                      </span>
                      {ch.label}
                    </span>
                    <span className="hint">{ch.ok ? "Fait" : "À faire →"}</span>
                  </Link>
                ))}
              </div>
            </div>

            <div className="card">
              <div className="card-head"><h3>Dernière génération</h3></div>
              <div className="card-pad">
                {!run ? (
                  <div className="empty" style={{ padding: "20px 0" }}>
                    <p>Aucune génération encore. Lancez la première.</p>
                    <Link to="/generate" className="btn accent"><Icon.bolt /> Générer</Link>
                  </div>
                ) : (
                  <>
                    <div className="flex between">
                      <span className={"badge " + (run.status === "OK" ? "sage" : run.status === "PARTIEL" ? "accent" : "danger")}>
                        <span className="dot" /> {run.status}
                      </span>
                      <span className="hint">{new Date(run.createdAt).toLocaleString("fr-FR")}</span>
                    </div>
                    <div className="stat-grid mt-sm" style={{ gridTemplateColumns: "1fr 1fr" }}>
                      <div><div className="hint">Séances placées</div><div style={{ fontFamily: "var(--mono)", fontSize: 22, fontWeight: 700, color: "var(--slate)" }}>{run.placed}/{run.total}</div></div>
                      <div><div className="hint">Trous</div><div style={{ fontFamily: "var(--mono)", fontSize: 22, fontWeight: 700, color: "var(--slate)" }}>{run.gaps}</div></div>
                    </div>
                    <Link to="/timetable" className="btn ghost mt" style={{ width: "100%", justifyContent: "center" }}><Icon.grid /> Voir l'emploi du temps</Link>
                  </>
                )}
              </div>
            </div>
          </div>

          {missing.length > 0 && (
            <div className="card mt">
              <div className="card-head"><h3>Disponibilités non saisies</h3><span className="badge chalk">{missing.length}</span></div>
              <div className="card-pad">
                <p className="hint" style={{ marginTop: 0 }}>Ces enseignants n'ont pas déclaré de créneaux. Ils seront considérés <strong>disponibles partout</strong> à la prochaine génération.</p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {missing.map((m) => <span key={m.id} className="badge">{m.name}</span>)}
                </div>
              </div>
            </div>
          )}

          <div className="card mt" style={{ background: "var(--slate)", border: "none" }}>
            <div className="card-pad between" style={{ color: "#fff" }}>
              <div>
                <h3 style={{ color: "#fff", fontSize: 18 }}>Générer les emplois du temps</h3>
                <p style={{ color: "rgba(255,255,255,.7)", margin: "4px 0 0", fontSize: 13.5 }}>
                  {ready ? "Tout est prêt. Lancez le moteur." : "Complétez d'abord les étapes ci-dessus."}
                </p>
              </div>
              <Link to="/generate" className="btn accent" style={{ pointerEvents: ready ? "auto" : "none", opacity: ready ? 1 : .5 }}>
                <Icon.bolt /> Lancer
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function Onboarding() {
  const steps = [
    { n: "01", title: "Saisir les données de base", text: "Grille horaire, classes, salles, matières, enseignants, cours.", to: "/timeslots" },
    { n: "02", title: "Recueillir les disponibilités", text: "Soit les enseignants se connectent et saisissent eux-mêmes, soit vous le faites pour eux.", to: "/teachers" },
    { n: "03", title: "Générer puis partager", text: "Lancez la génération, exportez en PDF pour les classes et les enseignants.", to: "/generate" },
  ];
  return (
    <div className="card mt">
      <div className="card-pad">
        <h2 style={{ fontFamily: "var(--serif)", fontStyle: "italic", fontWeight: 500, fontSize: 24, color: "var(--slate)" }}>Démarrons ensemble</h2>
        <p className="hint" style={{ maxWidth: 560 }}>Trois étapes pour produire votre premier emploi du temps. Vous pouvez aussi exécuter la commande <code style={{ background: "var(--paper-2)", padding: "1px 6px", borderRadius: 4, fontSize: 12.5 }}>npm run seed</code> dans le backend pour charger un exemple complet.</p>
        <div className="mt" style={{ display: "grid", gap: 12 }}>
          {steps.map((s) => (
            <Link to={s.to} key={s.n} className="flex" style={{ padding: 16, border: "1px solid var(--line)", borderRadius: 10, gap: 18, transition: "border-color .15s" }}>
              <span style={{ fontFamily: "var(--mono)", fontSize: 22, color: "var(--plum)", fontWeight: 700, minWidth: 38 }}>{s.n}</span>
              <div>
                <div style={{ fontWeight: 600, color: "var(--slate)", fontSize: 15 }}>{s.title}</div>
                <div className="hint">{s.text}</div>
              </div>
              <span style={{ marginLeft: "auto", color: "var(--plum)" }}>→</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, icon }: { label: string; value?: number; icon: ReactNode }) {
  return (
    <div className="stat">
      <div className="flex between"><span className="label">{label}</span><span style={{ color: "var(--muted)" }}>{icon}</span></div>
      <div className="value"><span className="num">{value ?? "—"}</span></div>
    </div>
  );
}
