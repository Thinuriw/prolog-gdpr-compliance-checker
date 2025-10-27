import { useMemo, useState } from "react";
import "./styles.css";

// Glossary & helpers
const GLOSSARY = {
  GDPR: "General Data Protection Regulation",
  DPIA: "Data Protection Impact Assessment",
  SCCs: "Standard Contractual Clauses",
  RoPA: "Records of Processing Activities",
  DSAR: "Data Subject Access Request(s)",
  DPO:  "Data Protection Officer",
  RBAC: "Role-Based Access Control",
  LIA:  "Legitimate Interests Assessment",
};

// Inline expansion in strings (findings)
function expandInText(s) {
  let out = s;
  for (const [abbr, full] of Object.entries(GLOSSARY)) {
    const re = new RegExp(`\\b${abbr}\\b`, "g");
    out = out.replace(re, `${abbr} (${full})`);
  }
  return out;
}

// Use mode="inline" to always show full name next to acronym
function Acronym({ a, mode = "inline" }) {
  const full = GLOSSARY[a];
  if (!full) return <>{a}</>;
  return mode === "inline"
    ? <>{a} ({full})</>
    : <abbr className="abbr" title={full}>{a}</abbr>;
}


// Helper copy (GDPR)
const HELP = {
  collects_personal_data: {
    helper: "Personal data = any info that can identify a person (Art.4(1)).",
    details: [
      "Yes: names, emails, phone numbers, postal address, IPs, device IDs, user IDs, photos, voice.",
      "No: fully anonymised data where individuals are not identifiable."
    ]
  },
  processing_basis: {
    helper: "Pick your primary lawful basis for processing (GDPR Art.6).",
    details: [
      "consent — user freely agrees (can withdraw)",
      "contract — necessary to perform a contract with the user",
      "legal_obligation — required by a law",
      "legitimate_interest — do an LIA (Legitimate Interests Assessment)",
      "public_task — official authority or public interest task",
      "vital_interests — to protect life when no other basis fits"
    ]
  },
  has_privacy_notice: {
    helper: "Privacy notice provided to data subjects (Arts.13/14).",
    details: [
      "Explains: what you collect, purposes, lawful basis, retention, recipients, rights, DPO/contact, transfers.",
      "Shown at collection (or within a reasonable time if indirect)."
    ]
  },
  has_encryption_at_rest: {
    helper: "Data at rest is encrypted (Art.32).",
    details: [
      "Examples: DB / disk encryption (e.g., AES-256), managed keys, encrypted backups/logs."
    ]
  },
  has_access_controls: {
    helper: "RBAC (Role-Based Access Control) and least-privilege access (Art.32).",
    details: [
      "Role-based access, need-to-know, periodic reviews, MFA for admins, audit logs."
    ]
  },
  has_breach_plan: {
    helper: "Incident/breach response plan exists (Arts.33–34).",
    details: [
      "Covers triage, containment, risk assessment, 72h notification when required, comms templates."
    ]
  },
  has_dpia: {
    helper: "DPIA (Data Protection Impact Assessment) conducted for high-risk processing (Art.35).",
    details: [
      "High-risk: large-scale special categories, systematic monitoring, profiling with significant effects.",
      "Outcome documents risks and mitigations."
    ]
  },
  data_retention_days: {
    helper: "Typical retention in days (Art.5(1)(e) storage limitation).",
    details: [
      "Keep data no longer than necessary; document schedules, automate deletion/archiving if possible.",
      "Long periods must be justified."
    ]
  },
  processes_sensitive: {
    helper: "Process special-category data? (Art.9).",
    details: [
      "e.g., health, biometrics, genetics, racial/ethnic origin, political opinions, religion, sexual orientation.",
      "Needs explicit basis and safeguards."
    ]
  },
  large_scale_monitoring: {
    helper: "Systematic / large-scale monitoring of individuals?",
    details: [
      "e.g., extensive tracking across services, behavioural profiling at scale, large CCTV with IDs."
    ]
  },
  public_authority: {
    helper: "Are you a public authority/body? (Art.37).",
    details: ["Relevant for DPO requirement."]
  },
  has_dpo: {
    helper: "DPO (Data Protection Officer) appointed where required (Art.37).",
    details: [
      "Required: public authorities OR large-scale monitoring OR large-scale special categories.",
      "DPO contact appears in your notice."
    ]
  },
  processes_minors: {
    helper: "Process personal data of children? (Art.8).",
    details: [
      "EU default consent age is 16 (MS can set 13–16).",
      "Parental consent needed when relying on consent basis."
    ]
  },
  has_parental_consent_mechanism: {
    helper: "Parental/guardian consent mechanism present.",
    details: ["Verifiable capture, age gating, checks for falsified ages."]
  },
  cross_border_transfer: {
    helper: "Transfer personal data outside EU/EEA? (Chapter V).",
    details: [
      "Includes hosting/support in third countries, or remote access by staff outside the EEA."
    ]
  },
  has_scc: {
    helper: "SCCs (Standard Contractual Clauses) / adequacy or other lawful transfer tool in place.",
    details: [
      "Use modern SCCs, complete transfer risk assessments, track onward sub-processors."
    ]
  },
  uses_third_parties: {
    helper: "Use processors/vendors that handle personal data? (Art.28).",
    details: ["Cloud hosting, email/SMS, analytics, support tools, payroll, etc."]
  },
  has_dpa_with_third_parties: {
    helper:
      "DPAs (Data Processing Agreements) signed with all processors (Art.28).",
    details: [
      "Covers: subject, duration, nature/purpose, type of data, obligations, security, sub-processing, assistance, deletion/return."
    ]
  },
  has_vendor_risk_assessment: {
    helper: "Vendor risk assessments performed.",
    details: [
      "Due diligence: security posture, data location, breach history, certifications, sub-processor chain."
    ]
  },
  has_records_of_processing: {
    helper: "RoPA (Records of Processing Activities) kept (Art.30).",
    details: [
      "Lists purposes, categories, recipients, transfers, retention, security measures."
    ]
  },
  handles_dsar: {
    helper: "DSAR (Data Subject Access Request) / rights handling process (Arts.12–23).",
    details: [
      "Access, rectification, erasure, restriction, portability, objection; 1-month timeline; identity checks; logging."
    ]
  }
};
const h = (k) => HELP[k] || {};

// Small UI atoms

function Chip({ active, children, onClick, kind = "default" }) {
  return (
    <button
      type="button"
      className={`chip ${active ? "active" : ""} ${kind}`}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function Row({ children, title, helper, details = null, error = false, required = false }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="q-row">
      <div className="q-copy">
        <div className="q-title">
          {title} {required && <span className="req">*</span>}
        </div>
        {helper && (
          <div className={`q-helper ${error ? "err" : ""}`}>
            {error ? "Required" : helper}
            {details && (
              <button type="button" className="mini-link" onClick={() => setOpen(!open)}>
                {open ? "Hide info" : "More info"}
              </button>
            )}
          </div>
        )}
        {open && details && (
          <div className="q-details">
            <ul>{details.map((d, i) => <li key={i}>{d}</li>)}</ul>
          </div>
        )}
      </div>
      <div className="q-ctrl">{children}</div>
    </div>
  );
}

function StepCard({ title, children }) {
  return (
    <section className="panel wizard">
      <h2 className="panel-title">{title}</h2>
      {children}
    </section>
  );
}

function Stepper({ step, total }) {
  return (
    <div className="stepper">
      {Array.from({ length: total }).map((_, i) => (
        <div key={i} className={`dot ${i <= step ? "on" : ""}`} />
      ))}
    </div>
  );
}

// Wizard app

const BASIS = [
  "consent",
  "contract",
  "legal_obligation",
  "legitimate_interest",
  "public_task",
  "vital_interests",
];

export default function App() {
  // null = unanswered. Force Yes/No (no Skip).
  const [answers, setAns] = useState({
    collects_personal_data: null,
    processes_sensitive: null,
    has_dpia: null,
    data_retention_days: "", // required numeric
    has_encryption_at_rest: null,
    has_access_controls: null,
    cross_border_transfer: null,
    has_scc: null,
    has_breach_plan: null,
    processes_minors: null,
    has_parental_consent_mechanism: null,
    processing_basis: "", // required
    uses_third_parties: null,
    has_dpa_with_third_parties: null,
    has_privacy_notice: null,
    has_records_of_processing: null,
    large_scale_monitoring: null,
    public_authority: null,
    has_dpo: null,
    handles_dsar: null,
    has_vendor_risk_assessment: null,
  });

  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [runId, setRunId] = useState(0); // force re-render of results
  const [validationErrors, setValidationErrors] = useState([]); // list of missing keys

  // per-step “what’s required” checks
  const steps = useMemo(
    () => [
      {
        title: "Basics",
        content: (
          <>
            <Row
              title="Do you collect personal data?"
              helper={h("collects_personal_data").helper}
              details={h("collects_personal_data").details}
              required
              error={validationErrors.includes("collects_personal_data")}
            >
              <YesNo
                value={answers.collects_personal_data}
                onChange={(v) => update("collects_personal_data", v)}
              />
            </Row>

            <Row
              title="Primary processing basis"
              helper={h("processing_basis").helper}
              details={h("processing_basis").details}
              required
              error={validationErrors.includes("processing_basis")}
            >
              <select
                className="input"
                value={answers.processing_basis}
                onChange={(e) => update("processing_basis", e.target.value)}
              >
                <option value="">— select —</option>
                {BASIS.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </Row>

            <Row
              title="Do you provide a privacy notice? (Arts.13/14)"
              helper={h("has_privacy_notice").helper}
              details={h("has_privacy_notice").details}
              required
              error={validationErrors.includes("has_privacy_notice")}
            >
              <YesNo
                value={answers.has_privacy_notice}
                onChange={(v) => update("has_privacy_notice", v)}
              />
            </Row>
          </>
        ),
        require: () =>
          answers.collects_personal_data !== null &&
          answers.processing_basis !== "" &&
          answers.has_privacy_notice !== null,
      },

      {
        title: "Security & Governance",
        content: (
          <>
            <Row
              title={<>Encryption at rest (Art.32)</>}
              helper={h("has_encryption_at_rest").helper}
              details={h("has_encryption_at_rest").details}
              required
              error={validationErrors.includes("has_encryption_at_rest")}
            >
              <YesNo
                value={answers.has_encryption_at_rest}
                onChange={(v) => update("has_encryption_at_rest", v)}
              />
            </Row>
            <Row
              title={<>Access controls / least privilege (<Acronym a="RBAC" mode="inline"  />) (Art.32)</>}
              helper={h("has_access_controls").helper}
              details={h("has_access_controls").details}
              required
              error={validationErrors.includes("has_access_controls")}
            >
              <YesNo
                value={answers.has_access_controls}
                onChange={(v) => update("has_access_controls", v)}
              />
            </Row>
            <Row
              title={<>Incident / Breach response plan (Arts.33–34)</>}
              helper={h("has_breach_plan").helper}
              details={h("has_breach_plan").details}
              required
              error={validationErrors.includes("has_breach_plan")}
            >
              <YesNo
                value={answers.has_breach_plan}
                onChange={(v) => update("has_breach_plan", v)}
              />
            </Row>
            <Row
              title={<><Acronym a="DPIA" mode="inline" /> conducted (Art.35)</>}
              helper={h("has_dpia").helper}
              details={h("has_dpia").details}
              required
              error={validationErrors.includes("has_dpia")}
            >
              <YesNo
                value={answers.has_dpia}
                onChange={(v) => update("has_dpia", v)}
              />
            </Row>
            <Row
              title="Typical data retention (days)"
              helper={h("data_retention_days").helper}
              details={h("data_retention_days").details}
              required
              error={validationErrors.includes("data_retention_days")}
            >
              <input
                className="input"
                type="number"
                min={0}
                max={36500}
                placeholder="e.g., 365"
                value={answers.data_retention_days}
                onChange={(e) => update("data_retention_days", e.target.value)}
              />
            </Row>
          </>
        ),
        require: () =>
          answers.has_encryption_at_rest !== null &&
          answers.has_access_controls !== null &&
          answers.has_breach_plan !== null &&
          answers.has_dpia !== null &&
          answers.data_retention_days !== "" &&
          Number.isFinite(Number(answers.data_retention_days)),
      },

      {
        title: "Special Cases",
        content: (
          <>
            <Row
              title="Process special-category data? (Art.9)"
              helper={h("processes_sensitive").helper}
              details={h("processes_sensitive").details}
              required
              error={validationErrors.includes("processes_sensitive")}
            >
              <YesNo
                value={answers.processes_sensitive}
                onChange={(v) => update("processes_sensitive", v)}
              />
            </Row>
            <Row
              title="Large-scale monitoring?"
              helper={h("large_scale_monitoring").helper}
              details={h("large_scale_monitoring").details}
              required
              error={validationErrors.includes("large_scale_monitoring")}
            >
              <YesNo
                value={answers.large_scale_monitoring}
                onChange={(v) => update("large_scale_monitoring", v)}
              />
            </Row>
            <Row
              title="Public authority?"
              helper={h("public_authority").helper}
              details={h("public_authority").details}
              required
              error={validationErrors.includes("public_authority")}
            >
              <YesNo
                value={answers.public_authority}
                onChange={(v) => update("public_authority", v)}
              />
            </Row>
            <Row
              title={<><Acronym a="DPO" mode="inline" /> appointed (Art.37)</>}
              helper={h("has_dpo").helper}
              details={h("has_dpo").details}
              required
              error={validationErrors.includes("has_dpo")}
            >
              <YesNo value={answers.has_dpo} onChange={(v) => update("has_dpo", v)} />
            </Row>

            <Row
              title="Process personal data of minors? (Art.8)"
              helper={h("processes_minors").helper}
              details={h("processes_minors").details}
              required
              error={validationErrors.includes("processes_minors")}
            >
              <YesNo
                value={answers.processes_minors}
                onChange={(v) => update("processes_minors", v)}
              />
            </Row>

            {answers.processes_minors === true && (
              <Row
                title="Parental consent mechanism present?"
                helper={h("has_parental_consent_mechanism").helper}
                details={h("has_parental_consent_mechanism").details}
                required
                error={validationErrors.includes("has_parental_consent_mechanism")}
              >
                <YesNo
                  value={answers.has_parental_consent_mechanism}
                  onChange={(v) => update("has_parental_consent_mechanism", v)}
                />
              </Row>
            )}
          </>
        ),
        require: () =>
          answers.processes_sensitive !== null &&
          answers.large_scale_monitoring !== null &&
          answers.public_authority !== null &&
          answers.has_dpo !== null &&
          answers.processes_minors !== null &&
          (answers.processes_minors === false ||
            answers.has_parental_consent_mechanism !== null),
      },

      {
        title: "Transfers & Vendors",
        content: (
          <>
            <Row
              title="Cross-border transfers (Chapter V)?"
              helper={h("cross_border_transfer").helper}
              details={h("cross_border_transfer").details}
              required
              error={validationErrors.includes("cross_border_transfer")}
            >
              <YesNo
                value={answers.cross_border_transfer}
                onChange={(v) => update("cross_border_transfer", v)}
              />
            </Row>
            {answers.cross_border_transfer === true && (
              <Row
                title={<><Acronym a="SCCs" mode="inline" /> / adequacy in place?</>}
                helper={h("has_scc").helper}
                details={h("has_scc").details}
                required
                error={validationErrors.includes("has_scc")}
              >
                <YesNo value={answers.has_scc} onChange={(v) => update("has_scc", v)} />
              </Row>
            )}

            <Row
              title="Use third-party processors? (Art.28)"
              helper={h("uses_third_parties").helper}
              details={h("uses_third_parties").details}
              required
              error={validationErrors.includes("uses_third_parties")}
            >
              <YesNo
                value={answers.uses_third_parties}
                onChange={(v) => update("uses_third_parties", v)}
              />
            </Row>
            {answers.uses_third_parties === true && (
              <>
                <Row
                  title="DPAs signed with processors? (Art.28)"
                  helper={h("has_dpa_with_third_parties").helper}
                  details={h("has_dpa_with_third_parties").details}
                  required
                  error={validationErrors.includes("has_dpa_with_third_parties")}
                >
                  <YesNo
                    value={answers.has_dpa_with_third_parties}
                    onChange={(v) => update("has_dpa_with_third_parties", v)}
                  />
                </Row>
                <Row
                  title="Vendor risk assessments done?"
                  helper={h("has_vendor_risk_assessment").helper}
                  details={h("has_vendor_risk_assessment").details}
                  required
                  error={validationErrors.includes("has_vendor_risk_assessment")}
                >
                  <YesNo
                    value={answers.has_vendor_risk_assessment}
                    onChange={(v) => update("has_vendor_risk_assessment", v)}
                  />
                </Row>
              </>
            )}
          </>
        ),
        require: () =>
          answers.cross_border_transfer !== null &&
          (answers.cross_border_transfer === false || answers.has_scc !== null) &&
          answers.uses_third_parties !== null &&
          (answers.uses_third_parties === false ||
            (answers.has_dpa_with_third_parties !== null &&
             answers.has_vendor_risk_assessment !== null)),
      },

      {
        title: "Accountability",
        content: (
          <>
            <Row
              title={<><Acronym a="RoPA" mode="inline" /> maintained? (Art.30)</>}
              helper={h("has_records_of_processing").helper}
              details={h("has_records_of_processing").details}
              required
              error={validationErrors.includes("has_records_of_processing")}
            >
              <YesNo
                value={answers.has_records_of_processing}
                onChange={(v) => update("has_records_of_processing", v)}
              />
            </Row>
            <Row
              title={<><Acronym a="DSAR" mode="inline" /> / rights handling process? (Arts.12–23)</>}
              helper={h("handles_dsar").helper}
              details={h("handles_dsar").details}
              required
              error={validationErrors.includes("handles_dsar")}
            >
              <YesNo value={answers.handles_dsar} onChange={(v) => update("handles_dsar", v)} />
            </Row>
          </>
        ),
        require: () =>
          answers.has_records_of_processing !== null &&
          answers.handles_dsar !== null,
      },

      { title: "Review & Submit", content: <Review answers={answers} />, require: () => true },
    ],
    [answers, validationErrors]
  );

  const totalSteps = steps.length;

  function update(key, value) {
    setAns((prev) => ({ ...prev, [key]: value }));
    setResult(null);
    setValidationErrors((prev) => prev.filter((k) => k !== key));
  }

  function getMissingForStep(idx) {
    const miss = [];
    if (idx === 0) {
      if (answers.collects_personal_data === null) miss.push("collects_personal_data");
      if (!answers.processing_basis) miss.push("processing_basis");
      if (answers.has_privacy_notice === null) miss.push("has_privacy_notice");
    }
    if (idx === 1) {
      if (answers.has_encryption_at_rest === null) miss.push("has_encryption_at_rest");
      if (answers.has_access_controls === null) miss.push("has_access_controls");
      if (answers.has_breach_plan === null) miss.push("has_breach_plan");
      if (answers.has_dpia === null) miss.push("has_dpia");
      if (answers.data_retention_days === "" || !Number.isFinite(Number(answers.data_retention_days)))
        miss.push("data_retention_days");
    }
    if (idx === 2) {
      if (answers.processes_sensitive === null) miss.push("processes_sensitive");
      if (answers.large_scale_monitoring === null) miss.push("large_scale_monitoring");
      if (answers.public_authority === null) miss.push("public_authority");
      if (answers.has_dpo === null) miss.push("has_dpo");
      if (answers.processes_minors === null) miss.push("processes_minors");
      if (answers.processes_minors === true && answers.has_parental_consent_mechanism === null)
        miss.push("has_parental_consent_mechanism");
    }
    if (idx === 3) {
      if (answers.cross_border_transfer === null) miss.push("cross_border_transfer");
      if (answers.cross_border_transfer === true && answers.has_scc === null) miss.push("has_scc");
      if (answers.uses_third_parties === null) miss.push("uses_third_parties");
      if (answers.uses_third_parties === true && answers.has_dpa_with_third_parties === null)
        miss.push("has_dpa_with_third_parties");
      if (answers.uses_third_parties === true && answers.has_vendor_risk_assessment === null)
        miss.push("has_vendor_risk_assessment");
    }
    if (idx === 4) {
      if (answers.has_records_of_processing === null) miss.push("has_records_of_processing");
      if (answers.handles_dsar === null) miss.push("handles_dsar");
    }
    return miss;
  }

  function next() {
    if (!steps[step].require()) {
      const missing = getMissingForStep(step);
      setValidationErrors(missing);
      setError(
        missing.length === 0
          ? "Please complete required fields"
          : `Please answer required: ${missing.map(prettyKey).join(", ")}`
      );
      const el = document.querySelector(".panel.wizard");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setValidationErrors([]);
    setError("");
    setStep((s) => Math.min(totalSteps - 1, s + 1));
  }

  function back() { setStep((s) => Math.max(0, s - 1)); }

  const canNext = steps[step].require();
  const canSubmit = useMemo(() => step === totalSteps - 1, [step, totalSteps]);

  async function submit(e) {
    e.preventDefault();
    if (!canSubmit) return;
    setBusy(true);
    setError("");
    setValidationErrors([]);
    setResult(null);

    const payload = {};
    for (const [k, v] of Object.entries(answers)) {
      if (typeof v === "boolean") payload[k] = v;
      else if (k === "data_retention_days") payload[k] = Number(v);
      else if (k === "processing_basis") payload[k] = v;
    }

    try {
      const res = await fetch("/api/assess", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setRunId((id) => id + 1);
      setResult(data);
    } catch (err) {
      setError(err.message || "Request failed");
    } finally {
      setBusy(false);
    }
  }

  return (
   <div className="app">
      <header className="topbar">
        <div className="brand">
          <div className="brand-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22">
              <path d="M12 2l7 3v6c0 5-3.5 9-7 11-3.5-2-7-6-7-11V5l7-3z" fill="currentColor" />
              <path d="M9 12l2 2 4-4" stroke="#0f162f" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="brand-copy">
            <h1>
              GDPR <span className="muted">(General Data Protection Regulation)</span> Compliance Expert System
            </h1>
            <p className="meta">
              <span className="pill">Shell: SWI-Prolog</span>
              <span className="pill">KB: GDPR rules</span>
              <span className="pill">Front-end: React</span>
            </p>
          </div>
        </div>
      </header>

<section className="intro panel">
  <h2 className="panel-title">Data Processing Questionnaire</h2>

  <p className="lead">
    Answer a few questions about your data-processing activity to get a quick GDPR risk snapshot.
    This is a teaching/demo tool—use the results to guide deeper review.
  </p>

  <div className="intro-grid">
    <div className="intro-card">
      <h3>What you’ll get</h3>
      <ul>
        <li>Overall score with <strong>verdict</strong> (Excellent → Poor)</li>
        <li>Findings mapped to <strong>GDPR articles</strong></li>
      </ul>
    </div>

    <div className="intro-card">
      <h3>How scoring works</h3>
      <ul>
        <li><strong>FAIL</strong> findings deduct full weight</li>
        <li><strong>WARN</strong> findings deduct half weight</li>
        <li>Weights are defined in the knowledge base</li>
      </ul>
    </div>

    <div className="intro-card">
      <h3>Scope</h3>
      <ul>
        <li>Focus: <strong>GDPR</strong> (EU/EEA)</li>
        <li>No storage of your answers—computed client→server only</li>
        <li>Not legal advice</li>
      </ul>
    </div>
  </div>

  <div className="disclaimer muted">
    <strong>Disclaimer:</strong> Automated output based on your answers.
    Use as a starting point for legal/technical review; results may contain false positives/negatives.
  </div>
</section>

      <main className="container">
        <Stepper step={step} total={totalSteps} />

        <StepCard title={`Step ${step + 1} of ${totalSteps} — ${steps[step].title}`}>
          {steps[step].content}
          <div className="wizard-nav">
            <button type="button" className="btn ghost" onClick={back} disabled={step === 0}>
              ← Back
            </button>

            {canSubmit ? (
              <button className="btn" onClick={submit} disabled={busy}>
                {busy ? "Submitting…" : "Run Assessment"}
              </button>
            ) : (
              <button className="btn" onClick={next} disabled={!canNext}>
                Next →
              </button>
            )}
          </div>

          {error && <div className="error mt">⚠︎ {error}</div>}
        </StepCard>

        {result && <Results key={runId} data={result} />} {/* key ensures refresh */}
      </main>
    </div>
  );
}

// Reusable controls & views

function YesNo({ value, onChange }) {
  return (
    <div className="chipset">
      <Chip active={value === true} onClick={() => onChange(true)} kind="yes">Yes</Chip>
      <Chip active={value === false} onClick={() => onChange(false)} kind="no">No</Chip>
    </div>
  );
}

function Review({ answers }) {
  const entries = Object.entries(answers);
  return (
    <div className="review">
      <div className="passbox">All questions answered. Ready to submit.</div>
      <ul className="review-list">
        {entries.map(([k, v]) => (
          <li key={k}>
            <code>{k}</code> <span className="muted">→</span>{" "}
            <b>{typeof v === "boolean" ? (v ? "Yes" : "No") : String(v)}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Results({ data }) {
  const { score, verdict, findings, report_path } = data;
  const verdictClass = score >= 90 ? "pass" : score >= 75 ? "good" : score >= 60 ? "fair" : "fail";
  return (
    <section className="panel result">
      <div className="result-head">
        <div>
          <div className="muted">Compliance Score</div>
          <div className="score">{score}<span>/100</span></div>
        </div>
        <div className={`v-badge ${verdictClass}`}>{verdict}</div>
      </div>

      <div className="divider" />

      <h3>Findings</h3>
      {!findings || findings.length === 0 ? (
        <p className="muted">No findings (all checks passed).</p>
      ) : (
        <ul className="findings">
          {findings.map((f, i) => {
            const msg = expandInText(f.message || "");
            return (
              <li key={i} className="finding-card">
                <div className="finding-head">
                  <code className="rid">{f.rule_id || f.rule || `r${i + 1}`}</code>
                  <span className={`badge ${f.severity === "PASS" ? "pass" :
                                          f.severity === "WARN" ? "warn" : "fail"}`}>
                    {f.severity}
                  </span>
                </div>
                <p className="finding-msg">{msg}</p>
              </li>
            );
          })}
        </ul>
      )}


    </section>
  );
}

// Helpers
function prettyKey(k) {
  return k.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
