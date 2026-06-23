import { useEffect, useState } from "react";
import { api, User, Teacher, Role, ROLE_LABELS } from "../lib/api";
import { Modal, toast } from "../components/ui";
import { Icon } from "../components/icons";

export function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [editing, setEditing] = useState<Partial<User> & { password?: string } | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const [u, t] = await Promise.all([api.get<User[]>("/users"), api.get<Teacher[]>("/teachers")]);
      setUsers(u); setTeachers(t);
    } catch (e: any) { toast(e.message, true); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  async function save() {
    if (!editing?.name || !editing.email) { toast("Nom et email requis.", true); return; }
    if (!editing.id && !editing.password) { toast("Mot de passe requis à la création.", true); return; }
    try {
      const body: any = { name: editing.name, email: editing.email, role: editing.role ?? "ENSEIGNANT", active: editing.active ?? true, teacherId: editing.teacherId || null };
      if (editing.password) body.password = editing.password;
      if (editing.id) await api.put(`/users/${editing.id}`, body);
      else await api.post("/users", body);
      toast(editing.id ? "Modifié." : "Compte créé."); setEditing(null); load();
    } catch (e: any) { toast(e.message, true); }
  }
  async function remove(id: string) {
    if (!confirm("Supprimer ce compte ?")) return;
    try { await api.del(`/users/${id}`); toast("Supprimé."); load(); }
    catch (e: any) { toast(e.message, true); }
  }
  async function toggleActive(u: User) {
    try { await api.put(`/users/${u.id}`, { active: !u.active }); load(); }
    catch (e: any) { toast(e.message, true); }
  }

  return (
    <div>
      <div className="between">
        <div>
          <div className="crumb">Administration</div>
          <h1>Utilisateurs</h1>
          <p className="page-intro" style={{ marginBottom: 0 }}>Créez les comptes et attribuez les rôles. Un compte enseignant se lie à une fiche enseignant pour son espace personnel.</p>
        </div>
        <button className="btn accent" onClick={() => setEditing({ role: "ENSEIGNANT", active: true })}><Icon.plus /> Nouveau compte</button>
      </div>

      <div className="card mt">
        {loading ? <div className="empty">Chargement…</div> : (
          <div className="table-wrap">
            <table className="data">
              <thead><tr><th>Nom</th><th>Email</th><th>Rôle</th><th>Statut</th><th style={{ textAlign: "right" }}>Actions</th></tr></thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td><strong>{u.name}</strong>{u.teacher && <div className="hint">↳ {u.teacher.name}</div>}</td>
                    <td style={{ fontFamily: "var(--mono)", fontSize: 13 }}>{u.email}</td>
                    <td><span className={"badge " + (u.role === "ADMIN" ? "danger" : u.role === "CHARGE" ? "accent" : "")}>{ROLE_LABELS[u.role]}</span></td>
                    <td>
                      <button className={"badge " + (u.active ? "sage" : "")} onClick={() => toggleActive(u)} style={{ border: "none", cursor: "pointer" }}>
                        <span className="dot" /> {u.active ? "Actif" : "Inactif"}
                      </button>
                    </td>
                    <td>
                      <div className="row-actions">
                        <button className="icon-btn" onClick={() => setEditing(u)}><Icon.edit /></button>
                        <button className="icon-btn danger" onClick={() => remove(u.id)}><Icon.trash /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && (
        <Modal title={editing.id ? "Modifier le compte" : "Nouveau compte"} onClose={() => setEditing(null)}
          footer={<><button className="btn ghost" onClick={() => setEditing(null)}>Annuler</button><button className="btn accent" onClick={save}>Enregistrer</button></>}>
          <div className="field"><label>Nom</label><input className="input" value={editing.name ?? ""} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></div>
          <div className="field"><label>Email</label><input className="input" type="email" value={editing.email ?? ""} onChange={(e) => setEditing({ ...editing, email: e.target.value })} /></div>
          <div className="field-row">
            <div className="field"><label>Rôle</label>
              <select className="select" value={editing.role} onChange={(e) => setEditing({ ...editing, role: e.target.value as Role })}>
                {(["ADMIN", "CHARGE", "ENSEIGNANT"] as Role[]).map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
              </select>
            </div>
            <div className="field"><label>{editing.id ? "Nouveau mot de passe" : "Mot de passe"}</label>
              <input className="input" type="password" value={editing.password ?? ""} placeholder={editing.id ? "Laisser vide pour ne pas changer" : ""}
                onChange={(e) => setEditing({ ...editing, password: e.target.value })} />
            </div>
          </div>
          {editing.role === "ENSEIGNANT" && (
            <div className="field"><label>Fiche enseignant liée</label>
              <select className="select" value={editing.teacherId ?? ""} onChange={(e) => setEditing({ ...editing, teacherId: e.target.value || null })}>
                <option value="">— Aucune —</option>
                {teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
              <span className="hint">Permet à l'enseignant de voir son EDT, ses cours et ses disponibilités.</span>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
