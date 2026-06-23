import { useEffect, useState } from "react";
import { api, Lesson, ProgramItem } from "../lib/api";
import { toast, Modal } from "../components/ui";
import { Icon } from "../components/icons";

export function MyCahierPage() {
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [lessonId, setLessonId] = useState("");
  const [items, setItems] = useState<ProgramItem[]>([]);
  const [importing, setImporting] = useState(false);
  const [bulk, setBulk] = useState("");
  const [newTitle, setNewTitle] = useState("");

  useEffect(() => {
    api.get<Lesson[]>("/me/lessons").then((l) => { setLessons(l); if (l.length) setLessonId(l[0].id); });
  }, []);
  useEffect(() => { if (lessonId) loadItems(); /* eslint-disable-next-line */ }, [lessonId]);

  async function loadItems() {
    setItems(await api.get<ProgramItem[]>(`/program/lesson/${lessonId}`));
  }
  async function add(title: string) {
    if (!title.trim()) return;
    try { await api.post("/program", { lessonId, title: title.trim() }); setNewTitle(""); loadItems(); }
    catch (e: any) { toast(e.message, true); }
  }
  async function importBulk() {
    const titles = bulk.split("\n").map((t) => t.trim()).filter(Boolean);
    if (!titles.length) return;
    try {
      for (const t of titles) await api.post("/program", { lessonId, title: t });
      toast(`${titles.length} chapitre(s) ajouté(s).`); setBulk(""); setImporting(false); loadItems();
    } catch (e: any) { toast(e.message, true); }
  }
  async function toggle(it: ProgramItem) {
    try { await api.put(`/program/${it.id}`, { done: !it.done }); loadItems(); }
    catch (e: any) { toast(e.message, true); }
  }
  async function remove(id: string) {
    try { await api.del(`/program/${id}`); loadItems(); } catch (e: any) { toast(e.message, true); }
  }

  const done = items.filter((i) => i.done).length;
  const ratio = items.length ? Math.round((done / items.length) * 100) : 0;
  const current = lessons.find((l) => l.id === lessonId);

  return (
    <div>
      <div className="crumb">Mon espace</div>
      <h1>Cahier de texte</h1>
      <p className="page-intro">Saisissez (ou collez) votre programme par chapitre, puis cochez chaque élément à mesure que vous l'avez traité en classe. La progression alimente le suivi pédagogique et l'adaptation des emplois du temps.</p>

      {lessons.length === 0 ? (
        <div className="card"><div className="empty"><h3>Aucun cours</h3><p>Vous n'avez pas encore de cours attribué.</p></div></div>
      ) : (
        <>
          <div className="flex between mt" style={{ alignItems: "center" }}>
            <div className="flex">
              <span className="hint">Cours :</span>
              <select className="select" style={{ width: "auto", minWidth: 220 }} value={lessonId} onChange={(e) => setLessonId(e.target.value)}>
                {lessons.map((l) => <option key={l.id} value={l.id}>{l.klass?.name} · {l.subject?.name}</option>)}
              </select>
            </div>
            <button className="btn ghost" onClick={() => setImporting(true)}><Icon.upload /> Coller un programme</button>
          </div>

          {current && (
            <div className="card mt">
              <div className="card-head">
                <h3>{current.klass?.name} · {current.subject?.name}</h3>
                <span className="badge sage">{done}/{items.length} · {ratio}%</span>
              </div>
              <div className="card-pad">
                <div style={{ height: 8, borderRadius: 100, background: "var(--paper-2)", overflow: "hidden", marginBottom: 16 }}>
                  <div style={{ width: `${ratio}%`, height: "100%", background: "var(--sage)", transition: "width .2s" }} />
                </div>

                {items.length === 0 ? <p className="hint">Aucun chapitre. Ajoutez-en ci-dessous.</p> : (
                  <div style={{ display: "grid", gap: 6 }}>
                    {items.map((it) => (
                      <div key={it.id} className="flex between" style={{ padding: "9px 12px", border: "1px solid var(--line)", borderRadius: 10, background: it.done ? "var(--sage-tint)" : "var(--card)" }}>
                        <label className="flex" style={{ gap: 11, cursor: "pointer" }}>
                          <span onClick={() => toggle(it)} style={{ width: 22, height: 22, borderRadius: 6, border: "2px solid " + (it.done ? "var(--sage)" : "var(--line-strong)"), background: it.done ? "var(--sage)" : "transparent", color: "#fff", display: "grid", placeItems: "center", flex: "none" }}>
                            {it.done && <Icon.check />}
                          </span>
                          <span style={{ textDecoration: it.done ? "line-through" : "none", color: it.done ? "var(--muted)" : "var(--ink)" }}>{it.title}</span>
                        </label>
                        <div className="flex" style={{ gap: 8 }}>
                          {it.doneDate && <span className="hint">{new Date(it.doneDate).toLocaleDateString("fr-FR")}</span>}
                          <button className="icon-btn danger" onClick={() => remove(it.id)}><Icon.trash /></button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex mt" style={{ gap: 8 }}>
                  <input className="input" placeholder="Nouveau chapitre / séance…" value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add(newTitle)} />
                  <button className="btn accent" onClick={() => add(newTitle)}><Icon.plus /> Ajouter</button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {importing && (
        <Modal title="Coller un programme" onClose={() => setImporting(false)}
          footer={<><button className="btn ghost" onClick={() => setImporting(false)}>Annuler</button><button className="btn accent" onClick={importBulk}>Importer</button></>}>
          <p className="hint" style={{ marginTop: 0 }}>Un chapitre par ligne. Ils seront ajoutés dans l'ordre.</p>
          <textarea className="input" rows={8} value={bulk} onChange={(e) => setBulk(e.target.value)}
            placeholder={"Chapitre 1 : ...\nChapitre 2 : ...\nChapitre 3 : ..."} />
        </Modal>
      )}
    </div>
  );
}
