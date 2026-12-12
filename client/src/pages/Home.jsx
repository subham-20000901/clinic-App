import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getHomePath } from "../utils/helpers";
import { getDoctors } from "../services/doctorService";

const features = [
  { title: "Smart appointment booking", text: "Choose a doctor, see real availability, and confirm instantly with double-booking protection." },
  { title: "Live queue management", text: "Staff can track waiting, checked-in, and completed visits in real time with status updates." },
  { title: "Waitlist & reminders", text: "Patients can join a waitlist for busy slots and receive automated appointment reminders." },
  { title: "AI-assisted notes", text: "Staff can generate a quick summary of medical notes to save time (not a diagnosis)." },
];

const steps = [
  { num: "01", title: "Create your account", text: "Register as a patient in seconds and access your personal dashboard." },
  { num: "02", title: "Pick doctor & slot", text: "Browse specialists, choose a date, and book an available time slot." },
  { num: "03", title: "Visit with confidence", text: "Get reminders, track your appointment, and enjoy a smoother clinic experience." },
];

const testimonials = [
  { name: "A. Sharma", role: "Patient", quote: "Booking was simple and I loved getting updates without calling the clinic." },
  { name: "Clinic Reception", role: "Staff", quote: "The live queue and status buttons make daily management much easier." },
  { name: "Dr. Mehta", role: "Doctor", quote: "A clean workflow that keeps appointments organized and reduces waiting confusion." },
];

const Home = () => {
  const { user } = useAuth();
  const [doctors, setDoctors] = useState([]);

  useEffect(() => {
    // Load doctor highlights from the real API (public endpoint).
    getDoctors()
      .then((data) => setDoctors((data.doctors || []).slice(0, 4)))
      .catch(() => {
        // keep fallback highlights if API is unavailable
      });
  }, []);

  return (
    <div className="space-y-10 sm:space-y-14">
      {/* HERO */}
      <section className="relative overflow-hidden rounded-3xl border border-brand-100 bg-gradient-to-br from-brand-700 via-brand-600 to-brand-800 px-6 py-12 text-white shadow-soft sm:px-10 sm:py-16">
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-10 left-10 h-40 w-40 rounded-full bg-brand-300/20 blur-2xl" />
        <div className="relative grid items-center gap-10 lg:grid-cols-2">
          <div>
            <span className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-brand-50">
              Modern clinic management platform
            </span>
            <h1 className="mt-4 text-3xl font-bold leading-tight sm:text-5xl">
              Healthcare appointments,
              <span className="block text-brand-100">organized beautifully.</span>
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-6 text-brand-50/95 sm:text-base">
              CareClinic helps patients book visits in minutes while giving staff and admins the tools to manage queues,
              waitlists, reminders, and clinic operations in one premium dashboard.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              {user ? (
                <Link to={getHomePath(user.role)} className="rounded-xl bg-white px-5 py-3 text-sm font-semibold text-brand-800 shadow-sm transition hover:bg-brand-50">
                  Go to my dashboard
                </Link>
              ) : (
                <>
                  <Link to="/register" className="rounded-xl bg-white px-5 py-3 text-sm font-semibold text-brand-800 shadow-sm transition hover:bg-brand-50">
                    Book an appointment
                  </Link>
                  <Link to="/login" className="rounded-xl border border-white/40 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10">
                    Sign in
                  </Link>
                </>
              )}
            </div>
            <div className="mt-8 flex flex-wrap gap-6 text-sm text-brand-50/90">
              <div><p className="text-2xl font-bold text-white">Real-time</p><p>Queue updates</p></div>
              <div><p className="text-2xl font-bold text-white">Secure</p><p>Role-based access</p></div>
              <div><p className="text-2xl font-bold text-white">Smart</p><p>Waitlist & reminders</p></div>
            </div>
          </div>

          <div className="relative">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
              <div className="rounded-xl bg-white p-5 text-slate-800 shadow-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">Today&apos;s queue</p>
                    <p className="mt-1 text-lg font-bold text-slate-800">Clinic at a glance</p>
                  </div>
                  <span className="rounded-full bg-green-100 px-2.5 py-1 text-xs font-medium text-green-700">Live</span>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-3">
                  {[{l:"Waiting",v:"04",c:"text-amber-600 bg-amber-50"},{l:"Checked In",v:"02",c:"text-blue-600 bg-blue-50"},{l:"Completed",v:"09",c:"text-green-600 bg-green-50"}].map((s) => (
                    <div key={s.l} className={`rounded-xl p-3 ${s.c}`}>
                      <p className="text-2xl font-bold">{s.v}</p>
                      <p className="text-xs font-medium opacity-80">{s.l}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 space-y-2">
                  {["09:30 AM • Dr. Ananya Rao • Waiting","10:00 AM • Dr. Vikram Patel • Checked In","10:30 AM • Dr. Meera Nair • Waiting"].map((row) => (
                    <div key={row} className="flex items-center justify-between rounded-lg border border-brand-100 bg-brand-50/40 px-3 py-2 text-sm">
                      <span className="text-slate-700">{row}</span>
                      <span className="h-2 w-2 rounded-full bg-brand-500" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section>
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">Features</p>
          <h2 className="mt-2 text-2xl font-bold text-slate-800 sm:text-3xl">Everything your clinic needs, in one place</h2>
          <p className="mt-2 text-sm text-slate-600">Built for patients, staff, and admins with a clean workflow and modern experience.</p>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {features.map((f) => (
            <div key={f.title} className="card group transition duration-200 hover:-translate-y-0.5 hover:border-brand-200">
              <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
                <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true"><path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>
              </div>
              <h3 className="font-semibold text-slate-800">{f.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="rounded-3xl border border-brand-100 bg-white/70 p-6 shadow-soft sm:p-8">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">How it works</p>
          <h2 className="mt-2 text-2xl font-bold text-slate-800 sm:text-3xl">A smooth experience from booking to visit</h2>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {steps.map((s) => (
            <div key={s.num} className="rounded-2xl border border-brand-100 bg-brand-50/30 p-5">
              <p className="text-sm font-bold text-brand-700">{s.num}</p>
              <h3 className="mt-2 text-lg font-semibold text-slate-800">{s.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* DOCTOR HIGHLIGHTS */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">Doctor highlights</p>
            <h2 className="mt-2 text-2xl font-bold text-slate-800 sm:text-3xl">Trusted specialists, ready to help</h2>
            <p className="mt-2 text-sm text-slate-600">A glimpse of the doctors available on CareClinic.</p>
          </div>
          <Link to={user ? "/patient/book" : "/register"} className="btn-secondary">
            {user ? "Book with a doctor" : "Get started"}
          </Link>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {(doctors.length > 0 ? doctors : [
            { name: "Dr. Ananya Rao", specialization: "General Physician", availableDays: ["Monday","Wednesday","Friday"] },
            { name: "Dr. Vikram Patel", specialization: "Cardiologist", availableDays: ["Tuesday","Thursday"] },
            { name: "Dr. Meera Nair", specialization: "Dermatologist", availableDays: ["Monday","Tuesday","Thursday"] },
            { name: "Dr. Arjun Singh", specialization: "Orthopedic", availableDays: ["Wednesday","Friday"] },
          ]).map((d, i) => (
            <div key={d._id || i} className="card">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-100 text-sm font-bold text-brand-800">
                  {d.name?.replace("Dr. ", "").split(" ").slice(0,2).map((p)=>p[0]).join("")}
                </div>
                <div>
                  <p className="font-semibold text-slate-800">{d.name}</p>
                  <p className="text-sm text-brand-700">{d.specialization}</p>
                </div>
              </div>
              <p className="mt-4 text-xs text-slate-500">Available: {(d.availableDays || []).slice(0,3).map((day)=>day.slice(0,3)).join(", ")}{(d.availableDays||[]).length>3?"...":""}</p>
              <div className="mt-4 h-1.5 w-full rounded-full bg-brand-50">
                <div className="h-1.5 rounded-full bg-brand-400" style={{ width: `${70 + (i * 7) % 25}%` }} />
              </div>
              <p className="mt-2 text-[11px] text-slate-400">Profile available for booking</p>
            </div>
          ))}
        </div>
        {doctors.length === 0 && <p className="mt-3 text-xs text-slate-500">Live doctor highlights will appear here when the server is connected.</p>}
      </section>

      {/* TESTIMONIALS / TRUST */}
      <section className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">Testimonials</p>
          <h2 className="mt-2 text-2xl font-bold text-slate-800 sm:text-3xl">Designed for a calmer clinic day</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {testimonials.map((t) => (
              <div key={t.name} className="card">
                <p className="text-sm leading-6 text-slate-600">“{t.quote}”</p>
                <div className="mt-4">
                  <p className="text-sm font-semibold text-slate-800">{t.name}</p>
                  <p className="text-xs text-slate-500">{t.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-3xl border border-brand-100 bg-gradient-to-br from-brand-50 to-white p-6 shadow-soft">
          <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">Why CareClinic</p>
          <h3 className="mt-2 text-xl font-bold text-slate-800">Built with real clinic workflows in mind</h3>
          <ul className="mt-4 space-y-3 text-sm text-slate-600">
            {["Role-based access for patients, staff, and admins","Real-time queue visibility and status tracking","Smart waitlist when slots are full","Automated reminders and in-app notifications","Audit logs for accountability and transparency"].map((item) => (
              <li key={item} className="flex items-start gap-2">
                <span className="mt-1 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                  <svg viewBox="0 0 24 24" fill="none" className="h-3 w-3"><path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <div className="mt-6 rounded-2xl bg-white p-4 border border-brand-100">
            <p className="text-sm font-medium text-slate-800">Ready to modernize your clinic experience?</p>
            <p className="mt-1 text-sm text-slate-500">Start by creating an account or signing in.</p>
            <div className="mt-4 flex gap-3">
              <Link to={user ? getHomePath(user.role) : "/register"} className="btn-primary">{user ? "Open dashboard" : "Create account"}</Link>
              {!user && <Link to="/login" className="btn-secondary">Login</Link>}
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="rounded-3xl border border-brand-100 bg-white/80 p-6 sm:p-8">
        <div className="grid gap-8 md:grid-cols-[1.2fr_0.8fr_0.8fr]">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-300 text-sm font-bold text-brand-900">CC</span>
              <div>
                <p className="text-lg font-bold text-brand-800">CareClinic</p>
                <p className="text-xs text-slate-500">Smart clinic management</p>
              </div>
            </div>
            <p className="mt-3 max-w-sm text-sm leading-6 text-slate-600">A modern appointment and queue management platform for clinics — built with care for patients and staff.</p>
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-800">Product</p>
            <div className="mt-3 space-y-2 text-sm text-slate-600">
              <p>Appointment booking</p>
              <p>Live queue</p>
              <p>Admin analytics</p>
              <p>Waitlist & reminders</p>
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-800">Get started</p>
            <div className="mt-3 flex flex-col gap-2 text-sm">
              <Link to="/register" className="text-brand-700 hover:underline">Create patient account</Link>
              <Link to="/login" className="text-brand-700 hover:underline">Sign in</Link>
              <p className="pt-2 text-xs text-slate-500">Demo staff: staff@clinic.com / Staff@123</p>
              <p className="text-xs text-slate-500">Demo admin: admin@clinic.com / Admin@123</p>
            </div>
          </div>
        </div>
        <div className="mt-6 border-t border-brand-100 pt-4 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2">
          <p>© {new Date().getFullYear()} CareClinic. Demo project.</p>
          <p>Built with React, Node.js, Express & MongoDB.</p>
        </div>
      </footer>
    </div>
  );
};

export default Home;
