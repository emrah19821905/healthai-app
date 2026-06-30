import { useState, useEffect, useRef } from "react";

// ── Design tokens ──────────────────────────────────────────────────────────
const C = {
  bg: "#0D1117",
  panel: "#161B22",
  card: "#1C2330",
  border: "#30363D",
  accent: "#00C896",
  accentDim: "#00C89622",
  accentSoft: "#00C89644",
  warn: "#F0A500",
  danger: "#E05252",
  text: "#E6EDF3",
  muted: "#8B949E",
  purple: "#A371F7",
};

const styles = {
  app: {
    background: C.bg,
    minHeight: "100vh",
    fontFamily: "'Inter', system-ui, sans-serif",
    color: C.text,
    display: "flex",
    flexDirection: "column",
  },
  header: {
    background: C.panel,
    borderBottom: `1px solid ${C.border}`,
    padding: "12px 20px",
    display: "flex",
    alignItems: "center",
    gap: 12,
    position: "sticky",
    top: 0,
    zIndex: 100,
  },
  logo: {
    width: 34,
    height: 34,
    borderRadius: 10,
    background: `linear-gradient(135deg, ${C.accent}, #0087FF)`,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 18,
    flexShrink: 0,
  },
  appTitle: { fontSize: 17, fontWeight: 700, letterSpacing: "-0.3px" },
  appSub: { fontSize: 11, color: C.muted, marginTop: 1 },
  navBar: {
    display: "flex",
    background: C.panel,
    borderTop: `1px solid ${C.border}`,
    position: "sticky",
    bottom: 0,
    zIndex: 100,
  },
  navBtn: (active) => ({
    flex: 1,
    padding: "10px 4px",
    background: "none",
    border: "none",
    color: active ? C.accent : C.muted,
    fontSize: 10,
    cursor: "pointer",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 4,
    transition: "color 0.15s",
    borderTop: active ? `2px solid ${C.accent}` : "2px solid transparent",
  }),
  content: { flex: 1, padding: "16px", maxWidth: 520, width: "100%", margin: "0 auto", boxSizing: "border-box" },
  card: {
    background: C.card,
    border: `1px solid ${C.border}`,
    borderRadius: 14,
    padding: 16,
    marginBottom: 14,
  },
  cardTitle: { fontSize: 13, fontWeight: 600, color: C.muted, textTransform: "uppercase", letterSpacing: "0.6px", marginBottom: 12 },
  btn: (variant = "primary") => ({
    padding: "10px 18px",
    borderRadius: 10,
    border: "none",
    cursor: "pointer",
    fontWeight: 600,
    fontSize: 14,
    background: variant === "primary" ? C.accent : variant === "danger" ? C.danger : C.card,
    color: variant === "muted" ? C.muted : "#000",
    transition: "opacity 0.15s",
  }),
  input: {
    width: "100%",
    background: C.panel,
    border: `1px solid ${C.border}`,
    borderRadius: 10,
    padding: "10px 14px",
    color: C.text,
    fontSize: 14,
    outline: "none",
    boxSizing: "border-box",
  },
  tag: (color) => ({
    display: "inline-block",
    padding: "3px 10px",
    borderRadius: 20,
    fontSize: 11,
    fontWeight: 600,
    background: color + "22",
    color: color,
  }),
  chatMsg: (role) => ({
    display: "flex",
    justifyContent: role === "user" ? "flex-end" : "flex-start",
    marginBottom: 10,
  }),
  bubble: (role) => ({
    maxWidth: "82%",
    padding: "10px 14px",
    borderRadius: role === "user" ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
    background: role === "user" ? C.accent : C.card,
    color: role === "user" ? "#000" : C.text,
    fontSize: 13.5,
    lineHeight: 1.55,
    border: role === "assistant" ? `1px solid ${C.border}` : "none",
    whiteSpace: "pre-wrap",
  }),
  pulse: {
    display: "inline-flex",
    gap: 5,
    padding: "10px 14px",
    background: C.card,
    borderRadius: "18px 18px 18px 4px",
    border: `1px solid ${C.border}`,
  },
  dot: (delay) => ({
    width: 7, height: 7, borderRadius: "50%", background: C.accent,
    animation: "pulse 1.2s ease-in-out infinite",
    animationDelay: delay,
  }),
};

function today() {
  return new Date().toLocaleDateString("tr-TR");
}
function timeNow() {
  return new Date().toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
}

async function askClaude(messages, system) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: "claude-sonnet-4-6",
      max_tokens: 1000,
      system,
      messages,
    }),
  });
  const data = await res.json();
  return data.content?.map((b) => b.text || "").join("") || "Yanıt alınamadı.";
}

function ChatScreen() {
  const SYSTEM = `Sen HealthAI'ın yapay zeka destekli sağlık asistanısın. 
Türkçe konuşuyorsun. Kullanıcının semptomlarını dinle, genel sağlık bilgisi ver, 
doktora gidip gitmemesi gerektiği konusunda yönlendir. 
UYARI: Kesin teşhis koyma, sadece genel bilgi ver ve ciddi durumlarda doktora yönlendir.
Emojiler kullanarak yanıtları okunabilir yap. Kısa ve net ol.`;

  const [msgs, setMsgs] = useState([
    { role: "assistant", content: "👋 Merhaba! Ben HealthAI asistanınım.\n\nSemptomlarınızı, sağlık sorularınızı veya ilaç hakkında merak ettiklerinizi sorabilirsiniz. Nasıl yardımcı olabilirim?" },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef();

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, loading]);

  async function send() {
    const text = input.trim();
    if (!text || loading) return;
    const newMsgs = [...msgs, { role: "user", content: text }];
    setMsgs(newMsgs);
    setInput("");
    setLoading(true);
    try {
      const apiMsgs = newMsgs.map((m) => ({ role: m.role, content: m.content }));
      const reply = await askClaude(apiMsgs, SYSTEM);
      setMsgs([...newMsgs, { role: "assistant", content: reply }]);
    } catch {
      setMsgs([...newMsgs, { role: "assistant", content: "⚠️ Bağlantı hatası. Lütfen tekrar deneyin." }]);
    }
    setLoading(false);
  }

  const quickQ = ["Baş ağrım var", "Ateşim 38°C", "İlaç yan etkileri", "Doktora gitmeli miyim?"];

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 112px)" }}>
      <div style={{ flex: 1, overflowY: "auto", padding: 16 }}>
        {msgs.map((m, i) => (
          <div key={i} style={styles.chatMsg(m.role)}>
            <div style={styles.bubble(m.role)}>{m.content}</div>
          </div>
        ))}
        {loading && (
          <div style={styles.chatMsg("assistant")}>
            <div style={styles.pulse}>
              <span style={styles.dot("0s")} />
              <span style={styles.dot("0.2s")} />
              <span style={styles.dot("0.4s")} />
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <div style={{ padding: "8px 12px 4px", display: "flex", gap: 6, overflowX: "auto" }}>
        {quickQ.map((q) => (
          <button key={q} onClick={() => { setInput(q); }}
            style={{ ...styles.btn("muted"), fontSize: 12, padding: "6px 12px", whiteSpace: "nowrap", border: `1px solid ${C.border}` }}>
            {q}
          </button>
        ))}
      </div>

      <div style={{ padding: "8px 12px 12px", display: "flex", gap: 8 }}>
        <input
          style={{ ...styles.input, flex: 1 }}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder="Semptomunuzu yazın..."
        />
        <button onClick={send} style={{ ...styles.btn(), padding: "10px 16px", fontSize: 18, lineHeight: 1 }}>➤</button>
      </div>
    </div>
  );
}

function MedsScreen() {
  const [meds, setMeds] = useState([
    { id: 1, name: "Metformin 500mg", freq: "2x günde", time: "08:00 & 20:00", taken: false, stock: 14 },
    { id: 2, name: "Vitamin D3 1000IU", freq: "1x günde", time: "09:00", taken: true, stock: 30 },
  ]);
  const [form, setForm] = useState({ name: "", freq: "", time: "", stock: "" });
  const [adding, setAdding] = useState(false);
  const [aiTip, setAiTip] = useState("");
  const [tipLoading, setTipLoading] = useState(false);

  function toggle(id) {
    setMeds(meds.map((m) => m.id === id ? { ...m, taken: !m.taken } : m));
  }
  function addMed() {
    if (!form.name) return;
    setMeds([...meds, { ...form, id: Date.now(), taken: false, stock: parseInt(form.stock) || 0 }]);
    setForm({ name: "", freq: "", time: "", stock: "" });
    setAdding(false);
  }
  function deleteMed(id) { setMeds(meds.filter((m) => m.id !== id)); }

  async function getAiTip() {
    setTipLoading(true);
    const medList = meds.map((m) => m.name).join(", ");
    const tip = await askClaude(
      [{ role: "user", content: `Bu ilaçları kullanan biri için önemli hatırlatmalar ve etkileşim uyarıları ver (3 madde): ${medList}` }],
      "Kısa, net sağlık bilgisi ver. Türkçe. Emoji kullan."
    );
    setAiTip(tip);
    setTipLoading(false);
  }

  const takenCount = meds.filter((m) => m.taken).length;

  return (
    <div style={styles.content}>
      <div style={styles.card}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
          <p style={styles.cardTitle}>📅 {today()} — İlaç Takibi</p>
          <span style={styles.tag(takenCount === meds.length ? C.accent : C.warn)}>
            {takenCount}/{meds.length} alındı
          </span>
        </div>
        <div style={{ background: C.panel, borderRadius: 8, overflow: "hidden", marginBottom: 4 }}>
          <div style={{ height: 6, background: C.accent, width: `${meds.length ? (takenCount / meds.length) * 100 : 0}%`, transition: "width 0.3s" }} />
        </div>
      </div>

      {meds.map((m) => (
        <div key={m.id} style={{ ...styles.card, display: "flex", gap: 12, alignItems: "flex-start" }}>
          <button onClick={() => toggle(m.id)}
            style={{ width: 26, height: 26, borderRadius: 8, border: `2px solid ${m.taken ? C.accent : C.border}`, background: m.taken ? C.accent : "transparent", cursor: "pointer", flexShrink: 0, marginTop: 2, fontSize: 14, color: "#000", display: "flex", alignItems: "center", justifyContent: "center" }}>
            {m.taken ? "✓" : ""}
          </button>
          <div style={{ flex: 1 }}>
            <p style={{ fontWeight: 600, fontSize: 15, marginBottom: 3, textDecoration: m.taken ? "line-through" : "none", color: m.taken ? C.muted : C.text }}>{m.name}</p>
            <p style={{ fontSize: 12, color: C.muted }}>🕐 {m.time} · {m.freq}</p>
            {m.stock <= 7 && <span style={{ ...styles.tag(C.danger), marginTop: 4 }}>⚠ Stok: {m.stock} gün kaldı</span>}
          </div>
          <button onClick={() => deleteMed(m.id)} style={{ background: "none", border: "none", color: C.muted, cursor: "pointer", fontSize: 18, padding: 2 }}>×</button>
        </div>
      ))}

      {adding ? (
        <div style={styles.card}>
          <p style={styles.cardTitle}>Yeni İlaç Ekle</p>
          {[["name", "İlaç adı (örn: Aspirin 100mg)"], ["freq", "Sıklık (örn: 1x günde)"], ["time", "Saat (örn: 08:00)"], ["stock", "Stok (gün)"]].map(([k, ph]) => (
            <input key={k} style={{ ...styles.input, marginBottom: 8 }} placeholder={ph} value={form[k]}
              onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
          ))}
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={addMed} style={styles.btn()}>Ekle</button>
            <button onClick={() => setAdding(false)} style={styles.btn("muted")}>İptal</button>
          </div>
        </div>
      ) : (
        <button onClick={() => setAdding(true)} style={{ ...styles.btn("muted"), width: "100%", border: `1px dashed ${C.border}`, marginBottom: 14 }}>+ İlaç Ekle</button>
      )}

      <div style={styles.card}>
        <p style={styles.cardTitle}>🤖 AI İlaç Danışmanı</p>
        {aiTip ? <p style={{ fontSize: 13.5, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{aiTip}</p> :
          <p style={{ fontSize: 13, color: C.muted, marginBottom: 12 }}>İlaçlarınız hakkında AI'dan öneriler alın.</p>}
        <button onClick={getAiTip} style={styles.btn()} disabled={tipLoading}>
          {tipLoading ? "Analiz ediliyor..." : "İlaç Analizi Al"}
        </button>
      </div>
    </div>
  );
}

function TrackScreen() {
  const [water, setWater] = useState(4);
  const waterGoal = 8;
  const [sleep, setSleep] = useState("");
  const [bp, setBp] = useState({ sys: "", dia: "" });
  const [weight, setWeight] = useState("");
  const [logs, setLogs] = useState([
    { date: "28.06.2026", sleep: "7.5s", water: 7, bp: "120/80", weight: "72kg" },
    { date: "27.06.2026", sleep: "6s", water: 5, bp: "118/78", weight: "72.2kg" },
  ]);
  const [aiInsight, setAiInsight] = useState("");
  const [insightLoading, setInsightLoading] = useState(false);

  function saveLog() {
    const entry = {
      date: today(),
      sleep: sleep ? sleep + "s" : "-",
      water,
      bp: bp.sys && bp.dia ? `${bp.sys}/${bp.dia}` : "-",
      weight: weight ? weight + "kg" : "-",
    };
    setLogs([entry, ...logs]);
    setSleep(""); setBp({ sys: "", dia: "" }); setWeight("");
  }

  async function getInsight() {
    setInsightLoading(true);
    const data = logs.slice(0, 3).map((l) => `${l.date}: Uyku=${l.sleep}, Su=${l.water} bardak, KB=${l.bp}, Kilo=${l.weight}`).join("\n");
    const insight = await askClaude(
      [{ role: "user", content: `Son 3 günlük sağlık verilerim:\n${data}\n\nBu verilere göre sağlığım hakkında ne düşünüyorsun? Öneriler ver.` }],
      "Sağlık danışmanısın. Kısa, emoji'li, Türkçe yanıt ver. Ciddi anormallikleri vurgula."
    );
    setAiInsight(insight);
    setInsightLoading(false);
  }

  return (
    <div style={styles.content}>
      <div style={styles.card}>
        <p style={styles.cardTitle}>💧 Günlük Su Tüketimi</p>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
          {Array.from({ length: waterGoal }).map((_, i) => (
            <button key={i} onClick={() => setWater(i + 1)}
              style={{ width: 38, height: 38, borderRadius: 10, border: "none", cursor: "pointer", fontSize: 18, background: i < water ? "#0087FF33" : C.panel, transition: "background 0.15s" }}>
              💧
            </button>
          ))}
        </div>
        <p style={{ fontSize: 13, color: C.muted }}>{water}/{waterGoal} bardak — {water < waterGoal ? `${waterGoal - water} bardak daha iç` : "🎉 Hedef tamamlandı!"}</p>
        <div style={{ height: 6, background: C.panel, borderRadius: 4, marginTop: 8 }}>
          <div style={{ height: "100%", background: "#0087FF", borderRadius: 4, width: `${(water / waterGoal) * 100}%`, transition: "width 0.3s" }} />
        </div>
      </div>

      <div style={styles.card}>
        <p style={styles.cardTitle}>📊 Bugünkü Değerleri Kaydet</p>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 12 }}>
          <div>
            <p style={{ fontSize: 11, color: C.muted, marginBottom: 4 }}>Uyku (saat)</p>
            <input style={styles.input} type="number" placeholder="7.5" value={sleep} onChange={(e) => setSleep(e.target.value)} />
          </div>
          <div>
            <p style={{ fontSize: 11, color: C.muted, marginBottom: 4 }}>Kilo (kg)</p>
            <input style={styles.input} type="number" placeholder="70" value={weight} onChange={(e) => setWeight(e.target.value)} />
          </div>
          <div>
            <p style={{ fontSize: 11, color: C.muted, marginBottom: 4 }}>Sistolik (mmHg)</p>
            <input style={styles.input} type="number" placeholder="120" value={bp.sys} onChange={(e) => setBp({ ...bp, sys: e.target.value })} />
          </div>
          <div>
            <p style={{ fontSize: 11, color: C.muted, marginBottom: 4 }}>Diastolik (mmHg)</p>
            <input style={styles.input} type="number" placeholder="80" value={bp.dia} onChange={(e) => setBp({ ...bp, dia: e.target.value })} />
          </div>
        </div>
        <button onClick={saveLog} style={styles.btn()}>Kaydet</button>
      </div>

      {logs.length > 0 && (
        <div style={styles.card}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <p style={styles.cardTitle}>📋 Geçmiş</p>
            <button onClick={getInsight} style={{ ...styles.btn(), fontSize: 11, padding: "6px 12px" }} disabled={insightLoading}>
              {insightLoading ? "..." : "🤖 AI Analiz"}
            </button>
          </div>
          {aiInsight && <div style={{ background: C.accentDim, border: `1px solid ${C.accentSoft}`, borderRadius: 10, padding: 12, marginBottom: 12, fontSize: 13, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{aiInsight}</div>}
          {logs.slice(0, 5).map((l, i) => (
            <div key={i} style={{ borderBottom: i < logs.length - 1 ? `1px solid ${C.border}` : "none", paddingBottom: 10, marginBottom: 10 }}>
              <p style={{ fontWeight: 600, fontSize: 13, marginBottom: 4 }}>{l.date}</p>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                {[["😴", l.sleep], ["💧", l.water + " bardak"], ["❤️", l.bp], ["⚖️", l.weight]].map(([icon, val]) => (
                  <span key={icon} style={{ fontSize: 12, color: C.muted }}>{icon} {val}</span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function EmergencyScreen() {
  const emergencies = [
    { title: "🫀 Kalp Krizi", color: C.danger, steps: ["Hemen 112'yi arayın", "Kişiyi yatırın, rahat ettirin", "Aspirin var ise çiğneyin (doktor onayı gerekmez acilde)", "CPR gerekebilir — nabzı kontrol edin", "Ambulans gelene kadar yanından ayrılmayın"] },
    { title: "🧠 İnme (Felç)", color: "#E05252", steps: ["FAST testi: Yüz-Kol-Konuşma-Time(Zaman)", "Hemen 112'yi arayın", "Kişiyi rahat bir pozisyona alın", "Su veya yiyecek vermeyin", "Nöbet geçirirse zarar görmemesini sağlayın"] },
    { title: "🌡️ Yüksek Ateş", color: C.warn, steps: ["38.5°C üzeri: ateş düşürücü alın", "Bol su için", "Islak havlu ile serin tutun", "39.5°C üzeri: acile gidin", "Çocuklarda 38°C üzeri doktora gidin"] },
    { title: "😮 Nefes Darlığı", color: "#A371F7", steps: ["Dik oturun, öne hafif eğilin", "Sakin kalmaya çalışın", "Kıyafetleri gevşetin", "İnhaler var ise kullanın", "İyileşmiyorsa 112 arayın"] },
    { title: "🩸 Kesik/Yara", color: "#58A6FF", steps: ["Temiz bez ile bastırın", "Yarayı kalp seviyesi üzerinde tutun", "En az 10 dakika basınç uygulayın", "Derin veya kontrol edilemeyen kanama: 112", "Tetanoz aşı tarihinizi kontrol edin"] },
  ];

  const [open, setOpen] = useState(null);
  const [aiGuide, setAiGuide] = useState("");
  const [guideLoading, setGuideLoading] = useState(false);

  async function getAiGuide(title) {
    setGuideLoading(true);
    const guide = await askClaude(
      [{ role: "user", content: `${title} durumunda ne yapmalıyım? Detaylı ilk yardım rehberi ver.` }],
      "İlk yardım uzmanısın. Türkçe, adım adım, emoji ile açıkla. Acil servisi aramayı her zaman vurgula."
    );
    setAiGuide(guide);
    setGuideLoading(false);
  }

  return (
    <div style={styles.content}>
      <div style={{ ...styles.card, background: "#E0525220", border: `1px solid ${C.danger}`, marginBottom: 14 }}>
        <p style={{ fontWeight: 700, fontSize: 15, color: C.danger, marginBottom: 4 }}>🚨 Acil Durum: 112'yi Arayın</p>
        <p style={{ fontSize: 13, color: C.muted }}>Bu uygulama yalnızca yönlendirme amaçlıdır. Ciddi durumlarda mutlaka ambulans çağırın.</p>
      </div>

      {emergencies.map((e, i) => (
        <div key={i} style={{ ...styles.card, border: `1px solid ${open === i ? e.color : C.border}` }}>
          <button onClick={() => { setOpen(open === i ? null : i); setAiGuide(""); }}
            style={{ background: "none", border: "none", cursor: "pointer", color: C.text, width: "100%", textAlign: "left", display: "flex", justifyContent: "space-between", alignItems: "center", padding: 0 }}>
            <span style={{ fontWeight: 700, fontSize: 15 }}>{e.title}</span>
            <span style={{ color: e.color, fontSize: 18 }}>{open === i ? "▲" : "▼"}</span>
          </button>
          {open === i && (
            <div style={{ marginTop: 12 }}>
              {e.steps.map((s, j) => (
                <div key={j} style={{ display: "flex", gap: 10, alignItems: "flex-start", marginBottom: 8 }}>
                  <span style={{ ...styles.tag(e.color), minWidth: 24, textAlign: "center", flexShrink: 0 }}>{j + 1}</span>
                  <p style={{ fontSize: 13.5, lineHeight: 1.5 }}>{s}</p>
                </div>
              ))}
              <button onClick={() => getAiGuide(e.title)} style={{ ...styles.btn(), marginTop: 8, fontSize: 12 }} disabled={guideLoading}>
                {guideLoading ? "Yükleniyor..." : "🤖 AI'dan Detaylı Rehber Al"}
              </button>
              {aiGuide && <div style={{ marginTop: 12, background: C.accentDim, border: `1px solid ${C.accentSoft}`, borderRadius: 10, padding: 12, fontSize: 13, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{aiGuide}</div>}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function ProfileScreen() {
  const [profile, setProfile] = useState({ name: "Kullanıcı", age: "", blood: "", allergies: "", conditions: "" });
  const [saved, setSaved] = useState(false);
  const [aiSummary, setAiSummary] = useState("");
  const [sumLoading, setSumLoading] = useState(false);

  function save() { setSaved(true); setTimeout(() => setSaved(false), 2000); }

  async function getHealthSummary() {
    setSumLoading(true);
    const info = `İsim: ${profile.name}, Yaş: ${profile.age}, Kan grubu: ${profile.blood}, Alerji: ${profile.allergies}, Hastalıklar: ${profile.conditions}`;
    const summary = await askClaude(
      [{ role: "user", content: `Profil bilgilerim: ${info}. Bu profile göre önemli sağlık önerileri ve dikkat etmem gerekenler neler?` }],
      "Kişiselleştirilmiş sağlık danışmanısın. Türkçe, emoji'li, 3-4 madde halinde öner."
    );
    setAiSummary(summary);
    setSumLoading(false);
  }

  return (
    <div style={styles.content}>
      <div style={styles.card}>
        <div style={{ textAlign: "center", marginBottom: 16 }}>
          <div style={{ width: 64, height: 64, borderRadius: "50%", background: `linear-gradient(135deg, ${C.accent}, #0087FF)`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 30, margin: "0 auto 10px" }}>👤</div>
          <p style={{ fontWeight: 700, fontSize: 18 }}>{profile.name || "Profiliniz"}</p>
          {profile.blood && <span style={styles.tag(C.danger)}>Kan: {profile.blood}</span>}
        </div>
        <p style={styles.cardTitle}>Sağlık Bilgileri</p>
        {[
          ["name", "Ad Soyad", "text"],
          ["age", "Yaş", "number"],
          ["blood", "Kan Grubu (örn: A+)", "text"],
          ["allergies", "Alerjiler", "text"],
          ["conditions", "Kronik Hastalıklar", "text"],
        ].map(([k, label, type]) => (
          <div key={k} style={{ marginBottom: 10 }}>
            <p style={{ fontSize: 11, color: C.muted, marginBottom: 4 }}>{label}</p>
            <input style={styles.input} type={type} value={profile[k]} onChange={(e) => setProfile({ ...profile, [k]: e.target.value })} />
          </div>
        ))}
        <button onClick={save} style={styles.btn()}>{saved ? "✓ Kaydedildi!" : "Profili Kaydet"}</button>
      </div>

      <div style={styles.card}>
        <p style={styles.cardTitle}>🤖 Kişisel Sağlık Analizi</p>
        {aiSummary ? <p style={{ fontSize: 13.5, lineHeight: 1.65, whiteSpace: "pre-wrap", marginBottom: 10 }}>{aiSummary}</p> :
          <p style={{ fontSize: 13, color: C.muted, marginBottom: 12 }}>Profilinize göre kişisel sağlık önerileri alın.</p>}
        <button onClick={getHealthSummary} style={styles.btn()} disabled={sumLoading}>
          {sumLoading ? "Analiz ediliyor..." : "Analiz Başlat"}
        </button>
      </div>
    </div>
  );
}

const TABS = [
  { id: "chat", icon: "🤖", label: "Asistan" },
  { id: "meds", icon: "💊", label: "İlaçlar" },
  { id: "track", icon: "📊", label: "Takip" },
  { id: "emergency", icon: "🚨", label: "Acil" },
  { id: "profile", icon: "👤", label: "Profil" },
];

export default function App() {
  const [tab, setTab] = useState("chat");

  const screens = { chat: <ChatScreen />, meds: <MedsScreen />, track: <TrackScreen />, emergency: <EmergencyScreen />, profile: <ProfileScreen /> };

  return (
    <>
      <style>{`
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { background: ${C.bg}; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: ${C.border}; border-radius: 2px; }
        @keyframes pulse { 0%,80%,100%{opacity:0.3;transform:scale(0.8)} 40%{opacity:1;transform:scale(1)} }
        input::placeholder { color: ${C.muted}; }
        input:focus { border-color: ${C.accent} !important; }
      `}</style>
      <div style={styles.app}>
        <header style={styles.header}>
          <div style={styles.logo}>⚕</div>
          <div>
            <p style={styles.appTitle}>HealthAI</p>
            <p style={styles.appSub}>Yapay Zeka Destekli Sağlık Asistanı</p>
          </div>
          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: C.accent }} />
            <span style={{ fontSize: 11, color: C.muted }}>Çevrimiçi</span>
          </div>
        </header>

        <main style={{ flex: 1, overflow: "auto" }}>
          {tab === "chat" ? <ChatScreen /> : <div style={styles.content}>{screens[tab]}</div>}
          {tab !== "chat" && screens[tab]}
        </main>

        <nav style={styles.navBar}>
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} style={styles.navBtn(tab === t.id)}>
              <span style={{ fontSize: 20 }}>{t.icon}</span>
              <span>{t.label}</span>
            </button>
          ))}
        </nav>
      </div>
    </>
  );
}
