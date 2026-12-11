import { useCallback, useEffect, useState } from "react";
import { Plus, Trash2, X } from "lucide-react";
import { api } from "../lib/api";
import { Avatar, Button, Empty, ErrorNote, Field, Notice, Spinner, StatusBadge, inputCls } from "../components/ui";
import { DAYS, rupees, shortDate, time12, workingDays } from "../lib/format";

const TABS = [["overview", "Overview"], ["appointments", "Appointments"], ["doctors", "Doctors"], ["users", "Patients"]];

export default function Admin() {
  const [tab, setTab] = useState("overview");
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold">Admin</h1>
      <div className="mt-6 flex flex-wrap gap-1 rounded-xl border border-line bg-card p-1 sm:inline-flex" role="tablist">
        {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-lg px-4 py-2 text-sm font-semibold ${tab === k ? "bg-night text-white" : "text-ink-soft hover:text-ink"}`}>{l}</button>)}
      </div>
      <div className="mt-8">
        {tab === "overview" && <Overview />}
        {tab === "appointments" && <Appointments />}
        {tab === "doctors" && <Doctors />}
        {tab === "users" && <Users />}
      </div>
    </div>
  );
}

function Overview() {
  const [s, setS] = useState(null); const [err, setErr] = useState("");
  useEffect(() => { api("/appointments/admin/stats").then(setS).catch((e) => setErr(e.message)); }, []);
  if (err) return <ErrorNote>{err}</ErrorNote>;
  if (!s) return <Spinner />;
  const cards = [["Revenue collected", rupees(s.revenue)], ["Upcoming appointments", s.upcoming], ["Active doctors", s.doctors], ["Registered patients", s.patients], ["Completed visits", s.counts.completed || 0], ["Cancelled", s.counts.cancelled || 0]];
  return <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">{cards.map(([l, v]) => <div key={l} className="rounded-2xl border border-line bg-card p-5"><p className="text-sm text-ink-mute">{l}</p><p className="mt-1 font-display text-3xl font-extrabold">{v}</p></div>)}</div>;
}

function Appointments() {
  const [list, setList] = useState(null); const [status, setStatus] = useState(""); const [date, setDate] = useState(""); const [err, setErr] = useState("");
  const load = useCallback(() => {
    const qs = new URLSearchParams({ ...(status && { status }), ...(date && { date }) });
    api(`/appointments/admin/all?${qs}`).then(setList).catch((e) => { setErr(e.message); setList([]); });
  }, [status, date]);
  useEffect(load, [load]);
  async function act(id, next) {
    if (next === "cancelled" && !window.confirm("Cancel this appointment? The patient is refunded in full and gets an email.")) return;
    setErr("");
    try { await api(`/appointments/admin/${id}/status`, { method: "PATCH", body: { status: next } }); load(); } catch (e) { setErr(e.message); }
  }
  return (
    <>
      <div className="mb-4 flex flex-wrap gap-3">
        <select aria-label="Status" className={`${inputCls} !w-auto`} value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{["pending", "confirmed", "completed", "cancelled"].map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}</select>
        <input aria-label="Date" type="date" className={`${inputCls} !w-auto`} value={date} onChange={(e) => setDate(e.target.value)} />
        {(status || date) && <Button variant="ghost" size="sm" onClick={() => { setStatus(""); setDate(""); }}>Clear</Button>}
      </div>
      <ErrorNote>{err}</ErrorNote>
      {list === null ? <Spinner /> : list.length === 0 ? <Empty title="No appointments found" /> : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-card">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-line text-xs text-ink-mute"><tr>{["Patient", "Doctor", "When", "Fee", "Status", ""].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
            <tbody>{list.map((a) => (
              <tr key={a._id} className="border-b border-line last:border-0">
                <td className="px-4 py-3"><p className="font-semibold">{a.patient?.firstName} {a.patient?.lastName}</p><p className="text-xs text-ink-mute">{a.patient?.email}</p></td>
                <td className="px-4 py-3">{a.doctor?.name}</td>
                <td className="px-4 py-3">{shortDate(a.date)}<br /><span className="text-xs text-ink-mute">{time12(a.startTime)}</span></td>
                <td className="px-4 py-3">{rupees(a.fee)}<br /><span className="text-xs text-ink-mute">{a.paymentStatus}</span></td>
                <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
                <td className="space-x-2 px-4 py-3 text-right whitespace-nowrap">
                  {a.status === "confirmed" && <Button size="sm" variant="ghost" onClick={() => act(a._id, "completed")}>Mark completed</Button>}
                  {["pending", "confirmed"].includes(a.status) && <Button size="sm" variant="danger" onClick={() => act(a._id, "cancelled")}>Cancel</Button>}
                </td>
              </tr>))}</tbody>
          </table>
        </div>
      )}
    </>
  );
}

const blank = { name: "", specialization: "", qualification: "", experienceYears: 5, fee: 500, clinic: "", city: "", languages: "English, Hindi", slotMinutes: 30, about: "", isActive: true, availability: [1, 2, 3, 4, 5].map((day) => ({ day, start: "09:00", end: "13:00" })) };

function Doctors() {
  const [list, setList] = useState(null); const [editing, setEditing] = useState(null); const [err, setErr] = useState(""); const [msg, setMsg] = useState("");
  const load = useCallback(() => api("/doctors?includeInactive=true").then(setList).catch((e) => { setErr(e.message); setList([]); }), []);
  useEffect(() => { load(); }, [load]);
  async function toggle(d) { try { await api(`/doctors/${d._id}`, { method: "PATCH", body: toForm({ isActive: !d.isActive }) }); load(); } catch (e) { setErr(e.message); } }
  async function remove(d) {
    if (!window.confirm(`Delete ${d.name}? This can't be undone.`)) return;
    setErr(""); try { await api(`/doctors/${d._id}`, { method: "DELETE" }); setMsg(`${d.name} deleted.`); load(); } catch (e) { setErr(e.message); }
  }
  return (
    <>
      <div className="mb-4 flex justify-between"><Notice>{msg}</Notice><Button onClick={() => setEditing({ ...blank })}><Plus size={16} /> Add doctor</Button></div>
      <ErrorNote>{err}</ErrorNote>
      {list === null ? <Spinner /> : list.length === 0 ? <Empty title="No doctors yet" hint="Add your first doctor so patients can book." /> : (
        <div className="grid gap-3 md:grid-cols-2">{list.map((d) => (
          <div key={d._id} className={`flex items-center gap-4 rounded-2xl border border-line bg-card p-4 ${d.isActive ? "" : "opacity-60"}`}>
            <Avatar doctor={d} size={52} />
            <div className="min-w-0 flex-1"><p className="truncate font-display font-bold">{d.name}</p><p className="text-sm text-ink-soft">{d.specialization} · {rupees(d.fee)}</p><p className={`text-xs ${d.availability?.length ? "text-ink-mute" : "font-semibold text-danger-ink"}`}>{d.availability?.length ? workingDays(d.availability) : "No working hours: patients cannot book"}{d.isActive ? "" : " · Hidden from patients"}</p></div>
            <div className="flex flex-col gap-1.5">
              <Button size="sm" variant="ghost" onClick={() => setEditing({ ...d, languages: (d.languages || []).join(", ") })}>Edit</Button>
              <Button size="sm" variant="ghost" onClick={() => toggle(d)}>{d.isActive ? "Hide" : "Show"}</Button>
            </div>
            <button aria-label={`Delete ${d.name}`} onClick={() => remove(d)} className="rounded-lg p-2 text-ink-mute hover:bg-danger-bg hover:text-danger-ink"><Trash2 size={16} /></button>
          </div>))}</div>
      )}
      {editing && <DoctorForm doctor={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); setMsg("Doctor saved."); load(); }} />}
    </>
  );
}

function toForm(obj) {
  const fd = new FormData();
  Object.entries(obj).forEach(([k, v]) => { if (v === undefined || v === null) return; fd.append(k, k === "availability" ? JSON.stringify(v) : v); });
  return fd;
}

function DoctorForm({ doctor, onClose, onSaved }) {
  const [f, setF] = useState(doctor); const [photo, setPhoto] = useState(null); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const on = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const setRow = (i, patch) => setF({ ...f, availability: f.availability.map((r, j) => (j === i ? { ...r, ...patch } : r)) });
  async function submit(e) {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      const body = toForm({ name: f.name, specialization: f.specialization, qualification: f.qualification, experienceYears: f.experienceYears, fee: f.fee, clinic: f.clinic, city: f.city, languages: JSON.stringify(f.languages.split(",").map((x) => x.trim()).filter(Boolean)), slotMinutes: f.slotMinutes, about: f.about, isActive: f.isActive, availability: f.availability });
      if (photo) body.append("photo", photo);
      await api(f._id ? `/doctors/${f._id}` : "/doctors", { method: f._id ? "PATCH" : "POST", body });
      onSaved();
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  }
  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-black/50 p-4" role="dialog" aria-modal="true" aria-label={f._id ? "Edit doctor" : "Add doctor"}>
      <form onSubmit={submit} className="my-8 w-full max-w-2xl space-y-4 rounded-3xl bg-card p-6 shadow-2xl">
        <div className="flex items-center justify-between"><h2 className="font-display text-2xl font-bold">{f._id ? "Edit doctor" : "Add doctor"}</h2><button type="button" aria-label="Close" onClick={onClose} className="rounded-lg p-2 hover:bg-paper"><X size={18} /></button></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name"><input className={inputCls} required value={f.name} onChange={on("name")} placeholder="Dr. Asha Verma" /></Field>
          <Field label="Speciality"><input className={inputCls} required value={f.specialization} onChange={on("specialization")} placeholder="Cardiologist" /></Field>
          <Field label="Qualification"><input className={inputCls} value={f.qualification} onChange={on("qualification")} placeholder="MD, DM" /></Field>
          <Field label="Years of experience"><input className={inputCls} type="number" min="0" value={f.experienceYears} onChange={on("experienceYears")} /></Field>
          <Field label="Consultation fee (₹)"><input className={inputCls} type="number" min="0" required value={f.fee} onChange={on("fee")} /></Field>
          <Field label="Minutes per visit"><input className={inputCls} type="number" min="10" max="120" step="5" value={f.slotMinutes} onChange={on("slotMinutes")} /></Field>
          <Field label="Clinic"><input className={inputCls} value={f.clinic} onChange={on("clinic")} /></Field>
          <Field label="City"><input className={inputCls} value={f.city} onChange={on("city")} /></Field>
          <Field label="Languages" hint="Separate with commas."><input className={inputCls} value={f.languages} onChange={on("languages")} /></Field>
          <Field label="Photo" hint="Optional. Initials are shown if empty."><input className={inputCls} type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files[0])} /></Field>
        </div>
        <Field label="About"><textarea className={`${inputCls} resize-none`} rows={3} maxLength={1500} value={f.about} onChange={on("about")} /></Field>
        <fieldset>
          <legend className="text-sm font-semibold">Working hours</legend>
          <div className="mt-2 space-y-2">
            {f.availability.map((r, i) => (
              <div key={i} className="flex flex-wrap items-center gap-2">
                <select aria-label="Day" className={`${inputCls} !w-24`} value={r.day} onChange={(e) => setRow(i, { day: Number(e.target.value) })}>{DAYS.map((d, n) => <option key={d} value={n}>{d}</option>)}</select>
                <input aria-label="Start" type="time" className={`${inputCls} !w-40`} value={r.start} onChange={(e) => setRow(i, { start: e.target.value })} />
                <span className="text-ink-mute">to</span>
                <input aria-label="End" type="time" className={`${inputCls} !w-40`} value={r.end} onChange={(e) => setRow(i, { end: e.target.value })} />
                <button type="button" aria-label="Remove hours" onClick={() => setF({ ...f, availability: f.availability.filter((_, j) => j !== i) })} className="rounded-lg p-2 text-ink-mute hover:bg-danger-bg hover:text-danger-ink"><Trash2 size={15} /></button>
              </div>))}
          </div>
          <Button type="button" variant="ghost" size="sm" className="mt-3" onClick={() => setF({ ...f, availability: [...f.availability, { day: 1, start: "09:00", end: "13:00" }] })}><Plus size={14} /> Add hours</Button>
        </fieldset>
        <ErrorNote>{err}</ErrorNote>
        <div className="flex justify-end gap-3"><Button type="button" variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit" loading={busy}>Save doctor</Button></div>
      </form>
    </div>
  );
}

function Users() {
  const [list, setList] = useState(null); const [err, setErr] = useState("");
  const load = useCallback(() => api("/users/all").then(setList).catch((e) => { setErr(e.message); setList([]); }), []);
  useEffect(() => { load(); }, [load]);
  async function block(u) {
    try { await api(`/users/${u._id}/status`, { method: "PATCH", body: { isBlocked: !u.isBlocked } }); load(); } catch (e) { setErr(e.message); }
  }
  return (
    <>
      <ErrorNote>{err}</ErrorNote>
      {list === null ? <Spinner /> : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-card">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="border-b border-line text-xs text-ink-mute"><tr>{["Name", "Email", "Role", "Joined", ""].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
            <tbody>{list.map((u) => (
              <tr key={u._id} className="border-b border-line last:border-0">
                <td className="px-4 py-3 font-semibold">{u.firstName} {u.lastName}{!u.isVerified && <span className="ml-2 text-xs font-normal text-ink-mute">unverified</span>}</td>
                <td className="px-4 py-3">{u.email}</td><td className="px-4 py-3 capitalize">{u.role}</td>
                <td className="px-4 py-3">{new Date(u.createdAt).toLocaleDateString("en-IN")}</td>
                <td className="px-4 py-3 text-right">{u.role !== "admin" && <Button size="sm" variant={u.isBlocked ? "ghost" : "danger"} onClick={() => block(u)}>{u.isBlocked ? "Unblock" : "Block"}</Button>}</td>
              </tr>))}</tbody>
          </table>
        </div>
      )}
    </>
  );
}
