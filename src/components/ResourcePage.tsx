import { ReactNode, useEffect, useState } from "react";
import { api } from "../lib/api";
import { Modal, toast } from "./ui";
import { Icon } from "./icons";

export type FieldType = "text" | "number" | "select" | "textarea" | "color" | "date";
export interface FieldDef {
  key: string;
  label: string;
  type: FieldType;
  options?: { value: string; label: string }[];
  default?: any;
  required?: boolean;
  span2?: boolean;
  hint?: string;
  nullableSelect?: boolean; // valeur vide => null
  coerceNumber?: boolean; // select dont la valeur doit être un entier
}
export interface ColumnDef<T> { key: string; label: string; render?: (item: T) => ReactNode; align?: "right" | "center"; }

interface Props<T> {
  title: string;
  intro?: string;
  endpoint: string;
  columns: ColumnDef<T>[];
  fields: FieldDef[];
  itemLabel?: string; // singulier, ex. "enseignant"
  ready?: boolean; // attendre des dépendances
  extraHeader?: ReactNode;
  onChanged?: () => void;
}

export function ResourcePage<T extends { id: string }>(props: Props<T>) {
  const { title, intro, endpoint, columns, fields, itemLabel = "élément", ready = true, extraHeader } = props;
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<T> | null>(null);
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try { setItems(await api.get<T[]>(endpoint)); }
    catch (e: any) { toast(e.message, true); }
    finally { setLoading(false); }
  }
  useEffect(() => { if (ready) load(); /* eslint-disable-next-line */ }, [ready, endpoint]);

  function openNew() {
    const blank: any = {};
    for (const f of fields) blank[f.key] = f.default ?? (f.type === "number" ? 0 : "");
    setEditing(blank);
  }

  function coerce(form: any) {
    const out: any = {};
    for (const f of fields) {
      let v = form[f.key];
      if (f.type === "number") v = v === "" || v === null ? null : Number(v);
      if (f.type === "select" && f.coerceNumber) v = v === "" || v == null ? null : Number(v);
      if (f.type === "select" && f.nullableSelect && (v === "" || v == null)) v = null;
      out[f.key] = v;
    }
    return out;
  }

  async function save() {
    if (!editing) return;
    for (const f of fields) {
      if (f.required && (editing as any)[f.key] === "" ) { toast(`Champ requis : ${f.label}`, true); return; }
    }
    setSaving(true);
    try {
      const body = coerce(editing);
      if ((editing as any).id) await api.put(`${endpoint}/${(editing as any).id}`, body);
      else await api.post(endpoint, body);
      toast((editing as any).id ? "Modifié." : "Ajouté.");
      setEditing(null);
      await load();
      props.onChanged?.();
    } catch (e: any) { toast(e.message, true); }
    finally { setSaving(false); }
  }

  async function remove(id: string) {
    if (!confirm("Supprimer cet élément ? Cette action est définitive.")) return;
    try { await api.del(`${endpoint}/${id}`); toast("Supprimé."); await load(); props.onChanged?.(); }
    catch (e: any) { toast(e.message, true); }
  }

  return (
    <div>
      <div className="between">
        <div>
          <h1 style={{ fontSize: 24 }}>{title}</h1>
          {intro && <p className="page-intro" style={{ marginBottom: 0, marginTop: 6 }}>{intro}</p>}
        </div>
        <div className="flex">
          {extraHeader}
          <button className="btn accent" onClick={openNew} disabled={!ready}><Icon.plus /> Ajouter</button>
        </div>
      </div>

      <div className="card mt">
        {loading ? (
          <div className="empty">Chargement…</div>
        ) : items.length === 0 ? (
          <div className="empty">
            <h3>Aucun {itemLabel} pour l'instant</h3>
            <p>Ajoutez votre premier {itemLabel} pour commencer.</p>
            <button className="btn accent mt-sm" onClick={openNew}><Icon.plus /> Ajouter un {itemLabel}</button>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  {columns.map((c) => <th key={c.key} style={{ textAlign: c.align }}>{c.label}</th>)}
                  <th style={{ textAlign: "right" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((it) => (
                  <tr key={it.id}>
                    {columns.map((c) => (
                      <td key={c.key} style={{ textAlign: c.align }}>
                        {c.render ? c.render(it) : String((it as any)[c.key] ?? "—")}
                      </td>
                    ))}
                    <td>
                      <div className="row-actions">
                        <button className="icon-btn" onClick={() => setEditing(it)} aria-label="Modifier"><Icon.edit /></button>
                        <button className="icon-btn danger" onClick={() => remove(it.id)} aria-label="Supprimer"><Icon.trash /></button>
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
        <Modal
          title={(editing as any).id ? `Modifier — ${title}` : `Nouvel ${itemLabel}`}
          onClose={() => setEditing(null)}
          footer={
            <>
              <button className="btn ghost" onClick={() => setEditing(null)}>Annuler</button>
              <button className="btn accent" onClick={save} disabled={saving}>
                {saving ? "Enregistrement…" : "Enregistrer"}
              </button>
            </>
          }
        >
          <FormFields fields={fields} value={editing} onChange={setEditing} />
        </Modal>
      )}
    </div>
  );
}

function FormFields({ fields, value, onChange }: { fields: FieldDef[]; value: any; onChange: (v: any) => void }) {
  const set = (k: string, v: any) => onChange({ ...value, [k]: v });
  const rows: FieldDef[][] = [];
  let buf: FieldDef[] = [];
  for (const f of fields) {
    if (f.span2) { if (buf.length) { rows.push(buf); buf = []; } rows.push([f]); }
    else { buf.push(f); if (buf.length === 2) { rows.push(buf); buf = []; } }
  }
  if (buf.length) rows.push(buf);

  return (
    <>
      {rows.map((row, i) => (
        <div key={i} className={row.length === 2 ? "field-row" : ""}>
          {row.map((f) => (
            <div className="field" key={f.key}>
              <label>{f.label}{f.required && <span style={{ color: "var(--accent)" }}> *</span>}</label>
              {f.type === "select" ? (
                <select className="select" value={value[f.key] ?? ""} onChange={(e) => set(f.key, e.target.value)}>
                  {f.nullableSelect && <option value="">— Aucun —</option>}
                  {f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              ) : f.type === "textarea" ? (
                <textarea className="input" rows={2} value={value[f.key] ?? ""} onChange={(e) => set(f.key, e.target.value)} />
              ) : f.type === "color" ? (
                <div className="flex">
                  <input type="color" value={value[f.key] || "#7FB3D5"} onChange={(e) => set(f.key, e.target.value)}
                    style={{ width: 44, height: 38, border: "1px solid var(--line-strong)", borderRadius: 8, padding: 2, background: "#fff" }} />
                  <input className="input" value={value[f.key] ?? ""} onChange={(e) => set(f.key, e.target.value)} />
                </div>
              ) : f.type === "date" ? (
                <input className="input" type="date" value={(value[f.key] ?? "").slice(0, 10)} onChange={(e) => set(f.key, e.target.value)} />
              ) : (
                <input className="input" type={f.type === "number" ? "number" : "text"}
                  value={value[f.key] ?? ""} onChange={(e) => set(f.key, e.target.value)} />
              )}
              {f.hint && <span className="hint">{f.hint}</span>}
            </div>
          ))}
        </div>
      ))}
    </>
  );
}
