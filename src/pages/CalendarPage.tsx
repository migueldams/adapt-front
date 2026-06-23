import { ResourcePage } from "../components/ResourcePage";
import { CalendarEvent } from "../lib/api";

const TYPE_LABELS: Record<string, string> = { TRIMESTRE: "Trimestre", FERIE: "Jour férié", EXAMEN: "Examen", EVENEMENT: "Événement" };
const fmt = (d?: string | null) => (d ? new Date(d).toLocaleDateString("fr-FR") : "—");

export function CalendarPage() {
  return (
    <ResourcePage<CalendarEvent>
      title="Calendrier académique"
      intro="Trimestres, jours fériés, périodes d'examens et événements. Sert de cadre à l'année scolaire (adapté au calendrier camerounais)."
      endpoint="/calendar"
      itemLabel="événement"
      columns={[
        { key: "type", label: "Type", render: (e) => <span className={"badge " + (e.type === "FERIE" ? "accent" : e.type === "EXAMEN" ? "danger" : "")}>{TYPE_LABELS[e.type]}</span> },
        { key: "label", label: "Libellé", render: (e) => <strong>{e.label}</strong> },
        { key: "startDate", label: "Début", render: (e) => fmt(e.startDate) },
        { key: "endDate", label: "Fin", render: (e) => fmt(e.endDate) },
      ]}
      fields={[
        { key: "type", label: "Type", type: "select", default: "EVENEMENT", options: Object.entries(TYPE_LABELS).map(([value, label]) => ({ value, label })) },
        { key: "label", label: "Libellé", type: "text", required: true, span2: true },
        { key: "startDate", label: "Date de début", type: "date" },
        { key: "endDate", label: "Date de fin (option)", type: "date" },
      ]}
    />
  );
}
