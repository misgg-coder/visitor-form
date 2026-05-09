import { useState, useEffect } from "react";

const SCRIPT_URL = "https://script.google.com/macros/s/AKfycbw03j7P5iLCS3J-ekEFJ6_McPg-5IkXxMZucOocvRwvA0NEUGMus-K7K7GRW5fujZSE/exec";
const OWNER_PASSWORD = "admin123";

const DEPARTMENTS = [
  "MD Office / एम.डी. ऑफिस",
  "Administration / फ्रंट डेस्क (प्रशासन)",
  "HR / मानव संसाधन",
  "Production / उत्पादन विभाग",
  "Quality Control / गुणवत्ता नियंत्रण",
  "Quality Assurance / गुणवत्ता आश्वासन",
  "Accounts / लेखा और वित्त विभाग",
  "Purchase / खरीद और रसद विभाग",
  "Maintenance / रखरखाव और इंजीनियरिंग",
  "Store / स्टोर और गोदाम",
  "Marketing / विपणन और बिक्री",
  "Dispatch / डिस्पैच",
  "PPIC / पीपीआईसी",
  "Scheduled Meeting / नियोजित मीटिंग",
];

async function sheetPost(data) {
  const res = await fetch(SCRIPT_URL, {
    method: "POST",
    body: JSON.stringify(data),
  });
  return res.json();
}

async function sheetGet() {
  const res = await fetch(SCRIPT_URL + "?action=getAll");
  return res.json();
}

function rowToVisitor(row) {
  return {
    id: row[0], name: row[1], phone: row[2], email: row[3],
    company: row[4], address: row[5], purpose: row[6],
    department: row[7], host: row[8], reason: row[9],
    position: row[10], interviewer: row[11],
    checkinDate: row[12], checkinTime: row[13],
    checkoutTime: row[14] || null,
    checkedOut: row[15] === "Checked Out",
  };
}

function Input({ label, type = "text", value, onChange, placeholder, required, maxLen }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <label style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: 1 }}>
        {label} {required && <span style={{ color: "#f43f5e" }}>*</span>}
      </label>
      <input type={type} value={value} onChange={onChange} placeholder={placeholder} maxLength={maxLen}
        style={{ background: "#f8fafc", border: "1.5px solid #e2e8f0", borderRadius: 12, padding: "10px 14px", fontSize: 14, color: "#1e293b", outline: "none", fontFamily: "inherit" }} />
    </div>
  );
}

function SelectField({ label, value, onChange, options, required }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <label style={{ fontSize: 11, fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: 1 }}>
        {label} {required && <span style={{ color: "#f43f5e" }}>*</span>}
      </label>
      <select value={value} onChange={onChange} style={{ background: "#f8fafc", border: "1.5px solid #e2e8f0", borderRadius: 12, padding: "10px 14px", fontSize: 14, color: "#1e293b", outline: "none", fontFamily: "inherit", cursor: "pointer" }}>
        <option value="">— चुनें / Select —</option>
        {options.map(o => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>)}
      </select>
    </div>
  );
}

function Btn({ children, onClick, bg = "#6366f1", color = "#fff", disabled, full }) {
  return (
    <button onClick={onClick} disabled={disabled}
      style={{ background: disabled ? "#e2e8f0" : bg, color: disabled ? "#94a3b8" : color, border: "none", borderRadius: 12, padding: "11px 20px", fontWeight: 700, fontSize: 14, cursor: disabled ? "not-allowed" : "pointer", fontFamily: "inherit", width: full ? "100%" : "auto" }}>
      {children}
    </button>
  );
}

function Card({ children }) {
  return <div style={{ background: "#fff", borderRadius: 24, border: "1px solid #e2e8f0", boxShadow: "0 2px 16px rgba(0,0,0,0.06)", padding: 28 }}>{children}</div>;
}

function Modal({ title, icon, children }) {
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,0.5)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div style={{ background: "#fff", borderRadius: 24, width: "100%", maxWidth: 440, overflow: "hidden", boxShadow: "0 20px 60px rgba(0,0,0,0.2)" }}>
        <div style={{ background: "linear-gradient(135deg,#6366f1,#8b5cf6)", padding: "20px 24px", display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ fontSize: 22 }}>{icon}</span>
          <span style={{ color: "#fff", fontWeight: 800, fontSize: 17 }}>{title}</span>
        </div>
        <div style={{ padding: 24, maxHeight: "68vh", overflowY: "auto" }}>{children}</div>
      </div>
    </div>
  );
}

function Badge({ children, color }) {
  const map = { blue: ["#dbeafe", "#1d4ed8"], amber: ["#fef3c7", "#92400e"], green: ["#d1fae5", "#065f46"], gray: ["#f1f5f9", "#475569"] };
  const [bg, text] = map[color] || map.gray;
  return <span style={{ background: bg, color: text, fontSize: 11, fontWeight: 700, padding: "2px 10px", borderRadius: 20 }}>{children}</span>;
}

function Spinner() {
  return (
    <div style={{ display: "inline-block", width: 18, height: 18, border: "3px solid #e2e8f0", borderTop: "3px solid #6366f1", borderRadius: "50%", animation: "spin 0.7s linear infinite" }}>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

export default function App() {
  const [tab, setTab] = useState("checkin");
  const [visitors, setVisitors] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [syncErr, setSyncErr] = useState("");

  const [step, setStep] = useState(0);
  const [phone, setPhone] = useState("");
  const [phoneErr, setPhoneErr] = useState("");
  const [knownVisitor, setKnownVisitor] = useState(null);
  const [form, setForm] = useState({ name: "", email: "", company: "", address: "", phone: "" });
  const [purpose, setPurpose] = useState("");
  const [offForm, setOffForm] = useState({ host: "", department: "", reason: "" });
  const [intForm, setIntForm] = useState({ position: "", interviewer: "", resume: "" });
  const [checkoutId, setCheckoutId] = useState("");
  const [coMsg, setCoMsg] = useState("");
  const [logAuth, setLogAuth] = useState(false);
  const [logPass, setLogPass] = useState("");
  const [logErr, setLogErr] = useState("");
  const [logLoading, setLogLoading] = useState(false);
  const [sheetVisitors, setSheetVisitors] = useState([]);

  // Load today's visitors from sheet on mount (for checkout dropdown)
  useEffect(() => {
    async function load() {
      try {
        const rows = await sheetGet();
        if (Array.isArray(rows) && rows.length > 1) {
          const parsed = rows.slice(1).map(rowToVisitor);
          setVisitors(parsed);
        }
      } catch (e) {
        // offline or error — continue with empty
      }
      setLoaded(true);
    }
    load();
  }, []);

  async function loadSheetLog() {
    setLogLoading(true);
    setSyncErr("");
    try {
      const rows = await sheetGet();
      if (Array.isArray(rows) && rows.length > 1) {
        setSheetVisitors(rows.slice(1).map(rowToVisitor));
      } else {
        setSheetVisitors([]);
      }
    } catch (e) {
      setSyncErr("Google Sheet से कनेक्ट नहीं हो सका / Could not connect to Google Sheet.");
    }
    setLogLoading(false);
  }

  function lookupFromVisitors(ph) {
    return visitors.slice().reverse().find(v => v.phone === ph);
  }

  const ff = k => e => setForm(p => ({ ...p, [k]: e.target.value }));
  const of = k => e => setOffForm(p => ({ ...p, [k]: e.target.value }));
  const inf = k => e => setIntForm(p => ({ ...p, [k]: e.target.value }));

  function reset() {
    setStep(0); setPhone(""); setPhoneErr(""); setKnownVisitor(null);
    setForm({ name: "", email: "", company: "", address: "", phone: "" });
    setPurpose(""); setOffForm({ host: "", department: "", reason: "" });
    setIntForm({ position: "", interviewer: "", resume: "" });
    setSyncErr("");
  }

  function lookupPhone() {
    if (phone.length !== 10) { setPhoneErr("कृपया 10 अंकों का नंबर दर्ज करें / Enter a valid 10-digit number."); return; }
    const rec = lookupFromVisitors(phone);
    if (!rec) { setPhoneErr("कोई रिकॉर्ड नहीं मिला। पहली बार आगंतुक के रूप में चेक-इन करें। / No record found. Please register as first-time visitor."); return; }
    setKnownVisitor(rec);
    setForm({ name: rec.name, email: rec.email || "", company: rec.company || "", address: rec.address || "", phone });
    setPhoneErr(""); setStep("purpose");
  }

  async function checkin() {
    setSaving(true); setSyncErr("");
    const extra = purpose === "official"
      ? { host: offForm.host, department: offForm.department, reason: offForm.reason }
      : { position: intForm.position, interviewer: intForm.interviewer, resume: intForm.resume };
    const entry = {
      id: Date.now(),
      action: "checkin",
      name: form.name, phone: form.phone, email: form.email,
      company: form.company, address: form.address,
      purpose, ...extra,
      checkinTime: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      checkinDate: new Date().toLocaleDateString("en-IN"),
      checkedOut: false, checkoutTime: null,
    };
    try {
      await sheetPost(entry);
      setVisitors(v => [...v, entry]);
      setStep("success");
    } catch (e) {
      setSyncErr("सेव नहीं हो सका। इंटरनेट जांचें। / Could not save. Check internet connection.");
    }
    setSaving(false);
  }

  async function checkout() {
    if (!checkoutId) return;
    const v = inside.find(x => String(x.id) === String(checkoutId));
    if (!v) return;
    setSaving(true); setSyncErr("");
    const checkoutTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    try {
      await sheetPost({ action: "checkout", id: v.id, checkoutTime });
      setVisitors(prev => prev.map(x => String(x.id) === String(checkoutId)
        ? { ...x, checkedOut: true, checkoutTime }
        : x));
      setCheckoutId("");
      setCoMsg("✅ चेक-आउट सफल! / Visitor checked out successfully!");
      setTimeout(() => setCoMsg(""), 3000);
    } catch (e) {
      setSyncErr("चेक-आउट सेव नहीं हो सका / Could not save checkout.");
    }
    setSaving(false);
  }

  const today = new Date().toLocaleDateString("en-IN");
  const inside = visitors.filter(v => !v.checkedOut);
  const todayAll = visitors.filter(v => v.checkinDate === today);
  const outside = todayAll.filter(v => v.checkedOut);

  if (!loaded) return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#f0f4ff", fontFamily: "system-ui,sans-serif", gap: 16 }}>
      <Spinner />
      <div style={{ color: "#6366f1", fontWeight: 700, fontSize: 15 }}>Google Sheet से लोड हो रहा है... / Loading from Google Sheet...</div>
    </div>
  );

  return (
    <div style={{ minHeight: "100vh", background: "linear-gradient(135deg,#f0f4ff,#faf5ff)", fontFamily: "system-ui,-apple-system,sans-serif" }}>

      {/* Header */}
      <div style={{ background: "rgba(255,255,255,0.9)", borderBottom: "1px solid #e2e8f0", position: "sticky", top: 0, zIndex: 50 }}>
        <div style={{ maxWidth: 680, margin: "0 auto", padding: "14px 20px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: 20, fontWeight: 800, color: "#4f46e5", lineHeight: 1.2 }}>Visitor Pass</div>
            <div style={{ fontSize: 11, color: "#94a3b8" }}>आगंतुक प्रबंधन प्रणाली / Reception Management</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {saving && <Spinner />}
            <div style={{ background: "#f0fdf4", borderRadius: 20, padding: "6px 14px", display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#22c55e" }} />
              <span style={{ fontSize: 12, fontWeight: 700, color: "#15803d" }}>{inside.length} अंदर / inside</span>
            </div>
          </div>
        </div>
      </div>

      <div style={{ maxWidth: 680, margin: "0 auto", padding: "24px 16px" }}>

        {/* Tabs */}
        <div style={{ display: "flex", background: "#fff", borderRadius: 20, padding: 6, border: "1px solid #e2e8f0", marginBottom: 24, gap: 4 }}>
          {[["checkin","🟢 चेक-इन / Check In"],["checkout","🔴 चेक-आउट / Check Out"],["log","📋 आज का लॉग / Today's Log"]].map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)} style={{ flex: 1, padding: "10px 6px", borderRadius: 14, border: "none", cursor: "pointer", fontWeight: 700, fontSize: 12, fontFamily: "inherit", background: tab === id ? "#6366f1" : "transparent", color: tab === id ? "#fff" : "#64748b", lineHeight: 1.3 }}>
              {label}
            </button>
          ))}
        </div>

        {/* ── CHECK IN ── */}
        {tab === "checkin" && step === 0 && (
          <Card>
            <div style={{ textAlign: "center", padding: "32px 0" }}>
              <div style={{ fontSize: 56, marginBottom: 12 }}>👋</div>
              <div style={{ fontSize: 24, fontWeight: 800, color: "#1e293b", marginBottom: 4 }}>स्वागत है! / Welcome!</div>
              <div style={{ color: "#64748b", fontSize: 14, marginBottom: 28 }}>अपनी यात्रा दर्ज करने के लिए चेक-इन करें।<br />Please check in to register your visit.</div>
              <Btn onClick={() => setStep("firsttime")} full>चेक-इन शुरू करें / Start Check-In →</Btn>
            </div>
          </Card>
        )}

        {tab === "checkin" && step === "success" && (
          <Card>
            <div style={{ textAlign: "center", padding: "32px 0" }}>
              <div style={{ fontSize: 56, marginBottom: 12 }}>✅</div>
              <div style={{ fontSize: 22, fontWeight: 800, color: "#16a34a", marginBottom: 8 }}>चेक-इन सफल! / Check-In Successful!</div>
              <div style={{ color: "#64748b", fontSize: 14, marginBottom: 4 }}>स्वागत है, <strong>{form.name}</strong></div>
              <div style={{ color: "#94a3b8", fontSize: 13, marginBottom: 8 }}>आपकी यात्रा दर्ज कर ली गई है।<br />Your visit has been recorded in Google Sheet.</div>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 12, padding: "6px 14px", fontSize: 12, color: "#15803d", fontWeight: 600 }}>
                📊 Google Sheet में सेव हो गया / Saved to Google Sheet
              </div>
            </div>
          </Card>
        )}

        {/* ── CHECK OUT ── */}
        {tab === "checkout" && (
          <Card>
            <div style={{ fontSize: 20, fontWeight: 800, color: "#1e293b", marginBottom: 2 }}>चेक-आउट / Check Out</div>
            <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 20 }}>अंदर मौजूद आगंतुक चुनें / Select a visitor currently inside.</div>
            {syncErr && <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 12, padding: "10px 14px", color: "#dc2626", fontSize: 13, marginBottom: 14 }}>{syncErr}</div>}
            {inside.length === 0 ? (
              <div style={{ textAlign: "center", padding: "40px 0", color: "#94a3b8" }}>
                <div style={{ fontSize: 40, marginBottom: 10 }}>🏢</div>
                <div style={{ fontWeight: 600 }}>अभी कोई आगंतुक अंदर नहीं है / No visitors currently inside</div>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                <SelectField
                  label="आगंतुक चुनें / Select Visitor"
                  value={checkoutId}
                  onChange={e => setCheckoutId(e.target.value)}
                  options={inside.map(v => ({ value: v.id, label: `${v.name} · ${v.phone}` }))}
                  required
                />
                {checkoutId && (() => {
                  const v = inside.find(x => String(x.id) === String(checkoutId));
                  return v ? (
                    <div style={{ background: "#f0f4ff", border: "1px solid #c7d2fe", borderRadius: 14, padding: "14px 16px" }}>
                      <div style={{ fontWeight: 800, color: "#3730a3", fontSize: 15 }}>{v.name}</div>
                      <div style={{ color: "#64748b", fontSize: 13, marginTop: 2 }}>{v.company} · {v.phone}</div>
                      <div style={{ marginTop: 8, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                        <span style={{ fontSize: 12, color: "#64748b" }}>चेक-इन / In: {v.checkinTime}</span>
                        <Badge color={v.purpose === "official" ? "blue" : "amber"}>
                          {v.purpose === "official" ? "💼 आधिकारिक / Official" : "🧑‍💼 साक्षात्कार / Interview"}
                        </Badge>
                      </div>
                    </div>
                  ) : null;
                })()}
                {coMsg && <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 12, padding: "12px 16px", color: "#15803d", fontWeight: 600, fontSize: 14 }}>{coMsg}</div>}
                <Btn onClick={checkout} disabled={!checkoutId || saving} bg="#ef4444" full>
                  {saving ? "सेव हो रहा है... / Saving..." : "चेक-आउट की पुष्टि करें / Confirm Check Out"}
                </Btn>
              </div>
            )}
            {outside.length > 0 && (
              <div style={{ marginTop: 28 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#94a3b8", textTransform: "uppercase", letterSpacing: 1, marginBottom: 10 }}>आज चेक-आउट हुए / Checked Out Today</div>
                {outside.map(v => (
                  <div key={v.id} style={{ display: "flex", justifyContent: "space-between", background: "#f8fafc", borderRadius: 14, padding: "12px 16px", border: "1px solid #f1f5f9", marginBottom: 8 }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14, color: "#475569" }}>{v.name}</div>
                      <div style={{ fontSize: 12, color: "#94a3b8" }}>{v.company}</div>
                    </div>
                    <div style={{ textAlign: "right", fontSize: 12, color: "#94a3b8" }}>
                      <div>In: {v.checkinTime}</div>
                      <div>Out: {v.checkoutTime}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        )}

        {/* ── LOG (Password Protected + Live from Sheet) ── */}
        {tab === "log" && (
          !logAuth ? (
            <Card>
              <div style={{ textAlign: "center", padding: "16px 0 24px" }}>
                <div style={{ fontSize: 48, marginBottom: 12 }}>🔐</div>
                <div style={{ fontSize: 20, fontWeight: 800, color: "#1e293b", marginBottom: 4 }}>स्वामी पहुँच / Owner Access</div>
                <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 24 }}>यह अनुभाग केवल स्वामी के लिए है।<br />This section is restricted to the owner only.</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 12, maxWidth: 300, margin: "0 auto" }}>
                  <Input label="पासवर्ड / Password" type="password" value={logPass}
                    onChange={e => { setLogPass(e.target.value); setLogErr(""); }}
                    placeholder="अपना पासवर्ड दर्ज करें / Enter password" />
                  {logErr && <div style={{ color: "#ef4444", fontSize: 12 }}>{logErr}</div>}
                  <Btn full onClick={() => {
                    if (logPass === OWNER_PASSWORD) {
                      setLogAuth(true); setLogPass(""); setLogErr("");
                      loadSheetLog();
                    } else {
                      setLogErr("गलत पासवर्ड / Incorrect password. Please try again."); setLogPass("");
                    }
                  }}>प्रवेश करें / Enter</Btn>
                </div>
              </div>
            </Card>
          ) : (
            <Card>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                <div>
                  <div style={{ fontSize: 20, fontWeight: 800, color: "#1e293b" }}>आज के आगंतुक / Today's Visitors</div>
                  <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 2 }}>{today} · Google Sheet से लाइव / Live from Sheet</div>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <button onClick={loadSheetLog} style={{ background: "#f0f4ff", border: "1px solid #c7d2fe", borderRadius: 10, padding: "6px 12px", fontSize: 12, fontWeight: 700, color: "#4f46e5", cursor: "pointer", fontFamily: "inherit" }}>
                    🔄 ताज़ा करें / Refresh
                  </button>
                  <button onClick={() => { setLogAuth(false); setLogPass(""); setSheetVisitors([]); }} style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 10, padding: "6px 12px", fontSize: 12, fontWeight: 700, color: "#dc2626", cursor: "pointer", fontFamily: "inherit" }}>
                    🔒 लॉक करें / Lock
                  </button>
                </div>
              </div>

              {syncErr && <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 12, padding: "10px 14px", color: "#dc2626", fontSize: 13, marginBottom: 14 }}>{syncErr}</div>}

              {logLoading ? (
                <div style={{ textAlign: "center", padding: "40px 0", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
                  <Spinner />
                  <div style={{ color: "#94a3b8", fontSize: 13 }}>Google Sheet से लोड हो रहा है... / Loading from Sheet...</div>
                </div>
              ) : (() => {
                const logToday = sheetVisitors.filter(v => v.checkinDate === today);
                return logToday.length === 0 ? (
                  <div style={{ textAlign: "center", padding: "40px 0", color: "#94a3b8" }}>
                    <div style={{ fontSize: 40, marginBottom: 10 }}>📋</div>
                    <div style={{ fontWeight: 600 }}>आज कोई आगंतुक नहीं / No visitors recorded today</div>
                  </div>
                ) : (
                  <>
                    <div style={{ display: "flex", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
                      <div style={{ background: "#f0fdf4", borderRadius: 12, padding: "8px 16px", fontSize: 13, fontWeight: 700, color: "#15803d" }}>
                        कुल / Total: {logToday.length}
                      </div>
                      <div style={{ background: "#f0f4ff", borderRadius: 12, padding: "8px 16px", fontSize: 13, fontWeight: 700, color: "#4f46e5" }}>
                        अंदर / Inside: {logToday.filter(v => !v.checkedOut).length}
                      </div>
                      <div style={{ background: "#f8fafc", borderRadius: 12, padding: "8px 16px", fontSize: 13, fontWeight: 700, color: "#64748b" }}>
                        बाहर / Out: {logToday.filter(v => v.checkedOut).length}
                      </div>
                    </div>
                    {logToday.map((v, i) => (
                      <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", background: v.checkedOut ? "#f8fafc" : "#f0f4ff", border: `1px solid ${v.checkedOut ? "#f1f5f9" : "#c7d2fe"}`, borderRadius: 16, padding: "14px 18px", marginBottom: 10 }}>
                        <div style={{ display: "flex", gap: 12 }}>
                          <div style={{ width: 10, height: 10, borderRadius: "50%", marginTop: 5, background: v.checkedOut ? "#94a3b8" : "#22c55e", flexShrink: 0 }} />
                          <div>
                            <div style={{ fontWeight: 800, fontSize: 15, color: "#1e293b" }}>{v.name}</div>
                            <div style={{ fontSize: 12, color: "#64748b", marginTop: 1 }}>{v.phone} · {v.company}</div>
                            {v.department && <div style={{ fontSize: 12, color: "#64748b" }}>{v.department}</div>}
                            {v.host && <div style={{ fontSize: 12, color: "#64748b" }}>मिलने: {v.host} · {v.reason}</div>}
                            {v.position && <div style={{ fontSize: 12, color: "#64748b" }}>पद: {v.position} · {v.interviewer}</div>}
                            <div style={{ display: "flex", gap: 6, marginTop: 6, flexWrap: "wrap" }}>
                              <Badge color={v.purpose === "official" ? "blue" : "amber"}>
                                {v.purpose === "official" ? "💼 आधिकारिक" : "🧑‍💼 साक्षात्कार"}
                              </Badge>
                              <Badge color={v.checkedOut ? "gray" : "green"}>
                                {v.checkedOut ? "बाहर / Out" : "अंदर / Inside"}
                              </Badge>
                            </div>
                          </div>
                        </div>
                        <div style={{ textAlign: "right", fontSize: 12, color: "#94a3b8", flexShrink: 0 }}>
                          <div>In: {v.checkinTime}</div>
                          {v.checkoutTime && <div>Out: {v.checkoutTime}</div>}
                        </div>
                      </div>
                    ))}
                  </>
                );
              })()}
            </Card>
          )
        )}
      </div>

      {/* ══ MODALS ══ */}

      {step === "firsttime" && (
        <Modal title="पहली यात्रा? / First Visit?" icon="🏷️">
          <p style={{ fontSize: 14, color: "#64748b", marginBottom: 20 }}>क्या आप पहले हमसे मिलने आए हैं?<br /><span style={{ fontSize: 13 }}>Have you visited us before?</span></p>
          <div style={{ display: "flex", gap: 12 }}>
            <button onClick={() => setStep("lookup")} style={{ flex: 1, background: "#eff6ff", border: "2px solid #bfdbfe", borderRadius: 16, padding: "22px 12px", fontWeight: 700, fontSize: 13, color: "#1d4ed8", cursor: "pointer", fontFamily: "inherit", lineHeight: 1.6 }}>
              🔄 हां, पहले आ चुका हूं<br /><span style={{ fontSize: 11, fontWeight: 500 }}>Yes, returning visitor</span>
            </button>
            <button onClick={() => setStep("newform")} style={{ flex: 1, background: "#f5f3ff", border: "2px solid #ddd6fe", borderRadius: 16, padding: "22px 12px", fontWeight: 700, fontSize: 13, color: "#6d28d9", cursor: "pointer", fontFamily: "inherit", lineHeight: 1.6 }}>
              ✨ नहीं, पहली बार<br /><span style={{ fontSize: 11, fontWeight: 500 }}>No, first time</span>
            </button>
          </div>
        </Modal>
      )}

      {step === "lookup" && (
        <Modal title="वापस आए आगंतुक / Returning Visitor" icon="📱">
          <p style={{ fontSize: 13, color: "#64748b", marginBottom: 16 }}>अपना पंजीकृत मोबाइल नंबर दर्ज करें।<br /><span style={{ fontSize: 12 }}>Enter your registered phone number.</span></p>
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <Input label="मोबाइल नंबर / Phone Number" type="tel" value={phone}
              onChange={e => { setPhone(e.target.value.replace(/\D/g, "").slice(0, 10)); setPhoneErr(""); }}
              placeholder="10 अंकों का नंबर / 10-digit number" maxLen={10} required />
            {phoneErr && <div style={{ color: "#ef4444", fontSize: 12 }}>{phoneErr}</div>}
            <div style={{ display: "flex", gap: 10 }}>
              <Btn onClick={() => setStep("firsttime")} bg="#f1f5f9" color="#475569">← वापस / Back</Btn>
              <Btn onClick={lookupPhone} full>रिकॉर्ड खोजें / Find Record</Btn>
            </div>
          </div>
        </Modal>
      )}

      {step === "newform" && (
        <Modal title="नया पंजीकरण / New Registration" icon="📝">
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <Input label="पूरा नाम / Full Name" value={form.name} onChange={ff("name")} placeholder="अपना नाम लिखें / Your full name" required />
            <Input label="मोबाइल नंबर / Phone Number" type="tel" value={form.phone}
              onChange={e => setForm(p => ({ ...p, phone: e.target.value.replace(/\D/g, "").slice(0, 10) }))}
              placeholder="10 अंकों का नंबर" required />
            <Input label="ईमेल / Email Address" type="email" value={form.email} onChange={ff("email")} placeholder="you@company.com" required />
            <Input label="कंपनी / Company" value={form.company} onChange={ff("company")} placeholder="आप कहां से हैं / Where are you from?" />
            <Input label="पता / Address" value={form.address} onChange={ff("address")} placeholder="शहर, राज्य / City, State" />
            <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
              <Btn onClick={() => setStep("firsttime")} bg="#f1f5f9" color="#475569">← वापस / Back</Btn>
              <Btn full onClick={() => {
                if (!form.name.trim()) { alert("नाम आवश्यक है / Name is required."); return; }
                if (form.phone.length !== 10) { alert("10 अंकों का नंबर दर्ज करें / Enter a valid 10-digit phone."); return; }
                if (!form.email.trim()) { alert("ईमेल आवश्यक है / Email is required."); return; }
                setStep("purpose");
              }}>आगे बढ़ें / Continue →</Btn>
            </div>
          </div>
        </Modal>
      )}

      {step === "purpose" && (
        <Modal title="यात्रा का उद्देश्य / Purpose of Visit" icon="🎯">
          {knownVisitor && (
            <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 12, padding: "12px 14px", marginBottom: 16, fontSize: 13 }}>
              <strong style={{ color: "#15803d" }}>✅ रिकॉर्ड मिला / Record Found — </strong>
              <span style={{ color: "#374151" }}>{form.name}, {form.company}</span>
            </div>
          )}
          <p style={{ fontSize: 13, color: "#64748b", marginBottom: 16 }}>आज आने का कारण क्या है? / What brings you in today?</p>
          <div style={{ display: "flex", gap: 12 }}>
            <button onClick={() => { setPurpose("official"); setStep("official"); }}
              style={{ flex: 1, background: "#eff6ff", border: "2px solid #bfdbfe", borderRadius: 16, padding: "26px 12px", fontWeight: 700, fontSize: 13, color: "#1d4ed8", cursor: "pointer", fontFamily: "inherit", lineHeight: 1.8 }}>
              💼<br />आधिकारिक कार्य<br /><span style={{ fontSize: 11, fontWeight: 500 }}>Official Visit</span>
            </button>
            <button onClick={() => { setPurpose("interview"); setStep("interview"); }}
              style={{ flex: 1, background: "#fffbeb", border: "2px solid #fde68a", borderRadius: 16, padding: "26px 12px", fontWeight: 700, fontSize: 13, color: "#92400e", cursor: "pointer", fontFamily: "inherit", lineHeight: 1.8 }}>
              🧑‍💼<br />साक्षात्कार<br /><span style={{ fontSize: 11, fontWeight: 500 }}>Interview</span>
            </button>
          </div>
        </Modal>
      )}

      {step === "official" && (
        <Modal title="आधिकारिक भेंट / Official Visit" icon="💼">
          {syncErr && <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 12, padding: "10px 14px", color: "#dc2626", fontSize: 13, marginBottom: 12 }}>{syncErr}</div>}
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <SelectField label="विभाग / Department" value={offForm.department} onChange={of("department")} options={DEPARTMENTS} required />
            <Input label="जिनसे मिलना है / Person to Meet" value={offForm.host} onChange={of("host")} placeholder="उनका नाम लिखें / Enter their name" required />
            <Input label="मिलने का कारण / Reason for Visit" value={offForm.reason} onChange={of("reason")} placeholder="संक्षिप्त कारण / Brief purpose" required />
            <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
              <Btn onClick={() => setStep("purpose")} bg="#f1f5f9" color="#475569">← वापस / Back</Btn>
              <Btn full bg="#16a34a" disabled={saving} onClick={() => {
                if (!offForm.department || !offForm.host || !offForm.reason) { alert("कृपया सभी फ़ील्ड भरें / Please fill all required fields."); return; }
                checkin();
              }}>{saving ? "सेव हो रहा है... / Saving..." : "✓ चेक-इन पूर्ण करें / Complete Check-In"}</Btn>
            </div>
          </div>
        </Modal>
      )}

      {step === "interview" && (
        <Modal title="साक्षात्कार विवरण / Interview Details" icon="🧑‍💼">
          {syncErr && <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 12, padding: "10px 14px", color: "#dc2626", fontSize: 13, marginBottom: 12 }}>{syncErr}</div>}
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <Input label="आवेदित पद / Position Applied For" value={intForm.position} onChange={inf("position")} placeholder="जैसे: Sales Executive, Engineer" required />
            <Input label="साक्षात्कारकर्ता / Interviewer Name" value={intForm.interviewer} onChange={inf("interviewer")} placeholder="उनका नाम / Their name" required />
            <Input label="रेफरेंस आईडी / Reference ID" value={intForm.resume} onChange={inf("resume")} placeholder="वैकल्पिक / Optional" />
            <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
              <Btn onClick={() => setStep("purpose")} bg="#f1f5f9" color="#475569">← वापस / Back</Btn>
              <Btn full bg="#16a34a" disabled={saving} onClick={() => {
                if (!intForm.position || !intForm.interviewer) { alert("कृपया सभी आवश्यक फ़ील्ड भरें / Please fill all required fields."); return; }
                checkin();
              }}>{saving ? "सेव हो रहा है... / Saving..." : "✓ चेक-इन पूर्ण करें / Complete Check-In"}</Btn>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
