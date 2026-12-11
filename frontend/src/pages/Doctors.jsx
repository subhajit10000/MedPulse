import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import { api } from "../lib/api";
import DoctorCard from "../components/DoctorCard";
import { Empty, ErrorNote, Spinner, inputCls, Button } from "../components/ui";

export default function Doctors() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") || "";
  const specialization = params.get("specialization") || "";
  const city = params.get("city") || "";
  const sort = params.get("sort") || "name";
  const [text, setText] = useState(q);
  const [filters, setFilters] = useState({ specializations: [], cities: [] });
  const [doctors, setDoctors] = useState(null);
  const [error, setError] = useState("");

  const set = (k, v) => {
    const p = new URLSearchParams(params);
    if (v) p.set(k, v);
    else p.delete(k);
    setParams(p, { replace: true });
  };

  useEffect(() => {
    api("/doctors/filters")
      .then(setFilters)
      .catch(() => {});
  }, []);
  useEffect(() => {
    const qs = new URLSearchParams({
      ...(q && { q }),
      ...(specialization && { specialization }),
      ...(city && { city }),
      sort,
    });
    setError("");
    api(`/doctors?${qs}`)
      .then(setDoctors)
      .catch((e) => {
        setError(e.message);
        setDoctors([]);
      });
  }, [q, specialization, city, sort]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="font-display text-3xl font-bold sm:text-4xl">
        Find a doctor
      </h1>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          set("q", text.trim());
        }}
        className="mt-6 grid gap-3 sm:grid-cols-3 lg:grid-cols-[2fr_1fr_1fr_1fr_auto]"
      >
        <label className="relative block sm:col-span-3 lg:col-span-1">
          <span className="sr-only">Search</span>
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-mute"
          />
          <input
            className={`${inputCls} pl-10`}
            placeholder="Name, speciality, clinic or city"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </label>
        <select
          aria-label="Speciality"
          className={inputCls}
          value={specialization}
          onChange={(e) => set("specialization", e.target.value)}
        >
          <option value="">All specialities</option>
          {filters.specializations.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select
          aria-label="City"
          className={inputCls}
          value={city}
          onChange={(e) => set("city", e.target.value)}
        >
          <option value="">All cities</option>
          {filters.cities.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select
          aria-label="Sort by"
          className={inputCls}
          value={sort}
          onChange={(e) => set("sort", e.target.value)}
        >
          <option value="name">Name</option>
          <option value="experience">Most experienced</option>
          <option value="fee_asc">Fee: low to high</option>
          <option value="fee_desc">Fee: high to low</option>
        </select>
        <Button type="submit" className="sm:col-span-3 lg:col-span-1">Search</Button>
      </form>

      <div className="mt-8">
        <ErrorNote>{error}</ErrorNote>
        {doctors === null ? (
          <Spinner label="Finding doctors" />
        ) : doctors.length === 0 ? (
          <Empty
            title="No doctors match your search"
            hint="Try a different spelling, or clear the speciality and city filters."
            action={
              <Button
                variant="ghost"
                onClick={() => {
                  setText("");
                  setParams({}, { replace: true });
                }}
              >
                Clear filters
              </Button>
            }
          />
        ) : (
          <>
            <p className="mb-4 text-sm text-ink-mute">
              {doctors.length} {doctors.length === 1 ? "doctor" : "doctors"}
            </p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {doctors.map((d) => (
                <DoctorCard key={d._id} doctor={d} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
