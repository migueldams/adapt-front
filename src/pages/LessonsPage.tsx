import { useEffect, useState } from "react";
import { ResourcePage, ColumnDef, FieldDef } from "../components/ResourcePage";
import { api, Lesson, Klass, Subject, Teacher } from "../lib/api";

export function LessonsPage() {
  const [klasses, setKlasses] = useState<Klass[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get<Klass[]>("/classes"),
      api.get<Subject[]>("/subjects"),
      api.get<Teacher[]>("/teachers"),
    ]).then(([k, s, t]) => {
      setKlasses(k); setSubjects(s); setTeachers(t); setReady(true);
    });
  }, []);

  const columns: ColumnDef<Lesson>[] = [
    { key: "klass", label: "Classe", render: (l) => <strong>{l.klass?.name}</strong> },
    { key: "subject", label: "Matière", render: (l) => (
      <span className="flex">
        <span style={{ width: 11, height: 11, borderRadius: 3, background: l.subject?.color, display: "inline-block" }} />
        {l.subject?.name}
      </span>
    ) },
    { key: "teacher", label: "Enseignant", render: (l) => l.teacher?.name },
    { key: "hoursPerWeek", label: "Heures/sem.", align: "center", render: (l) => <span style={{ fontFamily: "var(--mono)" }}>{l.hoursPerWeek}h</span> },
  ];

  const fields: FieldDef[] = [
    { key: "klassId", label: "Classe", type: "select", required: true, span2: true, options: klasses.map((k) => ({ value: k.id, label: k.name })) },
    { key: "subjectId", label: "Matière", type: "select", required: true, options: subjects.map((s) => ({ value: s.id, label: s.name })) },
    { key: "teacherId", label: "Enseignant", type: "select", required: true, options: teachers.map((t) => ({ value: t.id, label: t.name })) },
    { key: "hoursPerWeek", label: "Heures par semaine", type: "number", default: 2, span2: true },
  ];

  return (
    <ResourcePage<Lesson>
      title="Cours"
      intro="Le cœur du paramétrage : qui enseigne quoi, à quelle classe, et combien d'heures par semaine. C'est ce que le moteur doit placer."
      endpoint="/lessons"
      itemLabel="cours"
      ready={ready}
      columns={columns}
      fields={fields}
    />
  );
}
