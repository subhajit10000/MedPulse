import { useState } from "react";
import { api } from "../lib/api";
import { useAuth } from "../context/Auth";
import { Button, ErrorNote, Field, Notice, inputCls } from "../components/ui";

const strong = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

export default function Profile() {
  const { user, updateUser } = useAuth();
  const [f, setF] = useState({
    firstName: user.firstName || "",
    lastName: user.lastName || "",
    phone: user.phone || "",
    gender: user.gender || "",
    dateOfBirth: user.dateOfBirth ? user.dateOfBirth.slice(0, 10) : "",
  });
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState("");
  const [pwErr, setPwErr] = useState("");

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    setMsg("");
    try {
      updateUser(await api("/users/profile", { method: "PUT", body: f }));
      setMsg("Profile saved.");
    } catch (x) {
      setErr(x.message);
    } finally {
      setBusy(false);
    }
  }
  async function changePw(e) {
    e.preventDefault();
    setPwErr("");
    setPwMsg("");
    if (!strong.test(pw.newPassword))
      return setPwErr(
        "Use at least 8 characters with uppercase, lowercase, a number and a symbol.",
      );
    try {
      await api("/users/password", { method: "PUT", body: pw });
      setPwMsg("Password changed. Other devices were signed out.");
      setPw({ currentPassword: "", newPassword: "" });
    } catch (x) {
      setPwErr(x.message);
    }
  }
  const on = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold">Your profile</h1>
      <p className="mt-1 break-all text-ink-soft">{user.email}</p>
      <form
        onSubmit={save}
        className="mt-8 space-y-4 rounded-2xl border border-line bg-card p-6"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First name">
            <input
              className={inputCls}
              value={f.firstName}
              onChange={on("firstName")}
              required
              minLength={2}
            />
          </Field>
          <Field label="Last name">
            <input
              className={inputCls}
              value={f.lastName}
              onChange={on("lastName")}
              required
              minLength={2}
            />
          </Field>
          <Field label="Phone">
            <input
              className={inputCls}
              type="tel"
              value={f.phone}
              onChange={on("phone")}
              placeholder="+91 98765 43210"
            />
          </Field>
          <Field label="Date of birth">
            <input
              className={inputCls}
              type="date"
              value={f.dateOfBirth}
              max={new Date().toISOString().slice(0, 10)}
              onChange={on("dateOfBirth")}
            />
          </Field>
          <Field label="Gender">
            <select
              className={inputCls}
              value={f.gender}
              onChange={on("gender")}
            >
              <option value="">Prefer not to say</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="other">Other</option>
            </select>
          </Field>
        </div>
        <ErrorNote>{err}</ErrorNote>
        <Notice>{msg}</Notice>
        <Button loading={busy} type="submit">
          Save changes
        </Button>
      </form>
      <form
        onSubmit={changePw}
        className="mt-6 space-y-4 rounded-2xl border border-line bg-card p-6"
      >
        <h2 className="font-display text-xl font-bold">Change password</h2>
        <Field label="Current password">
          <input
            className={inputCls}
            type="password"
            autoComplete="current-password"
            value={pw.currentPassword}
            onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })}
            required
          />
        </Field>
        <Field label="New password">
          <input
            className={inputCls}
            type="password"
            autoComplete="new-password"
            value={pw.newPassword}
            onChange={(e) => setPw({ ...pw, newPassword: e.target.value })}
            required
          />
        </Field>
        <ErrorNote>{pwErr}</ErrorNote>
        <Notice>{pwMsg}</Notice>
        <Button variant="dark" type="submit">
          Update password
        </Button>
      </form>
    </div>
  );
}
