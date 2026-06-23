import { useEffect, useState } from "react";
import { api, Settings } from "../lib/api";
import { toast } from "../components/ui";
import { Icon } from "../components/icons";

const TOGGLES: { key: keyof Settings; label: string; hint: string }[] = [
  { key: "enforceMorningForHeavy", label: "Matières exigeantes le matin", hint: "Place de préférence les matières à forte charge cognitive en matinée." },
  { key: "spreadSubjects", label: "Étaler les matières", hint: "Évite plusieurs séances d'une même matière le même jour pour une classe." },
  { key: "compactDays", label: "Journées compactes", hint: "Réduit les trous dans l'emploi du temps des classes." },
  { key: "allowTeacherAvailabilityEdit", label: "Saisie des disponibilités par les enseignants", hint: "Autorise chaque enseignant à déclarer ses créneaux." },
  { key: "allowRoomRequests", label: "Demandes de salle par les enseignants", hint: "Autorise les demandes d'occupation de salle (TP)." },
  { key: "catchUpBehind", label: "Rattrapage des cours en retard", hint: "Ajoute une heure aux cours nettement en retard lors de la génération." },
];

export function SettingsPage() {
  const [s, setS] = useState<Settings | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => { api.get<Settings>("/settings").then(setS); }, []);

  async function save() {
    if (!s) return;
    setSaving(true);
    try { setS(await api.put<Settings>("/settings", s)); toast("Réglages enregistrés."); }
    catch (e: any) { toast(e.message, true); }
    finally { setSaving(false); }
  }

  if (!s) return <div className="empty">Chargement…</div>;

  return (
    <div>
      <div className="crumb">Administration</div>
      <h1>Réglages du moteur</h1>
      <p className="page-intro">Activez ou désactivez les contraintes appliquées lors de la génération, et les droits accordés aux enseignants.</p>

      <div className="card mt">
        <div className="card-pad" style={{ display: "grid", gap: 4 }}>
          {TOGGLES.map((t) => (
            <label key={t.key} className="between" style={{ padding: "13px 0", borderBottom: "1px solid var(--line)", cursor: "pointer" }}>
              <div style={{ paddingRight: 16 }}>
                <div style={{ fontWeight: 600 }}>{t.label}</div>
                <div className="hint">{t.hint}</div>
              </div>
              <Switch on={!!s[t.key]} onChange={(v) => setS({ ...s, [t.key]: v })} />
            </label>
          ))}
          <div className="between" style={{ padding: "16px 0 4px" }}>
            <div style={{ paddingRight: 16 }}>
              <div style={{ fontWeight: 600 }}>Heures max par jour et par classe</div>
              <div className="hint">0 = illimité. Limite le nombre de cours d'une classe sur une journée.</div>
            </div>
            <input className="input" type="number" min={0} style={{ width: 90 }} value={s.maxHoursPerDayPerClass}
              onChange={(e) => setS({ ...s, maxHoursPerDayPerClass: Number(e.target.value) })} />
          </div>
        </div>
      </div>

      <button className="btn accent mt" onClick={save} disabled={saving}><Icon.check /> {saving ? "Enregistrement…" : "Enregistrer les réglages"}</button>
    </div>
  );
}

function Switch({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button onClick={(e) => { e.preventDefault(); onChange(!on); }}
      aria-pressed={on}
      style={{
        width: 46, height: 26, borderRadius: 100, border: "none", flex: "none",
        background: on ? "var(--sage)" : "var(--line-strong)", position: "relative", transition: "background .15s", cursor: "pointer",
      }}>
      <span style={{ position: "absolute", top: 3, left: on ? 23 : 3, width: 20, height: 20, borderRadius: "50%", background: "#fff", transition: "left .15s", boxShadow: "0 1px 3px rgba(0,0,0,.25)" }} />
    </button>
  );
}
