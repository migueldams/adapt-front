import { useEffect, useState } from "react";
import { api, RoomRequest, Room, Timeslot, Klass, DAYS } from "../lib/api";
import { useAuth } from "../lib/auth";
import { toast, Modal } from "../components/ui";
import { Icon } from "../components/icons";

const STATUS: Record<string, { label: string; cls: string }> = {
  EN_ATTENTE: { label: "En attente", cls: "" },
  APPROUVE: { label: "Approuvée", cls: "sage" },
  REFUSE: { label: "Refusée", cls: "danger" },
};

export function RoomRequestsPage() {
  const { user } = useAuth();
  const isTeacher = user?.role === "ENSEIGNANT";
  const [items, setItems] = useState<RoomRequest[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [slots, setSlots] = useState<Timeslot[]>([]);
  const [classes, setClasses] = useState<Klass[]>([]);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ roomId: "", timeslotId: "", klassId: "", reason: "Travaux pratiques" });

  async function load() {
    try {
      const reqs = await api.get<RoomRequest[]>("/room-requests");
      setItems(reqs);
      if (isTeacher) {
        const [r, s, k] = await Promise.all([api.get<Room[]>("/rooms"), api.get<Timeslot[]>("/timeslots"), api.get<Klass[]>("/classes")]);
        setRooms(r); setSlots(s); setClasses(k);
      }
    } catch (e: any) { toast(e.message, true); }
  }
  useEffect(() => { load(); }, []);

  async function decide(id: string, status: "APPROUVE" | "REFUSE") {
    try { await api.post(`/room-requests/${id}/decision`, { status }); toast(status === "APPROUVE" ? "Demande approuvée." : "Demande refusée."); load(); }
    catch (e: any) { toast(e.message, true); }
  }
  async function submit() {
    if (!form.roomId || !form.timeslotId) { toast("Salle et créneau requis.", true); return; }
    try { await api.post("/room-requests", form); toast("Demande envoyée."); setCreating(false); setForm({ roomId: "", timeslotId: "", klassId: "", reason: "Travaux pratiques" }); load(); }
    catch (e: any) { toast(e.message, true); }
  }
  async function remove(id: string) {
    if (!confirm("Supprimer cette demande ?")) return;
    try { await api.del(`/room-requests/${id}`); load(); } catch (e: any) { toast(e.message, true); }
  }

  const slotLabel = (s?: Timeslot) => (s ? `${DAYS[s.day - 1]} ${s.startTime}` : "—");

  return (
    <div>
      <div className="between">
        <div>
          <div className="crumb">{isTeacher ? "Mon espace" : "Validation"}</div>
          <h1>Demandes de salle</h1>
          <p className="page-intro" style={{ marginBottom: 0 }}>
            {isTeacher ? "Réservez une salle pour vos heures de travaux pratiques. Une demande approuvée bloque la salle lors de la génération."
              : "Approuvez ou refusez les demandes. Les demandes approuvées sont prises en compte à la prochaine génération."}
          </p>
        </div>
        {isTeacher && <button className="btn accent" onClick={() => setCreating(true)}><Icon.plus /> Nouvelle demande</button>}
      </div>

      <div className="card mt">
        {items.length === 0 ? <div className="empty"><h3>Aucune demande</h3></div> : (
          <div className="table-wrap">
            <table className="data">
              <thead><tr>{!isTeacher && <th>Enseignant</th>}<th>Salle</th><th>Créneau</th><th>Classe</th><th>Motif</th><th>Statut</th><th style={{ textAlign: "right" }}>Actions</th></tr></thead>
              <tbody>
                {items.map((r) => (
                  <tr key={r.id}>
                    {!isTeacher && <td><strong>{r.teacher?.name}</strong></td>}
                    <td>{r.room?.name}</td>
                    <td style={{ fontFamily: "var(--mono)", fontSize: 13 }}>{slotLabel(r.timeslot)}</td>
                    <td>{r.klass?.name ?? "—"}</td>
                    <td className="hint">{r.reason}</td>
                    <td><span className={"badge " + STATUS[r.status].cls}>{STATUS[r.status].label}</span></td>
                    <td>
                      <div className="row-actions">
                        {!isTeacher && r.status === "EN_ATTENTE" && (
                          <>
                            <button className="btn sm accent" onClick={() => decide(r.id, "APPROUVE")}><Icon.check /> Approuver</button>
                            <button className="btn sm ghost" onClick={() => decide(r.id, "REFUSE")}>Refuser</button>
                          </>
                        )}
                        <button className="icon-btn danger" onClick={() => remove(r.id)}><Icon.trash /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {creating && (
        <Modal title="Nouvelle demande de salle" onClose={() => setCreating(false)}
          footer={<><button className="btn ghost" onClick={() => setCreating(false)}>Annuler</button><button className="btn accent" onClick={submit}>Envoyer</button></>}>
          <div className="field"><label>Salle</label>
            <select className="select" value={form.roomId} onChange={(e) => setForm({ ...form, roomId: e.target.value })}>
              <option value="">— Choisir —</option>
              {rooms.map((r) => <option key={r.id} value={r.id}>{r.name} ({r.type}, {r.capacity} pl.)</option>)}
            </select>
          </div>
          <div className="field"><label>Créneau</label>
            <select className="select" value={form.timeslotId} onChange={(e) => setForm({ ...form, timeslotId: e.target.value })}>
              <option value="">— Choisir —</option>
              {slots.map((s) => <option key={s.id} value={s.id}>{DAYS[s.day - 1]} · {s.startTime}–{s.endTime}</option>)}
            </select>
          </div>
          <div className="field"><label>Classe concernée (option)</label>
            <select className="select" value={form.klassId} onChange={(e) => setForm({ ...form, klassId: e.target.value })}>
              <option value="">— Aucune —</option>
              {classes.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
            </select>
          </div>
          <div className="field"><label>Motif</label><input className="input" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></div>
        </Modal>
      )}
    </div>
  );
}
