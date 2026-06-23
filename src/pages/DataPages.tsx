import { ResourcePage } from "../components/ResourcePage";
import { Subject, Room, Klass, Timeslot, ROOM_TYPES, DAYS, setUnauthorizedHandler } from "../lib/api";

export function SubjectsPage() {
  return (
    <ResourcePage<Subject>
      title="Matières"
      intro="Les matières à placer, leur volume étant défini dans les cours. La charge cognitive guide le placement (matières exigeantes le matin)."
      endpoint="/subjects"
      itemLabel="matière"
      columns={[
        { key: "color", label: "", render: (s) => <span style={{ display: "inline-block", width: 16, height: 16, borderRadius: 5, background: s.color, border: "1px solid rgba(0,0,0,.1)" }} /> },
        { key: "name", label: "Nom", render: (s) => <strong>{s.name}</strong> },
        { key: "code", label: "Code" },
        { key: "cognitiveLoad", label: "Charge", align: "center", render: (s) => "★".repeat(s.cognitiveLoad) },
        { key: "requiresRoomType", label: "Salle requise", render: (s) => s.requiresRoomType || "Ordinaire" },
      ]}
      fields={[
        { key: "name", label: "Nom", type: "text", required: true },
        { key: "code", label: "Code", type: "text" },
        { key: "color", label: "Couleur (grille)", type: "color", default: "#7FB3D5" },
        { key: "cognitiveLoad", label: "Charge cognitive (1–5)", type: "number", default: 3, hint: "5 = très exigeante" },
        { key: "requiresRoomType", label: "Type de salle requis", type: "select", nullableSelect: true, options: ROOM_TYPES.map((t) => ({ value: t, label: t })), hint: "Vide = salle ordinaire" },
      ]}
    />
  );
}

export function RoomsPage() {
  return (
    <ResourcePage<Room>
      title="Salles & ressources"
      intro="Les lieux disponibles. La capacité et le type conditionnent où un cours peut être placé."
      endpoint="/rooms"
      itemLabel="salle"
      columns={[
        { key: "name", label: "Nom", render: (r) => <strong>{r.name}</strong> },
        { key: "capacity", label: "Capacité", align: "center" },
        { key: "type", label: "Type", render: (r) => <span className="badge">{r.type}</span> },
      ]}
      fields={[
        { key: "name", label: "Nom", type: "text", required: true },
        { key: "capacity", label: "Capacité", type: "number", default: 40 },
        { key: "type", label: "Type", type: "select", default: "ORDINAIRE", options: ROOM_TYPES.map((t) => ({ value: t, label: t })) },
      ]}
    />
  );
}

export function ClassesPage() {
  return (
    <ResourcePage<Klass>
      title="Classes / promotions"
      intro="Les groupes d'apprenants. L'effectif détermine quelles salles peuvent les accueillir."
      endpoint="/classes"
      itemLabel="classe"
      columns={[
        { key: "name", label: "Nom", render: (c) => <strong>{c.name}</strong> },
        { key: "level", label: "Niveau" },
        { key: "size", label: "Effectif", align: "center" },
      ]}
      fields={[
        { key: "name", label: "Nom", type: "text", required: true },
        { key: "level", label: "Niveau", type: "text", hint: "ex. 6e, Tle, L1" },
        { key: "size", label: "Effectif", type: "number", default: 40 },
      ]}
    />
  );
}

import { useEffect, useMemo, useState } from "react";
import { api} from "../lib/api";
import { toast } from "../components/ui";
import { Icon } from "../components/icons";

export function TimeslotsPage() {
  const [slots, setSlots] = useState<Timeslot[]>([]);
  const [loading, setLoading] = useState(true);
  const [isActive, setIsActive] = useState(false);
  

  async function load() {
    try {
      const data = await api.get<Timeslot[]>("/timeslots");
      setSlots(data);
    } catch (e: any) {
      toast(e.message, true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const orders = useMemo(
    () =>
      Array.from(new Set(slots.map((s) => s.order))).sort(
        (a, b) => a - b
      ),
    [slots]
  );

  const byKey = useMemo(() => {
    const m = new Map<string, Timeslot>();

    for (const s of slots) {
      m.set(`${s.day}-${s.order}`, s);
    }

    return m;
  }, [slots]);

  async function removeSlot(id: string) {
    if (!confirm("Supprimer ce créneau ?")) return;

    try {
      await api.del(`/timeslots/${id}`);
      toast("Créneau supprimé");
      load();
      setIsActive(false);
    } catch (e: any) {
      toast(e.message, true);
    }
  }

  async function createSlot(day: number, order: number) {
    try {
      await api.post("/timeslots", {
        day,
        order,
        startTime: "07:30",
        endTime: "08:30",
        period: "MATIN",
      });

      toast("Créneau créé");
      load();
      setIsActive(true);
    } catch (e: any) {
      toast(e.message, true);
    }
  }

  if (loading) {
    return <div className="empty">Chargement…</div>;
  }

  return (
    <div>
      <div className="crumb">Administration</div>

      <h1>Créneaux horaires</h1>

      <p className="page-intro">
        Organisez la semaine sous forme de grille.
        Cliquez sur une case vide pour créer un créneau.
      </p>

      <div className="card card-pad mt">
        <div
          className="av-grid"
          style={{
            gridTemplateColumns: `120px repeat(${DAYS.length}, minmax(120px,1fr))`,
          }}
        >
          <div />

          {DAYS.map((day) => (
            <div key={day} className="av-head">
              {day}
            </div>
          ))}

          {orders.map((order) => (
            <div key={order} style={{ display: "contents" }}>
              <div className="av-head">
                Rang {order}
              </div>

              {DAYS.map((_, dayIndex) => {
                const slot = byKey.get(
                  `${dayIndex + 1}-${order}`
                );

                if (!slot) {
                  return (
                    <div
                      key={dayIndex}
                      className="av-cell"
                      onClick={() =>
                        createSlot(dayIndex + 1, order)
                      }
                      style={{
                        cursor: "pointer",
                        opacity: 0.6,
                      }}
                    >
                      <Icon.plus />
                    </div>
                  );
                }

                return (
                  <div
                    key={slot.id}
                    className={
                      "av-cell timeslot-cell " +
                      (slot.period === "MATIN"
                        ? "morning"
                        : "afternoon") 
                    }
                  >
                    <div
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                      }}
                    >
                      {slot.startTime}
                    </div>

                    <div
                      style={{
                        fontSize: 11,
                      }}
                    >
                      {slot.endTime}
                    </div>

                    <div
                      className="badge"
                      style={{
                        marginTop: 4,
                      }}
                    >
                      {slot.period}
                    </div>

                    <button
                      className="icon-btn"
                      onClick={() =>
                        removeSlot(slot.id)
                      }
                    >
                      <Icon.trash />
                    </button>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
