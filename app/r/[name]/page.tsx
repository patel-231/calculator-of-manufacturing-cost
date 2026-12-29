"use client";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { db, rows } from "@/lib/supabase";
import { registers, label } from "@/lib/registers";

export default function Page() {
  const { name } = useParams<{ name: string }>();
  return registers[name] ? <Register key={name} name={name} /> : <p>Register not found.</p>;
}
function Register({ name }: { name: string }) {
  const { title, fields } = registers[name];
  const [data, setData] = useState<any[]>([]);
  const [refs, setRefs] = useState<Record<string, any[]>>({});
  const [edit, setEdit] = useState<any>({});
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    try {
      setData(await rows(name));
      const tables = fields.flatMap(f => f[2]?.startsWith("ref:") ? [f[2].slice(4)] : []);
      setRefs(Object.fromEntries(await Promise.all(tables.map(async t => [t, await rows(t)]))));
    } catch (e: any) { setError(e.message); }
  }, [name, fields]);
  useEffect(() => { load(); }, [load]);
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form);
    const row = Object.fromEntries(fields.map(([k, , t]) => {
      const v = String(f.get(k)).trim();
      return [k, v === "" && (t?.endsWith("?") || k === "component_id" && name === "scrap") ? null : v];
    }));
    const { error } = edit.id ? await db.from(name).update(row).eq("id", edit.id) : await db.from(name).insert(row);
    if (error) return setError(error.code === "23505" ? "This record already exists." : error.message);
    setError(""); setEdit({}); form.reset(); load();
  }
  const show = (row: any, [k, , t]: (typeof fields)[number]) => t?.startsWith("ref:") ? label(refs[t.slice(4)]?.find(r => r.id === row[k]) ?? {}) : row[k];
  return (
    <>
      <h1>{title}</h1>
      <form key={edit.id ?? "new"} onSubmit={save} className="mb-6 grid items-end gap-3 sm:grid-cols-3">
        {fields.map(([k, text, t]) => {
          const props = { name: k, defaultValue: edit[k] ?? "", required: !t?.endsWith("?") && k !== "spec" && !(name === "scrap" && k === "component_id") };
          const options = t?.startsWith("ref:") ? (refs[t.slice(4)] ?? []).map(r => [r.id, label(r)]) : t?.includes("|") ? t.split("|").map(o => [o, o]) : null;
          return (
            <label key={k} className="text-sm">{text}
              {options ? <select {...props}><option value="">Select</option>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
                : <input {...props} type={t && t !== "?" ? t.replace("?", "") : "text"} step={t?.startsWith("number") ? "any" : undefined} min={t?.startsWith("number") ? 0 : undefined} />}
            </label>
          );
        })}
        <button>{edit.id ? "Save changes" : "Add record"}</button>
      </form>
      <p className="text-red-700">{error}</p>
      {data.length === 0 ? <p>No records yet. Add the first one above.</p> : (
        <div className="overflow-x-auto"><table>
          <thead><tr>{fields.map(f => <th key={f[0]}>{f[1]}</th>)}<th /></tr></thead>
          <tbody>{data.map(row => (
            <tr key={row.id}>{fields.map(f => <td key={f[0]}>{show(row, f)}</td>)}
              <td><button onClick={() => setEdit(row)}>Edit</button></td></tr>
          ))}</tbody>
        </table></div>
      )}
    </>
  );
}
