import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const API = "/api/toa/assessors";
const fields = [
  ["fullName", "Full Name", "text"], ["fatherName", "Father's Name", "text"],
  ["motherName", "Mother's Name", "text"], ["mobile", "Mobile Number", "tel"],
  ["email", "Email ID", "email"], ["gender", "Gender", "select"],
  ["dateOfBirth", "Date of Birth", "date"], ["qualification", "Highest Qualification", "select"],
  ["experienceYears", "Years of Experience", "number"], ["specialization", "Sector / Specialization", "text"],
  ["address", "Full Address", "textarea"], ["idProofDetails", "ID Proof Type", "text"],
  ["aadhaar", "Aadhaar Number", "text"],
];
const uploads = [
  ["certificate10th", "10th Certificate"],
  ["certificate12th", "12th / Intermediate Certificate"],
  ["certificateGraduation", "Graduation Certificate"],
  ["certificatePostGraduation", "Post Graduation Certificate"],
  ["certificatePhD", "PhD Certificate"],
  ["photograph", "Photograph"],
  ["aadhaarPdf", "Aadhaar PDF"],
  ["experienceCertificate", "Experience Certificate"],
];

// Documents required for the selected highest qualification.
// Requirements are cumulative: higher qualifications require the previous certificates too.
const qualificationDocuments = {
  "10th": ["certificate10th"],
  "Intermediate / 12th": ["certificate10th", "certificate12th"],
  "Graduation": ["certificate10th", "certificate12th", "certificateGraduation"],
  "Post Graduation": ["certificate10th", "certificate12th", "certificateGraduation", "certificatePostGraduation"],
  "PhD": ["certificate10th", "certificate12th", "certificateGraduation", "certificatePostGraduation", "certificatePhD"],
};

const alwaysRequiredDocuments = ["photograph", "aadhaarPdf"];
const documentKeys = {
  certificate10th: "tenth", certificate12th: "twelfth", certificateGraduation: "graduation",
  certificatePostGraduation: "postGraduation", certificatePhD: "phd", photograph: "photograph",
  aadhaarPdf: "aadhaar", experienceCertificate: "experience",
};
const blank = {
  fullName: "", fatherName: "", motherName: "", mobile: "", email: "", gender: "",
  dateOfBirth: "", qualification: "", experienceYears: "", specialization: "",
  address: "", idProofDetails: "Aadhar", aadhaar: "",
};
const input = "mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100";

function StatusPill({ status }) {
  const styles = status === "Approved" ? "bg-emerald-100 text-emerald-800"
    : status === "Not Approved" ? "bg-rose-100 text-rose-800"
    : status === "Pending" ? "bg-amber-100 text-amber-800"
    : "bg-slate-100 text-slate-700";
  return <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${styles}`}>{status || "Draft"}</span>;
}

export default function AssessorDashboard() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(blank);
  const [status, setStatus] = useState("Draft");
  const [remarks, setRemarks] = useState("");
  const [docs, setDocs] = useState({});
  const [result, setResult] = useState(null);
  const [cert, setCert] = useState("");
  const [tab, setTab] = useState("Profile & Documents");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const token = () => localStorage.getItem("toa_assessor_token");
  const logout = () => {
    localStorage.removeItem("toa_assessor_token");
    localStorage.removeItem("toa_assessor_user");
    navigate("/toa", { replace: true });
  };

  const load = useCallback(async () => {
    try {
      const r = await fetch(`${API}/me`, { headers: { Authorization: `Bearer ${token()}` } });
      const d = await r.json();
      if (!r.ok || !d.success) throw Error(d.message || "Unable to load profile");
      const a = d.assessor || {};
      setProfile({ ...blank, ...a, aadhaar: "" });
      setStatus(a.status || "Draft");
      setRemarks(a.adminRemarks || "");
      setResult(a.result || null);
      setCert(a.certificateUrl || "");
    } catch (e) {
      setError(e.message);
      if (!token()) logout();
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  const change = (e) => setProfile((p) => ({ ...p, [e.target.name]: e.target.value }));

  const save = async (e, submit = false) => {
    e?.preventDefault();
    setError("");
    setMessage("");

    // A document is available if it was uploaded now or already exists on the profile.
    const hasDocument = (key) => Boolean(docs[key] || profile.documents?.[documentKeys[key]]);
    const hasExperience =
      profile.experienceYears !== "" &&
      profile.experienceYears !== null &&
      Number(profile.experienceYears) > 0;

    const requiredDocuments = [
      ...alwaysRequiredDocuments,
      ...(qualificationDocuments[profile.qualification] || ["certificate10th"]),
      ...(hasExperience ? ["experienceCertificate"] : []),
    ];
    const missingDocuments = requiredDocuments.filter((key) => !hasDocument(key));

    if (missingDocuments.length > 0) {
      const missingLabels = missingDocuments
        .map((key) => uploads.find(([uploadKey]) => uploadKey === key)?.[1] || key)
        .join(", ");
      setError(`Please upload the following required document(s): ${missingLabels}.`);
      setTab("Profile & Documents");
      return;
    }

    setBusy(true);
    try {
      const fd = new FormData();
      Object.entries(profile).forEach(([k, v]) => {
        if (v !== undefined && v !== null) fd.append(k, String(v));
      });
      Object.entries(docs).forEach(([k, v]) => { if (v) fd.append(k, v); });
      const r = await fetch(`${API}/me`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${token()}` },
        body: fd,
      });
      const d = await r.json();
      if (!r.ok || !d.success) throw Error(d.message || "Unable to save profile");
      setProfile({ ...blank, ...d.assessor, aadhaar: "" });
      setStatus(d.assessor.status);
      setMessage(d.message);
      if (submit) {
        const sr = await fetch(`${API}/me/submit`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token()}` },
        });
        const sd = await sr.json();
        if (!sr.ok || !sd.success) throw Error(sd.message || "Unable to submit");
        setStatus(sd.assessor.status);
        setMessage(sd.message);
        setRemarks("");
      }
      setDocs({});
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <div className="min-h-screen bg-slate-50 p-10 text-center text-slate-600">Loading assessor dashboard...</div>;
  const locked = status === "Pending" || status === "Approved";
  const tabs = [
    { name: "Profile & Documents", desc: "Personal details and uploads", icon: "01" },
    { name: "Batch Details", desc: "Assigned examination information", icon: "02" },
    { name: "Certificates", desc: "Results and downloads", icon: "03" },
  ];

  return (
    <div className="min-h-screen bg-slate-100 p-4 md:p-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-slate-950 via-indigo-950 to-indigo-800 p-6 text-white shadow-lg">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-200">RailTel · TOA Portal</p>
            <h1 className="mt-2 text-2xl font-bold md:text-3xl">Assessor Workspace</h1>
            <p className="mt-2 text-sm text-indigo-100">Manage your profile, application status and examination records.</p>
          </div>
          <button type="button" onClick={logout} className="rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold hover:bg-white/20">Logout</button>
        </header>

        <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Assessor Registration No.</p>
            <p className="mt-2 text-xl font-bold text-slate-900">{profile.assessorId || "Generating..."}</p>
            <p className="mt-1 text-xs text-slate-500">Keep this number for future reference.</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Application Status</p>
            <div className="mt-3"><StatusPill status={status} /></div>
            <p className="mt-2 text-xs text-slate-500">{status === "Approved" ? "Approved by Admin" : status === "Pending" ? "Your application is under review." : status === "Not Approved" ? "Please make the requested corrections." : "Complete your profile and submit it for review."}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Assigned Batch</p>
            <p className="mt-2 text-xl font-bold text-slate-900">{profile.batch?.batchCode || "Not assigned"}</p>
            <p className="mt-1 text-xs text-slate-500">{profile.batch?.batchDate || "A batch will appear after Admin assigns one."}</p>
          </div>
        </div>

        {status === "Approved" && <div className="mb-5 flex gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900"><span className="text-xl">✓</span><div><p className="font-semibold">Approved by Admin</p><p className="mt-1 text-sm">Your assessor profile has been approved. Check Batch Details for your assignment.</p></div></div>}
        {remarks && status === "Not Approved" && <div className="mb-5 rounded-2xl border border-rose-200 bg-rose-50 p-4"><h2 className="font-bold text-rose-900">Correction Required</h2><p className="mt-1 text-sm text-rose-800">{remarks}</p><p className="mt-2 text-xs text-rose-700">Update the requested details or documents and submit again for Admin review.</p></div>}
        {message && <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{message}</div>}
        {error && <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}

        <nav className="mb-5 grid gap-3 md:grid-cols-3">
          {tabs.map((item) => (
            <button key={item.name} type="button" onClick={() => { setTab(item.name); setError(""); }}
              className={`rounded-2xl border p-4 text-left transition ${tab === item.name ? "border-indigo-600 bg-indigo-700 text-white shadow-md" : "border-slate-200 bg-white text-slate-700 hover:border-indigo-300"}`}>
              <span className={`text-xs font-bold ${tab === item.name ? "text-indigo-200" : "text-indigo-700"}`}>{item.icon}</span>
              <span className="mt-2 block font-bold">{item.name}</span>
              <span className={`mt-1 block text-xs ${tab === item.name ? "text-indigo-100" : "text-slate-500"}`}>{item.desc}</span>
            </button>
          ))}
        </nav>

        {tab === "Profile & Documents" && (
          <form onSubmit={(e) => save(e, false)} className="space-y-5">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
              <div className="mb-5"><h2 className="text-lg font-bold text-slate-900">Basic Details</h2><p className="mt-1 text-sm text-slate-500">Enter accurate details matching your supporting documents.</p></div>
              <div className="grid gap-4 md:grid-cols-2">
                {fields.map(([key, label, type]) => (
                  <label key={key} className="block text-sm font-medium text-slate-700">{label}
                    {type === "select" && key === "gender" ? (
                      <select name={key} value={profile[key] || ""} onChange={change} disabled={locked} required className={input}><option value="">Select gender</option>{["Male", "Female", "Other"].map((x) => <option key={x}>{x}</option>)}</select>
                    ) : type === "select" && key === "qualification" ? (
                      <select name={key} value={profile[key] || ""} onChange={change} disabled={locked} required className={input}><option value="">Select qualification</option>{["10th", "Intermediate / 12th", "Graduation", "Post Graduation", "PhD"].map((x) => <option key={x}>{x}</option>)}</select>
                    ) : type === "textarea" ? (
                      <textarea name={key} value={profile[key] || ""} onChange={change} disabled={locked} required className={input} rows={3} />
                    ) : (
                      <input className={input} name={key} type={type} value={profile[key] ?? ""} onChange={change} disabled={locked} required min={type === "number" ? 0 : undefined} max={type === "number" ? 70 : undefined} maxLength={key === "mobile" ? 10 : key === "aadhaar" ? 12 : undefined} />
                    )}
                  </label>
                ))}
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
              <div className="mb-5"><h2 className="text-lg font-bold text-slate-900">Upload Documents</h2><p className="mt-1 text-sm text-slate-500">PDF, JPG or PNG; maximum 5 MB per file. Photograph must be JPG/PNG. Aadhaar and experience certificates must be PDF.</p></div>
              <div className="grid gap-4 md:grid-cols-2">
                {uploads.map(([key, label]) => {
                  const hasExperience =
                    profile.experienceYears !== "" &&
                    profile.experienceYears !== null &&
                    Number(profile.experienceYears) > 0;
                  const required = alwaysRequiredDocuments.includes(key)
                    || (qualificationDocuments[profile.qualification] || ["certificate10th"]).includes(key)
                    || (key === "experienceCertificate" && hasExperience);
                  const alreadyUploaded = Boolean(profile.documents?.[documentKeys[key]]);
                  return (
                    <label key={key} className="block rounded-xl border border-slate-200 p-4 text-sm font-medium text-slate-700">
                      {label}{required && <span className="text-rose-600"> *</span>}
                      <input className="mt-3 block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:font-semibold file:text-indigo-700" type="file"
                        accept={key === "photograph" ? "image/jpeg,image/png" : key === "aadhaarPdf" || key === "experienceCertificate" ? ".pdf" : "application/pdf,image/jpeg,image/png"}
                        disabled={locked}
                        required={required && !alreadyUploaded && !docs[key]}
                        onChange={(e) => setDocs((p) => ({ ...p, [key]: e.target.files?.[0] || null }))} />
                      <span className="mt-2 block text-xs text-slate-500">{docs[key]?.name || (alreadyUploaded ? "Document already uploaded" : required ? "Required — no file uploaded yet" : "Optional — no file uploaded yet")}</span>
                    </label>
                  );
                })}
              </div>
            </section>

            {!locked && <div className="flex flex-wrap gap-3">
              <button type="submit" disabled={busy} className="rounded-xl border border-indigo-700 bg-white px-5 py-3 font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50">{busy ? "Saving..." : "Save Details"}</button>
              <button type="button" disabled={busy} onClick={(e) => save(e, true)} className="rounded-xl bg-indigo-700 px-5 py-3 font-semibold text-white hover:bg-indigo-800 disabled:opacity-50">{busy ? "Submitting..." : "Save & Submit for Approval"}</button>
            </div>}
            {locked && <p className="rounded-xl bg-slate-100 p-4 text-sm text-slate-600">{status === "Pending" ? "Your profile is locked while Admin reviews it." : "Your approved profile is locked. Contact Admin if an update is required."}</p>}
          </form>
        )}

        {tab === "Batch Details" && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">Batch & Examination Details</h2>
            {profile.batch ? (
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs uppercase tracking-wide text-slate-500">Batch Number</p><p className="mt-2 text-lg font-bold text-indigo-800">{profile.batch.batchCode}</p></div>
                <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs uppercase tracking-wide text-slate-500">Batch Date</p><p className="mt-2 text-lg font-bold text-slate-900">{profile.batch.batchDate || "To be announced"}</p></div>
                <div className="rounded-xl bg-slate-50 p-4 sm:col-span-2"><p className="text-xs uppercase tracking-wide text-slate-500">Batch Name</p><p className="mt-2 font-semibold text-slate-900">{profile.batch.batchName || "RailTel assessment"}</p></div>
              </div>
            ) : <div className="mt-5 rounded-xl border border-dashed border-slate-300 p-8 text-center"><p className="font-semibold text-slate-700">No batch assigned yet</p><p className="mt-2 text-sm text-slate-500">Once Admin approves your profile and assigns you to a batch, the batch number and examination date will appear here.</p></div>}
          </section>
        )}

        {tab === "Certificates" && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-slate-900">Results & Certificates</h2>
            <p className="mt-1 text-sm text-slate-500">Certificates and result details appear here when Admin publishes them for your account.</p>
            {result ? <div className="mt-5 rounded-xl bg-slate-50 p-4"><h3 className="font-semibold text-slate-800">Result details</h3><pre className="mt-3 overflow-auto whitespace-pre-wrap text-sm text-slate-700">{JSON.stringify(result, null, 2)}</pre></div> : <p className="mt-5 rounded-xl border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">No result has been published yet.</p>}
            {cert && <a className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-700 px-4 py-3 font-semibold text-white hover:bg-indigo-800" href={cert} target="_blank" rel="noreferrer">Download / View Certificate ↗</a>}
          </section>
        )}
      </div>
    </div>
  );
}
