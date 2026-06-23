import { useEffect, useMemo, useRef, useState, ChangeEvent } from "react";
import { api, Teacher, Timeslot, DAYS } from "../lib/api";
import { Modal, toast } from "../components/ui";
import { Icon } from "../components/icons";

export function TeachersPage() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [slots, setSlots] = useState<Timeslot[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<Teacher> | null>(null);
  const [availFor, setAvailFor] = useState<Teacher | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function load() {
    setLoading(true);
    try {
      const [t, s] = await Promise.all([api.get<Teacher[]>("/teachers"), api.get<Timeslot[]>("/timeslots")]);
      setTeachers(t); setSlots(s);
    } catch (e: any) { toast(e.message, true); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  async function save() {
    if (!editing?.name) { toast("Le nom est requis.", true); return; }
    try {
      const body = { name: editing.name, type: editing.type ?? "PERMANENT", maxHoursPerWeek: Number(editing.maxHoursPerWeek ?? 24), otherSchools: editing.otherSchools || null };
      if (editing.id) await api.put(`/teachers/${editing.id}`, body);
      else await api.post("/teachers", body);
      toast(editing.id ? "Modifié." : "Ajouté.");
      setEditing(null); load();
    } catch (e: any) { toast(e.message, true); }
  }
  async function remove(id: string) {
    if (!confirm("Supprimer cet enseignant ? Ses cours seront aussi supprimés.")) return;
    try { await api.del(`/teachers/${id}`); toast("Supprimé."); load(); }
    catch (e: any) { toast(e.message, true); }
  }

  async function onImport(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const r: any = await api.upload("/import/teachers", file);
      toast(`${r.created} enseignant(s) importé(s)${r.skipped?.length ? `, ${r.skipped.length} ignoré(s)` : ""}.`);
      load();
    } catch (err: any) { toast(err.message, true); }
    finally { if (fileRef.current) fileRef.current.value = ""; }
  }

  return (
    <div>
      <div className="between">
        <div>
          <h1 style={{ fontSize: 24 }}>Enseignants</h1>
          <p className="page-intro" style={{ marginBottom: 0, marginTop: 6 }}>
            Statut, charge et disponibilités. Pour un vacataire, définissez les créneaux où il est présent — c'est la contrainte clé.
          </p>
        </div>
        <div className="flex">
          <input ref={fileRef} type="file" accept=".csv" hidden onChange={onImport} />
          <button className="btn ghost" onClick={() => fileRef.current?.click()}><Icon.upload /> Importer CSV</button>
          <button className="btn accent" onClick={() => setEditing({ type: "PERMANENT", maxHoursPerWeek: 24 })}><Icon.plus /> Ajouter</button>
        </div>
      </div>

      <div className="card mt">
        {loading ? <div className="empty">Chargement…</div> : teachers.length === 0 ? (
          <div className="empty">
            <h3>Aucun enseignant</h3>
            <p>Ajoutez-en un, ou importez un fichier CSV (colonnes : name, type, maxHoursPerWeek).</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data">
              <thead><tr><th>Nom</th><th>Statut</th><th style={{ textAlign: "center" }}>Charge max</th><th>Disponibilité</th><th style={{ textAlign: "right" }}>Actions</th></tr></thead>
              <tbody>
                {teachers.map((t) => {
                  const av = t.availabilities?.length ?? 0;
                  return (
                    <tr key={t.id}>
                      <td><strong>{t.name}</strong>{t.otherSchools && <div className="hint">{t.otherSchools}</div>}</td>
                      <td><span className={"badge " + (t.type === "VACATAIRE" ? "accent" : "")}>{t.type === "VACATAIRE" ? "Vacataire" : "Permanent"}</span></td>
                      <td style={{ textAlign: "center", fontFamily: "var(--mono)" }}>{t.maxHoursPerWeek}h</td>
                      <td>{av === 0 ? <span className="muted">Disponible partout</span> : <span className="badge sage">{av} créneaux</span>}</td>
                      <td>
                        <div className="row-actions">
                          <button className="btn sm ghost" onClick={() => setAvailFor(t)}><Icon.clock /> Dispo</button>
                          <button className="icon-btn" onClick={() => setEditing(t)}><Icon.edit /></button>
                          <button className="icon-btn danger" onClick={() => remove(t.id)}><Icon.trash /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && (
        <Modal title={editing.id ? "Modifier l'enseignant" : "Nouvel enseignant"} onClose={() => setEditing(null)}
          footer={<><button className="btn ghost" onClick={() => setEditing(null)}>Annuler</button><button className="btn accent" onClick={save}>Enregistrer</button></>}>
          <div className="field"><label>Nom *</label><input className="input" value={editing.name ?? ""} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></div>
          <div className="field-row">
            <div className="field"><label>Statut</label>
              <select className="select" value={editing.type} onChange={(e) => setEditing({ ...editing, type: e.target.value as any })}>
                <option value="PERMANENT">Permanent</option><option value="VACATAIRE">Vacataire</option>
              </select>
            </div>
            <div className="field"><label>Charge max (h/sem.)</label><input className="input" type="number" value={editing.maxHoursPerWeek ?? 24} onChange={(e) => setEditing({ ...editing, maxHoursPerWeek: Number(e.target.value) })} /></div>
          </div>
          <div className="field"><label>Autres établissements</label><input className="input" value={editing.otherSchools ?? ""} onChange={(e) => setEditing({ ...editing, otherSchools: e.target.value })} placeholder="Indicatif (vacataires)" /></div>
        </Modal>
      )}

      {availFor && <AvailabilityEditor teacher={availFor} slots={slots} onClose={() => { setAvailFor(null); load(); }} />}
    </div>
  );
}

function AvailabilityEditor({ teacher, slots, onClose }: { teacher: Teacher; slots: Timeslot[]; onClose: () => void }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    api.get<string[]>(`/availability/${teacher.id}`).then((ids) => { setSelected(new Set(ids)); setLoaded(true); });
  }, [teacher.id]);

  const orders = useMemo(() => Array.from(new Set(slots.map((s) => s.order))).sort((a, b) => a - b), [slots]);
  const byKey = useMemo(() => {
    const m = new Map<string, Timeslot>();
    for (const s of slots) m.set(`${s.day}-${s.order}`, s);
    return m;
  }, [slots]);

  function toggle(id: string) {
    setSelected((prev) => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }
  async function save() {
    try { await api.put(`/availability/${teacher.id}`, { timeslotIds: Array.from(selected) }); toast("Disponibilités enregistrées."); onClose(); }
    catch (e: any) { toast(e.message, true); }
  }

  return (
    <Modal title={`Disponibilités — ${teacher.name}`} onClose={onClose}
      footer={<>
        <button className="btn ghost" onClick={() => setSelected(new Set())}>Tout effacer</button>
        <div className="grow" />
        <button className="btn ghost" onClick={onClose}>Annuler</button>
        <button className="btn accent" onClick={save}>Enregistrer</button>
      </>}>
      <p className="hint" style={{ marginTop: -6 }}>Cliquez les créneaux où l'enseignant est présent. Aucune sélection = disponible partout.</p>
      {!loaded ? <div className="empty">Chargement…</div> : (
        <div className="av-grid" style={{ gridTemplateColumns: `auto repeat(${DAYS.length}, 1fr)` }}>
          <div />
          {DAYS.map((d) => <div key={d} className="av-head">{d.slice(0, 3)}</div>)}
          {orders.map((o) => (
            <FragmentRow key={o} order={o} days={DAYS.length} byKey={byKey} selected={selected} toggle={toggle} />
          ))}
        </div>
      )}
    </Modal>
  );
}

function FragmentRow({ order, days, byKey, selected, toggle }: { order: number; days: number; byKey: Map<string, Timeslot>; selected: Set<string>; toggle: (id: string) => void }) {
  const first = byKey.get(`1-${order}`);
  return (
    <>
      <div className="av-head" style={{ fontFamily: "var(--mono)", fontSize: 10, alignSelf: "center" }}>{first ? first.startTime : `#${order}`}</div>
      {Array.from({ length: days }, (_, i) => {
        const slot = byKey.get(`${i + 1}-${order}`);
        if (!slot) return <div key={i} />;
        const on = selected.has(slot.id);
        return <div key={i} className={"av-cell" + (on ? " on" : "")} onClick={() => toggle(slot.id)}>{on ? "✓" : ""}</div>;
      })}
    </>
  );
}
