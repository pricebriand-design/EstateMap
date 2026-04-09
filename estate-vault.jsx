import { useState, useEffect, useRef, useCallback } from "react";

/* ─── STORAGE ─── */
const KEYS = { docs: "ev-docs", settings: "ev-settings", onboarded: "ev-onboarded" };

async function load(key, fallback) {
  try {
    if (!window.storage) return fallback;
    const r = await window.storage.get(key);
    return r && r.value ? JSON.parse(r.value) : fallback;
  } catch { return fallback; }
}

async function save(key, data) {
  try {
    if (!window.storage) return;
    await window.storage.set(key, JSON.stringify(data));
  } catch (e) { console.warn("save failed", e); }
}

/* ─── TOKENS ─── */
const T = {
  bg:"#0C0B0A",bgCard:"#161514",bgEl:"#1E1D1B",bgH:"#252320",
  bdr:"#2A2825",bdrL:"#333028",
  gold:"#C9A84C",goldL:"#E2C97E",goldD:"#8B6914",
  txt:"#F0ECE2",txM:"#9C9585",txD:"#6B6459",txG:"#D4B85C",
  grn:"#5CB87A",grnBg:"#5CB87A15",grnBd:"#5CB87A30",
  amb:"#D4A03C",ambBg:"#D4A03C15",ambBd:"#D4A03C30",
  red:"#C75C5C",redBg:"#C75C5C15",redBd:"#C75C5C30",
  blu:"#5C8BC7",bluBg:"#5C8BC715",
};

/* ─── DATA ─── */
const CATS = [
  {id:"wills",label:"Last Will & Testament",icon:"📜",desc:"Final wishes for asset distribution"},
  {id:"trusts",label:"Trusts",icon:"🏛",desc:"Revocable, irrevocable, and special-purpose trusts"},
  {id:"poa_fin",label:"Financial POA",icon:"⚖️",desc:"Authority to manage financial affairs"},
  {id:"poa_health",label:"Healthcare POA",icon:"🩺",desc:"Authority to make medical decisions"},
  {id:"directive",label:"Advance Directives",icon:"📋",desc:"Living will and end-of-life preferences"},
  {id:"insurance",label:"Life Insurance",icon:"🛡",desc:"Term, whole life, and group policies"},
  {id:"deeds",label:"Deeds & Titles",icon:"🏠",desc:"Real estate, vehicle, and property titles"},
  {id:"beneficiary",label:"Beneficiary Designations",icon:"👥",desc:"IRA, 401(k), and account beneficiaries"},
  {id:"business",label:"Business Succession",icon:"🏢",desc:"Operating agreements, buy-sell, succession plans"},
  {id:"tax",label:"Tax & Financial Records",icon:"📊",desc:"Returns, statements, and gift tax filings"},
  {id:"digital",label:"Digital Assets",icon:"🔐",desc:"Crypto, online accounts, digital property"},
  {id:"letters",label:"Letters of Intent",icon:"✉️",desc:"Personal instructions not in will"},
  {id:"guardian",label:"Guardianship",icon:"🧒",desc:"Minor children and dependent care"},
  {id:"funeral",label:"Funeral & Burial",icon:"🕊",desc:"Prepaid plans and preferences"},
  {id:"other",label:"Other",icon:"📁",desc:"Supporting documentation"},
];

const INIT_DOCS = [
  {id:"1",name:"Smith Family Revocable Living Trust",cat:"trusts",type:"pdf",size:"2.4 MB",added:"2026-01-15",modified:"2026-03-10",status:"current",pages:34,notes:"Amended March 2026. Successor trustee: Sarah Smith.",atty:"David Chen, Esq.",firm:"Chen & Associates",provisions:["Successor trustee: Sarah Smith","Pour-over for unfunded assets","Special needs trust for minors"],bens:["Sarah Smith (spouse)","Emma Smith (child)","Liam Smith (child)"]},
  {id:"2",name:"Last Will and Testament — James Smith",cat:"wills",type:"docx",size:"890 KB",added:"2025-08-22",modified:"2025-08-22",status:"current",pages:12,notes:"Signed August 2025. Original at attorney's office. Pour-over to trust.",atty:"David Chen, Esq.",firm:"Chen & Associates",provisions:["Executor: Sarah Smith","Alternate: Michael Smith","Pour-over to revocable trust"],bens:["Smith Family Trust"]},
  {id:"3",name:"Durable Power of Attorney — Financial",cat:"poa_fin",type:"pdf",size:"1.1 MB",added:"2025-08-22",modified:"2025-08-22",status:"current",pages:8,notes:"Agent: Sarah Smith. Springing — effective upon incapacity.",atty:"David Chen, Esq.",firm:"Chen & Associates",provisions:["Agent: Sarah Smith","Springing — two physician certifications","Real estate transaction authority"],bens:[]},
  {id:"4",name:"Healthcare Power of Attorney",cat:"poa_health",type:"pdf",size:"560 KB",added:"2025-08-22",modified:"2025-08-22",status:"current",pages:6,notes:"Agent: Sarah Smith. HIPAA authorization included.",atty:"David Chen, Esq.",firm:"Chen & Associates",provisions:["Agent: Sarah Smith","HIPAA authorization","Mental health decisions included"],bens:[]},
  {id:"5",name:"Living Will / Advance Directive",cat:"directive",type:"pdf",size:"320 KB",added:"2025-08-22",modified:"2025-08-22",status:"current",pages:4,notes:"No extraordinary measures. DNR documented. Organ donation: Yes.",atty:"David Chen, Esq.",firm:"Chen & Associates",provisions:["No extraordinary measures","DNR preference","Organ donation: Yes"],bens:[]},
  {id:"6",name:"Northwestern Mutual — $1M Term Life",cat:"insurance",type:"pdf",size:"3.8 MB",added:"2024-11-05",modified:"2024-11-05",status:"review",pages:45,notes:"Policy #NWM-4428891. Beneficiary may predate trust — review needed.",atty:"",firm:"Northwestern Mutual",provisions:["$1M death benefit","20-year level term","Premium: $89/month"],bens:["Sarah Smith (primary)","Children equally (contingent)"]},
  {id:"7",name:"Residence Deed — 742 Maple Drive",cat:"deeds",type:"pdf",size:"1.5 MB",added:"2025-02-14",modified:"2025-02-14",status:"current",pages:3,notes:"Titled in trust. Recorded Feb 2025, Delaware County OH.",atty:"David Chen, Esq.",firm:"Chen & Associates",provisions:["Transferred to Smith Family Trust","Recorded Delaware County OH"],bens:[]},
  {id:"8",name:"Vanguard IRA — Beneficiary Designation",cat:"beneficiary",type:"pdf",size:"210 KB",added:"2025-09-01",modified:"2025-09-01",status:"current",pages:2,notes:"Updated Sep 2025 to align with trust.",atty:"",firm:"Vanguard",provisions:["Primary: Sarah Smith (100%)","Contingent: children equally","Per stirpes"],bens:["Sarah Smith (primary)","Emma Smith (contingent)","Liam Smith (contingent)"]},
  {id:"9",name:"Fidelity 401(k) — Beneficiary Designation",cat:"beneficiary",type:"docx",size:"180 KB",added:"2024-06-15",modified:"2024-06-15",status:"review",pages:2,notes:"Predates trust creation — needs update.",atty:"",firm:"Fidelity",provisions:["Primary: Sarah Smith (100%)","No contingent listed","Pre-trust — review needed"],bens:["Sarah Smith (primary)"]},
  {id:"10",name:"2025 Federal Tax Return",cat:"tax",type:"pdf",size:"4.2 MB",added:"2026-04-01",modified:"2026-04-01",status:"current",pages:28,notes:"Includes Form 8606 for Roth conversion. RSU income on W-2.",atty:"",firm:"",provisions:["Form 8606 — Roth conversion","RSU vesting income"],bens:[]},
  {id:"11",name:"Digital Asset Inventory",cat:"digital",type:"docx",size:"45 KB",added:"2026-02-20",modified:"2026-03-15",status:"current",pages:3,notes:"Online accounts, crypto, subscriptions. Access in encrypted vault.",atty:"",firm:"",provisions:["Crypto wallets documented","Email & social listed","Password vault reference"],bens:[]},
  {id:"12",name:"Guardianship — Minor Children",cat:"guardian",type:"pdf",size:"290 KB",added:"2025-08-22",modified:"2025-08-22",status:"current",pages:4,notes:"Nominates Michael & Jennifer Smith for Emma and Liam.",atty:"David Chen, Esq.",firm:"Chen & Associates",provisions:["Primary: Michael & Jennifer Smith","Alternate: Lisa & Tom Davis"],bens:["Emma Smith","Liam Smith"]},
];

const INIT_SETTINGS = {
  owner:{name:"James Robert Smith",email:"james@smithfamily.com",phone:"(614) 555-0142",state:"Ohio"},
  attorney:{name:"David Chen, Esq.",firm:"Chen & Associates",phone:"(614) 555-0199",email:"dchen@chenlaw.com"},
  contacts:[{name:"Sarah Smith",role:"Spouse / Co-Trustee",access:"Full"},{name:"David Chen, Esq.",role:"Attorney",access:"Read Only"},{name:"Michael Smith",role:"Alt. Executor",access:"Emergency"}],
};

const ST = {current:{l:"Current",c:T.grn,bg:T.grnBg,bd:T.grnBd},review:{l:"Review Needed",c:T.amb,bg:T.ambBg,bd:T.ambBd},expired:{l:"Expired",c:T.red,bg:T.redBg,bd:T.redBd},draft:{l:"Draft",c:T.blu,bg:T.bluBg,bd:`${T.blu}30`}};
const FT = {pdf:{l:"PDF",c:"#E05555"},docx:{l:"DOCX",c:"#4A8FE7"},xlsx:{l:"XLSX",c:"#4AAF6E"},img:{l:"IMG",c:"#A85CE0"}};
const fmt = d => { try { return new Date(d+"T12:00:00").toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"}); } catch { return d; } };
const fmtS = d => { try { return new Date(d+"T12:00:00").toLocaleDateString("en-US",{month:"short",year:"numeric"}); } catch { return d; } };
const today = () => new Date().toISOString().split("T")[0];

/* ─── MICRO COMPONENTS ─── */
const Badge = ({s}) => { const x=ST[s]||ST.current; return <span style={{display:"inline-flex",alignItems:"center",gap:5,padding:"3px 10px",borderRadius:6,fontSize:11,fontWeight:600,fontFamily:"var(--s)",background:x.bg,color:x.c,border:`1px solid ${x.bd}`}}><span style={{width:5,height:5,borderRadius:"50%",background:x.c,opacity:.8}}/>{x.l}</span>; };
const Chip = ({t}) => { const f=FT[t]||FT.pdf; return <span style={{padding:"2px 8px",borderRadius:4,fontSize:10,fontWeight:700,fontFamily:"var(--m)",color:f.c,background:`${f.c}15`,border:`1px solid ${f.c}25`}}>{f.l}</span>; };

const Btn = ({children,v="primary",sz="md",onClick,off,...p}) => {
  const b={cursor:off?"not-allowed":"pointer",border:"none",fontFamily:"var(--s)",fontWeight:600,transition:"all .2s",opacity:off?.5:1,display:"inline-flex",alignItems:"center",gap:6,borderRadius:8};
  const szs={sm:{padding:"6px 14px",fontSize:12},md:{padding:"9px 20px",fontSize:13},lg:{padding:"12px 28px",fontSize:14}};
  const vs={primary:{background:`linear-gradient(135deg,${T.gold},${T.goldL})`,color:T.bg,boxShadow:`0 2px 12px ${T.gold}30`},secondary:{background:T.bgEl,color:T.txM,border:`1px solid ${T.bdr}`},ghost:{background:"transparent",color:T.txM},danger:{background:T.redBg,color:T.red,border:`1px solid ${T.redBd}`}};
  return <button onClick={off?undefined:onClick} style={{...b,...szs[sz],...vs[v]}} {...p}>{children}</button>;
};

function Inp({label,val,set,...p}) {
  return <label style={{display:"block"}}>
    {label&&<span style={{fontFamily:"var(--s)",fontSize:11,fontWeight:600,color:T.txM,textTransform:"uppercase",letterSpacing:".08em",display:"block",marginBottom:6}}>{label}</span>}
    <input value={val||""} onChange={e=>set(e.target.value)} style={{width:"100%",padding:"10px 14px",borderRadius:8,border:`1px solid ${T.bdr}`,background:T.bgCard,fontFamily:"var(--s)",fontSize:14,color:T.txt,outline:"none"}} {...p}/>
  </label>;
}

function Sel({label,val,set,children}) {
  return <label style={{display:"block"}}>
    {label&&<span style={{fontFamily:"var(--s)",fontSize:11,fontWeight:600,color:T.txM,textTransform:"uppercase",letterSpacing:".08em",display:"block",marginBottom:6}}>{label}</span>}
    <select value={val} onChange={e=>set(e.target.value)} style={{width:"100%",padding:"10px 14px",borderRadius:8,border:`1px solid ${T.bdr}`,background:T.bgCard,fontFamily:"var(--s)",fontSize:13,color:T.txt,outline:"none"}}>{children}</select>
  </label>;
}

function Mod({open,close,title,sub,w=560,children}) {
  if(!open) return null;
  return <div onClick={close} style={{position:"fixed",inset:0,background:"rgba(0,0,0,.7)",backdropFilter:"blur(8px)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:1000,padding:20}}>
    <div onClick={e=>e.stopPropagation()} style={{background:T.bgCard,borderRadius:20,maxWidth:w,width:"100%",maxHeight:"88vh",overflow:"auto",boxShadow:"0 32px 64px rgba(0,0,0,.5)",border:`1px solid ${T.bdrL}`}}>
      <div style={{padding:"24px 28px 16px",borderBottom:`1px solid ${T.bdr}`,display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
        <div><h2 style={{fontFamily:"var(--d)",fontSize:22,fontWeight:500,color:T.txt}}>{title}</h2>{sub&&<p style={{fontFamily:"var(--s)",fontSize:13,color:T.txD,marginTop:4}}>{sub}</p>}</div>
        <button onClick={close} style={{background:"none",border:"none",color:T.txD,fontSize:20,cursor:"pointer",padding:"4px 8px"}}>✕</button>
      </div>
      <div style={{padding:"20px 28px 28px"}}>{children}</div>
    </div>
  </div>;
}

/* ─── APP ─── */
export default function EstateVault() {
  const [docs, setDocs] = useState(INIT_DOCS);
  const [sett, setSett] = useState(INIT_SETTINGS);
  const [loaded, setLoaded] = useState(true);
  const [view, setView] = useState("dash");
  const [filt, setFilt] = useState("all");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("added");
  const [lay, setLay] = useState("grid");
  const [sel, setSel] = useState(null);
  const [upOpen, setUpOpen] = useState(false);
  const [uf, setUf] = useState({name:"",cat:"other",notes:"",type:"pdf",atty:"",firm:"",provs:"",bens:""});
  const [boarding, setBoarding] = useState(true);
  const [bStep, setBStep] = useState(0);
  const [sidebar, setSidebar] = useState(true);
  const [eNotes, setENotes] = useState(false);
  const [tNotes, setTNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const fr = useRef(null);
  const timer = useRef(null);

  // Load
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [d, s, o] = await Promise.all([load(KEYS.docs, null), load(KEYS.settings, INIT_SETTINGS), load(KEYS.onboarded, false)]);
      if (cancelled) return;
      if (d) setDocs(d);
      setSett(s);
      setBoarding(!o);
      setLoaded(true);
    })();
    return () => { cancelled = true; };
  }, []);

  // Persist helper
  const persist = useCallback((newDocs) => {
    setDocs(newDocs);
    setSaving(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => { await save(KEYS.docs, newDocs); setSaving(false); }, 500);
  }, []);

  const persistSett = useCallback(async (s) => { setSett(s); await save(KEYS.settings, s); }, []);

  // Derived
  const filtered = docs
    .filter(d => filt === "all" || d.cat === filt)
    .filter(d => { if (!q) return true; const l = q.toLowerCase(); return d.name.toLowerCase().includes(l) || d.notes.toLowerCase().includes(l) || (d.atty||"").toLowerCase().includes(l); })
    .sort((a, b) => { if (sort === "name") return a.name.localeCompare(b.name); if (sort === "status") return a.status.localeCompare(b.status); return new Date(b.added) - new Date(a.added); });

  const nReview = docs.filter(d => d.status === "review").length;
  const nCats = new Set(docs.map(d => d.cat)).size;
  const allBens = [...new Set(docs.flatMap(d => d.bens || []))];
  const allAtty = [...new Set(docs.map(d => d.atty).filter(Boolean))];
  const timeline = [...docs].sort((a, b) => new Date(b.modified) - new Date(a.modified));

  // Handlers
  const addDoc = () => {
    if (!uf.name.trim()) return;
    const nd = { id: Date.now().toString(), name: uf.name, cat: uf.cat, type: uf.type, size: "—", added: today(), modified: today(), status: "current", pages: 0, notes: uf.notes, atty: uf.atty, firm: uf.firm, provisions: uf.provs ? uf.provs.split("\n").filter(Boolean) : [], bens: uf.bens ? uf.bens.split(",").map(s => s.trim()).filter(Boolean) : [] };
    persist([nd, ...docs]);
    setUf({ name: "", cat: "other", notes: "", type: "pdf", atty: "", firm: "", provs: "", bens: "" });
    setUpOpen(false);
  };

  const delDoc = id => { persist(docs.filter(d => d.id !== id)); setSel(null); };
  const saveNotes = () => { const u = docs.map(d => d.id === sel.id ? { ...d, notes: tNotes, modified: today() } : d); persist(u); setSel(p => ({ ...p, notes: tNotes })); setENotes(false); };
  const chgStatus = (id, ns) => { const u = docs.map(d => d.id === id ? { ...d, status: ns, modified: today() } : d); persist(u); setSel(p => p && p.id === id ? { ...p, status: ns } : p); };
  const resetVault = async () => { try { if(window.storage){await window.storage.delete(KEYS.docs);await window.storage.delete(KEYS.settings);await window.storage.delete(KEYS.onboarded);} } catch{} setDocs(INIT_DOCS); setSett(INIT_SETTINGS); setBoarding(true); setBStep(0); setView("dash"); };
  const finishOnboard = async () => { setBoarding(false); await save(KEYS.onboarded, true); };

  const CSS = `@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@300;400;500;600&family=Outfit:wght@300;400;500;600;700&family=IBM+Plex+Mono:wght@400;500&display=swap');
:root{--d:'Cormorant Garamond',Georgia,serif;--s:'Outfit',system-ui,sans-serif;--m:'IBM Plex Mono',monospace}
*{box-sizing:border-box;margin:0;padding:0}
::-webkit-scrollbar{width:5px}::-webkit-scrollbar-thumb{background:${T.bdr};border-radius:3px}
@keyframes fadeIn{from{opacity:0}to{opacity:1}}
@keyframes slideUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
@keyframes glow{0%,100%{opacity:.3}50%{opacity:.55}}
.hl{transition:all .22s cubic-bezier(.16,1,.3,1)}.hl:hover{transform:translateY(-2px);box-shadow:0 10px 32px rgba(0,0,0,.3)}
.hr{transition:background .12s;cursor:pointer}.hr:hover{background:${T.bgH}!important}
.ni{transition:all .12s;cursor:pointer;border:none;width:100%;text-align:left;background:transparent}.ni:hover{background:${T.bgH}}
textarea{resize:vertical}`;

  // Loading
  if (!loaded) return <div style={{minHeight:"100vh",background:T.bg,display:"flex",alignItems:"center",justifyContent:"center"}}><style>{CSS}</style><div style={{textAlign:"center"}}><div style={{fontSize:32,marginBottom:12}}>⚜️</div><div style={{fontFamily:"var(--s)",fontSize:14,color:T.txD}}>Loading vault...</div></div></div>;

  // Onboarding
  if (boarding) {
    const steps = [
      { t: "Welcome to Estate Vault", s: "Your digital estate planning command center. Organize, track, and manage every critical document in one secure place.", i: "⚜️" },
      { t: "Smart Document Management", s: "Catalog wills, trusts, powers of attorney, insurance, and more. Track key provisions, beneficiaries, and review dates.", i: "📄" },
      { t: "Never Miss a Review", s: "Visual alerts when beneficiary designations need updating or documents haven't been reviewed. Stay ahead of life changes.", i: "🔔" },
      { t: "Persistent & Secure", s: "All documents and settings save automatically and persist across sessions. Your vault is always here when you return.", i: "💾" },
    ];
    const st = steps[bStep];
    return (
      <div style={{ minHeight: "100vh", background: T.bg, display: "flex", alignItems: "center", justifyContent: "center", padding: 20, position: "relative", overflow: "hidden" }}>
        <style>{CSS}</style>
        <div style={{ position: "absolute", width: 500, height: 500, borderRadius: "50%", background: `radial-gradient(circle, ${T.gold}08, transparent 70%)`, top: "-15%", right: "-8%", animation: "glow 6s ease-in-out infinite" }} />
        <div style={{ position: "absolute", inset: 0, opacity: .03, backgroundImage: `linear-gradient(${T.gold} 1px, transparent 1px), linear-gradient(90deg, ${T.gold} 1px, transparent 1px)`, backgroundSize: "60px 60px" }} />
        <div style={{ textAlign: "center", maxWidth: 500, position: "relative", animation: "slideUp .6s cubic-bezier(.16,1,.3,1)" }}>
          <div style={{ width: 80, height: 80, borderRadius: 22, background: `linear-gradient(135deg, ${T.gold}20, ${T.gold}08)`, border: `1px solid ${T.gold}30`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 36, margin: "0 auto 28px", boxShadow: `0 0 50px ${T.gold}15` }}>{st.i}</div>
          <h1 style={{ fontFamily: "var(--d)", fontSize: 38, fontWeight: 400, color: T.txt, letterSpacing: "-.03em", marginBottom: 14, lineHeight: 1.15 }}>{st.t}</h1>
          <p style={{ fontFamily: "var(--s)", fontSize: 15, color: T.txM, lineHeight: 1.8, maxWidth: 400, margin: "0 auto 40px" }}>{st.s}</p>
          <div style={{ display: "flex", gap: 8, justifyContent: "center", marginBottom: 32 }}>
            {steps.map((_, i) => <div key={i} onClick={() => setBStep(i)} style={{ width: i === bStep ? 28 : 8, height: 8, borderRadius: 4, background: i === bStep ? T.gold : T.bdr, transition: "all .3s", cursor: "pointer" }} />)}
          </div>
          <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
            {bStep > 0 && <Btn v="secondary" onClick={() => setBStep(p => p - 1)}>Back</Btn>}
            {bStep < steps.length - 1 ? <Btn onClick={() => setBStep(p => p + 1)}>Continue</Btn> : <Btn sz="lg" onClick={finishOnboard}>Enter Your Vault</Btn>}
          </div>
          <button onClick={finishOnboard} style={{ background: "none", border: "none", color: T.txD, fontFamily: "var(--s)", fontSize: 13, marginTop: 22, cursor: "pointer" }}>Skip intro</button>
        </div>
      </div>
    );
  }

  const nav = [{ id: "dash", l: "Dashboard", i: "◈" }, { id: "docs", l: "Documents", i: "◇" }, { id: "time", l: "Timeline", i: "◆" }, { id: "check", l: "Checklist", i: "☐" }, { id: "sett", l: "Settings", i: "⚙" }];

  return (
    <div style={{ minHeight: "100vh", background: T.bg, color: T.txt, display: "flex" }}>
      <style>{CSS}</style>

      {/* SIDEBAR */}
      <aside style={{ width: sidebar ? 240 : 64, minHeight: "100vh", background: T.bgCard, borderRight: `1px solid ${T.bdr}`, display: "flex", flexDirection: "column", transition: "width .3s", flexShrink: 0, overflow: "hidden" }}>
        <div style={{ padding: sidebar ? "20px 20px 16px" : "20px 14px 16px", borderBottom: `1px solid ${T.bdr}`, display: "flex", alignItems: "center", gap: 12, cursor: "pointer" }} onClick={() => setSidebar(p => !p)}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: `linear-gradient(135deg,${T.gold},${T.goldD})`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, flexShrink: 0, boxShadow: `0 3px 12px ${T.gold}25` }}>⚜️</div>
          {sidebar && <div><div style={{ fontFamily: "var(--d)", fontSize: 18, fontWeight: 500, color: T.txt, lineHeight: 1.1 }}>Estate Vault</div><div style={{ fontFamily: "var(--s)", fontSize: 10, color: T.goldD, letterSpacing: ".1em", textTransform: "uppercase", marginTop: 2, fontWeight: 600 }}>Pro</div></div>}
        </div>
        <nav style={{ padding: "12px 8px", flex: 1 }}>
          {nav.map(n => (
            <button key={n.id} onClick={() => setView(n.id)} className="ni" style={{ display: "flex", alignItems: "center", gap: 12, padding: sidebar ? "10px 14px" : "10px 0", borderRadius: 9, marginBottom: 2, background: view === n.id ? T.bgH : "transparent", justifyContent: sidebar ? "flex-start" : "center", borderLeft: view === n.id ? `2px solid ${T.gold}` : "2px solid transparent" }}>
              <span style={{ fontSize: 14, color: view === n.id ? T.gold : T.txD, width: 20, textAlign: "center", flexShrink: 0 }}>{n.i}</span>
              {sidebar && <span style={{ fontFamily: "var(--s)", fontSize: 13, fontWeight: view === n.id ? 600 : 400, color: view === n.id ? T.txt : T.txM }}>{n.l}</span>}
              {sidebar && n.id === "docs" && nReview > 0 && <span style={{ marginLeft: "auto", background: T.ambBg, color: T.amb, fontSize: 10, fontWeight: 700, fontFamily: "var(--m)", padding: "2px 7px", borderRadius: 10, border: `1px solid ${T.ambBd}` }}>{nReview}</span>}
            </button>
          ))}
        </nav>
        {sidebar && <div style={{ padding: "14px 20px", borderTop: `1px solid ${T.bdr}` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 32, height: 32, borderRadius: 8, background: T.bgH, border: `1px solid ${T.bdr}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--s)", fontSize: 11, fontWeight: 700, color: T.txM }}>{sett.owner.name.split(" ").map(w => w[0]).join("").slice(0, 2)}</div>
            <div><div style={{ fontFamily: "var(--s)", fontSize: 13, fontWeight: 500, color: T.txt }}>{sett.owner.name.split(" ").slice(0, 2).join(" ")}</div><div style={{ fontFamily: "var(--s)", fontSize: 11, color: T.txD }}>Owner</div></div>
          </div>
        </div>}
      </aside>

      {/* MAIN */}
      <main style={{ flex: 1, overflow: "auto", minHeight: "100vh" }}>
        <header style={{ padding: "16px 32px", borderBottom: `1px solid ${T.bdr}`, display: "flex", alignItems: "center", justifyContent: "space-between", background: `${T.bgCard}DD`, backdropFilter: "blur(12px)", position: "sticky", top: 0, zIndex: 100 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <h1 style={{ fontFamily: "var(--d)", fontSize: 26, fontWeight: 400, color: T.txt }}>{nav.find(n => n.id === view)?.l}</h1>
            <span style={{ fontFamily: "var(--m)", fontSize: 10, color: saving ? T.amb : T.grn, opacity: .7 }}>{saving ? "● saving..." : "● saved"}</span>
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            {nReview > 0 && <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "5px 12px", borderRadius: 8, background: T.ambBg, border: `1px solid ${T.ambBd}` }}><span style={{ width: 6, height: 6, borderRadius: "50%", background: T.amb }} /><span style={{ fontFamily: "var(--s)", fontSize: 12, fontWeight: 600, color: T.amb }}>{nReview} review</span></div>}
            <Btn sz="sm" onClick={() => setUpOpen(true)}>+ Add Document</Btn>
          </div>
        </header>

        <div style={{ padding: "28px 32px", animation: "fadeIn .4s" }}>

          {/* DASHBOARD */}
          {view === "dash" && <>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 14, marginBottom: 28 }}>
              {[{ l: "Total Documents", v: docs.length, c: T.gold }, { l: "Current", v: docs.filter(d => d.status === "current").length, c: T.grn }, { l: "Needs Review", v: nReview, c: nReview > 0 ? T.amb : T.grn }, { l: "Coverage", v: nCats + "/" + CATS.length, c: T.blu }].map((s, i) => (
                <div key={i} className="hl" style={{ background: T.bgCard, borderRadius: 14, padding: "20px 22px", border: `1px solid ${T.bdr}`, cursor: "default", animation: `slideUp .5s ease ${i * .07}s both`, position: "relative", overflow: "hidden" }}>
                  <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 1, background: `linear-gradient(90deg, transparent, ${s.c}40, transparent)` }} />
                  <div style={{ fontFamily: "var(--s)", fontSize: 11, color: T.txD, textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 8 }}>{s.l}</div>
                  <div style={{ fontFamily: "var(--d)", fontSize: 36, fontWeight: 300, color: s.c, lineHeight: 1 }}>{s.v}</div>
                </div>
              ))}
            </div>

            {nReview > 0 && <div style={{ background: T.ambBg, border: `1px solid ${T.ambBd}`, borderRadius: 14, padding: "18px 22px", marginBottom: 24, display: "flex", alignItems: "center", gap: 16 }}>
              <span style={{ fontSize: 20 }}>⚠️</span>
              <div style={{ flex: 1 }}><div style={{ fontFamily: "var(--s)", fontSize: 14, fontWeight: 600, color: T.amb }}>Action Required</div><div style={{ fontFamily: "var(--s)", fontSize: 13, color: T.txM, marginTop: 2 }}>{nReview} document{nReview > 1 ? "s" : ""} need{nReview === 1 ? "s" : ""} review.</div></div>
              <Btn sz="sm" onClick={() => { setView("docs"); setSort("status"); }}>Review</Btn>
            </div>}

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, marginBottom: 24 }}>
              <div style={{ background: T.bgCard, borderRadius: 14, padding: "22px 24px", border: `1px solid ${T.bdr}` }}>
                <h3 style={{ fontFamily: "var(--s)", fontSize: 11, fontWeight: 700, color: T.txD, textTransform: "uppercase", letterSpacing: ".1em", marginBottom: 16 }}>Beneficiaries</h3>
                {allBens.length === 0 ? <p style={{ fontFamily: "var(--s)", fontSize: 13, color: T.txD }}>None yet.</p> :
                  allBens.slice(0, 6).map((b, i) => <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                    <div style={{ width: 28, height: 28, borderRadius: 7, background: T.bgH, border: `1px solid ${T.bdr}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--s)", fontSize: 10, fontWeight: 700, color: T.txM }}>{b.split(" ").map(w => w[0]).join("").slice(0, 2)}</div>
                    <span style={{ fontFamily: "var(--s)", fontSize: 13, color: T.txt, flex: 1 }}>{b}</span>
                    <span style={{ fontFamily: "var(--m)", fontSize: 10, color: T.txD }}>{docs.filter(d => (d.bens || []).includes(b)).length}</span>
                  </div>)}
              </div>
              <div style={{ background: T.bgCard, borderRadius: 14, padding: "22px 24px", border: `1px solid ${T.bdr}` }}>
                <h3 style={{ fontFamily: "var(--s)", fontSize: 11, fontWeight: 700, color: T.txD, textTransform: "uppercase", letterSpacing: ".1em", marginBottom: 16 }}>Legal Team</h3>
                {allAtty.length === 0 ? <p style={{ fontFamily: "var(--s)", fontSize: 13, color: T.txD }}>None yet.</p> :
                  allAtty.map((a, i) => <div key={i} style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                    <div style={{ width: 28, height: 28, borderRadius: 7, background: `${T.gold}12`, border: `1px solid ${T.gold}20`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12 }}>⚖️</div>
                    <div style={{ flex: 1 }}><div style={{ fontFamily: "var(--s)", fontSize: 13, fontWeight: 500, color: T.txt }}>{a}</div><div style={{ fontFamily: "var(--s)", fontSize: 11, color: T.txD }}>{docs.find(d => d.atty === a)?.firm}</div></div>
                  </div>)}
              </div>
            </div>

            <div style={{ background: T.bgCard, borderRadius: 14, border: `1px solid ${T.bdr}`, overflow: "hidden" }}>
              <div style={{ padding: "16px 22px", borderBottom: `1px solid ${T.bdr}`, display: "flex", justifyContent: "space-between" }}><h3 style={{ fontFamily: "var(--s)", fontSize: 11, fontWeight: 700, color: T.txD, textTransform: "uppercase", letterSpacing: ".1em" }}>Recent</h3><Btn v="ghost" sz="sm" onClick={() => setView("docs")}>All →</Btn></div>
              {timeline.slice(0, 5).map((d, i) => { const c = CATS.find(x => x.id === d.cat); return <div key={d.id} onClick={() => setSel(d)} className="hr" style={{ padding: "12px 22px", borderBottom: i < 4 ? `1px solid ${T.bdr}` : "none", display: "flex", alignItems: "center", gap: 12 }}>
                <span style={{ fontSize: 15 }}>{c?.icon}</span>
                <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontFamily: "var(--s)", fontSize: 13, fontWeight: 500, color: T.txt, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.name}</div><div style={{ fontFamily: "var(--s)", fontSize: 12, color: T.txD }}>{fmt(d.modified)}</div></div>
                <Badge s={d.status} />
              </div>; })}
            </div>
          </>}

          {/* DOCUMENTS */}
          {view === "docs" && <>
            <div style={{ display: "flex", gap: 12, marginBottom: 18, flexWrap: "wrap", alignItems: "center" }}>
              <div style={{ flex: "1 1 260px", position: "relative" }}>
                <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", fontSize: 13, color: T.txD }}>⌕</span>
                <input type="text" placeholder="Search..." value={q} onChange={e => setQ(e.target.value)} style={{ width: "100%", padding: "9px 14px 9px 34px", borderRadius: 9, border: `1px solid ${T.bdr}`, background: T.bgCard, fontFamily: "var(--s)", fontSize: 13, color: T.txt, outline: "none" }} />
              </div>
              <select value={sort} onChange={e => setSort(e.target.value)} style={{ padding: "9px 12px", borderRadius: 9, border: `1px solid ${T.bdr}`, background: T.bgCard, fontFamily: "var(--s)", fontSize: 12, color: T.txt }}><option value="added">Newest</option><option value="name">Name</option><option value="status">Status</option></select>
              <div style={{ display: "flex", borderRadius: 7, overflow: "hidden", border: `1px solid ${T.bdr}` }}>{["grid", "list"].map(v => <button key={v} onClick={() => setLay(v)} style={{ padding: "8px 12px", border: "none", cursor: "pointer", background: lay === v ? T.bgH : T.bgCard, color: lay === v ? T.gold : T.txD, fontSize: 13 }}>{v === "grid" ? "▦" : "☰"}</button>)}</div>
            </div>
            <div style={{ display: "flex", gap: 6, marginBottom: 22, flexWrap: "wrap" }}>
              <button onClick={() => setFilt("all")} style={{ padding: "5px 12px", borderRadius: 99, border: filt === "all" ? `1px solid ${T.gold}` : `1px solid ${T.bdr}`, background: filt === "all" ? `${T.gold}15` : T.bgCard, color: filt === "all" ? T.gold : T.txM, fontFamily: "var(--s)", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>All ({docs.length})</button>
              {CATS.filter(c => docs.some(d => d.cat === c.id)).map(cat => { const n = docs.filter(d => d.cat === cat.id).length; return <button key={cat.id} onClick={() => setFilt(cat.id)} style={{ padding: "5px 12px", borderRadius: 99, border: filt === cat.id ? `1px solid ${T.gold}` : `1px solid ${T.bdr}`, background: filt === cat.id ? `${T.gold}15` : T.bgCard, color: filt === cat.id ? T.gold : T.txM, fontFamily: "var(--s)", fontSize: 12, cursor: "pointer", display: "flex", alignItems: "center", gap: 4 }}><span style={{ fontSize: 11 }}>{cat.icon}</span> {cat.label} ({n})</button>; })}
            </div>

            {filtered.length === 0 ? <div style={{ textAlign: "center", padding: "60px" }}><div style={{ fontSize: 40, opacity: .15, marginBottom: 12 }}>📂</div><p style={{ fontFamily: "var(--s)", fontSize: 14, color: T.txD }}>No documents found.</p></div> :
              lay === "grid" ? <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(310px, 1fr))", gap: 12 }}>
                {filtered.map((d, i) => { const c = CATS.find(x => x.id === d.cat); return (
                  <div key={d.id} onClick={() => setSel(d)} className="hl" style={{ background: T.bgCard, borderRadius: 14, padding: "20px 22px", border: `1px solid ${T.bdr}`, cursor: "pointer", animation: `slideUp .4s ease ${i * .03}s both`, position: "relative", overflow: "hidden" }}>
                    <div style={{ position: "absolute", top: 0, left: 20, right: 20, height: 1, background: `linear-gradient(90deg, transparent, ${T.gold}30, transparent)` }} />
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 7 }}><span style={{ fontSize: 15 }}>{c?.icon}</span><span style={{ fontFamily: "var(--s)", fontSize: 10, fontWeight: 700, color: T.txD, textTransform: "uppercase", letterSpacing: ".06em" }}>{c?.label}</span></div>
                      <Badge s={d.status} />
                    </div>
                    <h3 style={{ fontFamily: "var(--d)", fontSize: 18, fontWeight: 500, color: T.txt, lineHeight: 1.3, marginBottom: 6 }}>{d.name}</h3>
                    {d.notes && <p style={{ fontFamily: "var(--s)", fontSize: 12, color: T.txD, lineHeight: 1.5, marginBottom: 12, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{d.notes}</p>}
                    <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}><Chip t={d.type} /><span style={{ fontFamily: "var(--m)", fontSize: 11, color: T.txD }}>{d.pages}pg</span><span style={{ fontFamily: "var(--m)", fontSize: 11, color: T.txD }}>{d.size}</span><span style={{ fontFamily: "var(--m)", fontSize: 11, color: T.txD, marginLeft: "auto" }}>{fmtS(d.added)}</span></div>
                  </div>
                ); })}
              </div> :
              <div style={{ background: T.bgCard, borderRadius: 14, border: `1px solid ${T.bdr}`, overflow: "hidden" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 130px 110px 55px 90px", padding: "10px 20px", borderBottom: `1px solid ${T.bdr}`, fontFamily: "var(--s)", fontSize: 10, fontWeight: 700, color: T.txD, textTransform: "uppercase", letterSpacing: ".08em" }}><span>Document</span><span>Category</span><span>Status</span><span>Type</span><span>Date</span></div>
                {filtered.map(d => { const c = CATS.find(x => x.id === d.cat); return <div key={d.id} onClick={() => setSel(d)} className="hr" style={{ display: "grid", gridTemplateColumns: "1fr 130px 110px 55px 90px", padding: "12px 20px", borderBottom: `1px solid ${T.bdr}`, alignItems: "center" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}><span style={{ fontSize: 13 }}>{c?.icon}</span><span style={{ fontFamily: "var(--s)", fontSize: 13, fontWeight: 500, color: T.txt, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.name}</span></div>
                  <span style={{ fontFamily: "var(--s)", fontSize: 12, color: T.txD }}>{c?.label}</span><Badge s={d.status} /><Chip t={d.type} /><span style={{ fontFamily: "var(--m)", fontSize: 11, color: T.txD }}>{fmtS(d.added)}</span>
                </div>; })}
              </div>}
          </>}

          {/* TIMELINE */}
          {view === "time" && <>
            <p style={{ fontFamily: "var(--s)", fontSize: 14, color: T.txD, marginBottom: 28 }}>Chronological record of all vault activity.</p>
            <div style={{ position: "relative", paddingLeft: 36 }}>
              <div style={{ position: "absolute", left: 13, top: 6, bottom: 6, width: 1, background: `linear-gradient(180deg, ${T.gold}40, ${T.bdr}, transparent)` }} />
              {timeline.map((d, i) => { const c = CATS.find(x => x.id === d.cat); return (
                <div key={d.id} onClick={() => setSel(d)} style={{ marginBottom: 14, position: "relative", cursor: "pointer", animation: `slideUp .4s ease ${i * .03}s both` }}>
                  <div style={{ position: "absolute", left: -29, top: 7, width: 10, height: 10, borderRadius: "50%", background: ST[d.status]?.c || T.gold, border: `2px solid ${T.bg}`, zIndex: 1 }} />
                  <div className="hl" style={{ background: T.bgCard, borderRadius: 12, padding: "16px 20px", border: `1px solid ${T.bdr}` }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}><div style={{ display: "flex", alignItems: "center", gap: 7 }}><span style={{ fontSize: 13 }}>{c?.icon}</span><span style={{ fontFamily: "var(--s)", fontSize: 13, fontWeight: 600, color: T.txt }}>{d.name}</span></div><Badge s={d.status} /></div>
                    <div style={{ fontFamily: "var(--s)", fontSize: 12, color: T.txD }}>{fmt(d.modified)} · {d.pages}pg · {d.type.toUpperCase()}</div>
                    {d.notes && <div style={{ fontFamily: "var(--s)", fontSize: 12, color: T.txD, marginTop: 6, paddingTop: 6, borderTop: `1px solid ${T.bdr}`, lineHeight: 1.5 }}>{d.notes}</div>}
                  </div>
                </div>
              ); })}
            </div>
          </>}

          {/* CHECKLIST */}
          {view === "check" && <>
            <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 28, marginTop: 8 }}>
              <div style={{ flex: 1, height: 8, borderRadius: 4, background: T.bgH, overflow: "hidden", border: `1px solid ${T.bdr}` }}><div style={{ height: "100%", borderRadius: 4, background: `linear-gradient(90deg, ${T.grn}, ${T.gold})`, width: `${(CATS.filter(c => docs.some(d => d.cat === c.id)).length / CATS.length) * 100}%`, transition: "width .5s" }} /></div>
              <span style={{ fontFamily: "var(--m)", fontSize: 13, color: T.gold, fontWeight: 500 }}>{CATS.filter(c => docs.some(d => d.cat === c.id)).length}/{CATS.length}</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(360px, 1fr))", gap: 10 }}>
              {CATS.map((cat, i) => { const has = docs.filter(d => d.cat === cat.id); const y = has.length > 0; return (
                <div key={cat.id} style={{ background: T.bgCard, borderRadius: 12, padding: "18px 22px", border: `1px solid ${y ? T.grnBd : T.bdr}`, display: "flex", alignItems: "flex-start", gap: 14, animation: `slideUp .4s ease ${i * .02}s both` }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: y ? T.grnBg : T.bgH, border: `1px solid ${y ? T.grnBd : T.bdr}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: y ? 14 : 16, flexShrink: 0, color: y ? T.grn : undefined, fontWeight: 700 }}>{y ? "✓" : cat.icon}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontFamily: "var(--s)", fontSize: 14, fontWeight: 600, color: y ? T.txt : T.txM }}>{cat.label}</div>
                    <div style={{ fontFamily: "var(--s)", fontSize: 12, color: T.txD, marginTop: 2, lineHeight: 1.5 }}>{cat.desc}</div>
                    {y && <div style={{ fontFamily: "var(--m)", fontSize: 11, color: T.grn, marginTop: 6 }}>{has.length} doc{has.length > 1 ? "s" : ""}</div>}
                  </div>
                  {!y && <Btn v="secondary" sz="sm" onClick={() => { setUf(p => ({ ...p, cat: cat.id })); setUpOpen(true); }}>+ Add</Btn>}
                </div>
              ); })}
            </div>
          </>}

          {/* SETTINGS */}
          {view === "sett" && <div style={{ maxWidth: 620 }}>
            <div style={{ background: T.bgCard, borderRadius: 14, padding: "24px 28px", border: `1px solid ${T.bdr}`, marginBottom: 18 }}>
              <h3 style={{ fontFamily: "var(--s)", fontSize: 14, fontWeight: 700, color: T.txt, marginBottom: 16 }}>Vault Owner</h3>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                <Inp label="Name" val={sett.owner.name} set={v => persistSett({ ...sett, owner: { ...sett.owner, name: v } })} />
                <Inp label="Email" val={sett.owner.email} set={v => persistSett({ ...sett, owner: { ...sett.owner, email: v } })} />
                <Inp label="Phone" val={sett.owner.phone} set={v => persistSett({ ...sett, owner: { ...sett.owner, phone: v } })} />
                <Inp label="State" val={sett.owner.state} set={v => persistSett({ ...sett, owner: { ...sett.owner, state: v } })} />
              </div>
            </div>
            <div style={{ background: T.bgCard, borderRadius: 14, padding: "24px 28px", border: `1px solid ${T.bdr}`, marginBottom: 18 }}>
              <h3 style={{ fontFamily: "var(--s)", fontSize: 14, fontWeight: 700, color: T.txt, marginBottom: 16 }}>Primary Attorney</h3>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                <Inp label="Name" val={sett.attorney.name} set={v => persistSett({ ...sett, attorney: { ...sett.attorney, name: v } })} />
                <Inp label="Firm" val={sett.attorney.firm} set={v => persistSett({ ...sett, attorney: { ...sett.attorney, firm: v } })} />
                <Inp label="Phone" val={sett.attorney.phone} set={v => persistSett({ ...sett, attorney: { ...sett.attorney, phone: v } })} />
                <Inp label="Email" val={sett.attorney.email} set={v => persistSett({ ...sett, attorney: { ...sett.attorney, email: v } })} />
              </div>
            </div>
            <div style={{ background: T.bgCard, borderRadius: 14, padding: "24px 28px", border: `1px solid ${T.bdr}`, marginBottom: 18 }}>
              <h3 style={{ fontFamily: "var(--s)", fontSize: 14, fontWeight: 700, color: T.txt, marginBottom: 14 }}>Sharing & Access</h3>
              {sett.contacts.map((p, i) => <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 0", borderBottom: i < sett.contacts.length - 1 ? `1px solid ${T.bdr}` : "none" }}>
                <div style={{ width: 32, height: 32, borderRadius: 8, background: T.bgH, border: `1px solid ${T.bdr}`, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "var(--s)", fontSize: 11, fontWeight: 700, color: T.txM }}>{p.name.split(" ").map(w => w[0]).join("").slice(0, 2)}</div>
                <div style={{ flex: 1 }}><div style={{ fontFamily: "var(--s)", fontSize: 13, fontWeight: 500, color: T.txt }}>{p.name}</div><div style={{ fontFamily: "var(--s)", fontSize: 11, color: T.txD }}>{p.role}</div></div>
                <span style={{ fontFamily: "var(--s)", fontSize: 11, fontWeight: 600, color: T.txG, background: `${T.gold}12`, padding: "3px 10px", borderRadius: 6 }}>{p.access}</span>
              </div>)}
            </div>
            <div style={{ background: T.redBg, borderRadius: 14, padding: "20px 24px", border: `1px solid ${T.redBd}` }}>
              <h3 style={{ fontFamily: "var(--s)", fontSize: 14, fontWeight: 700, color: T.red, marginBottom: 4 }}>Danger Zone</h3>
              <p style={{ fontFamily: "var(--s)", fontSize: 12, color: T.txD, marginBottom: 12 }}>Reset to sample data, clearing all changes.</p>
              <Btn v="danger" sz="sm" onClick={resetVault}>Reset Vault</Btn>
            </div>
          </div>}
        </div>

        <footer style={{ textAlign: "center", padding: "24px 32px 32px", fontFamily: "var(--s)", fontSize: 11, color: T.txD, borderTop: `1px solid ${T.bdr}`, margin: "40px 32px 0" }}>Estate Vault Pro · Not legal advice · v2.1</footer>
      </main>

      {/* DOC DETAIL */}
      <Mod open={!!sel} close={() => { setSel(null); setENotes(false); }} title={sel?.name} sub={CATS.find(c => c.id === sel?.cat)?.label} w={680}>
        {sel && <>
          <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap", alignItems: "center" }}>
            <Badge s={sel.status} /><Chip t={sel.type} />
            {sel.atty && <span style={{ fontFamily: "var(--s)", fontSize: 11, color: T.txM, padding: "3px 10px", borderRadius: 6, background: T.bgH, border: `1px solid ${T.bdr}` }}>⚖️ {sel.atty}{sel.firm ? ` · ${sel.firm}` : ""}</span>}
            <div style={{ marginLeft: "auto", display: "flex", gap: 4 }}>
              {Object.entries(ST).filter(([k]) => k !== sel.status).map(([k, v]) => <button key={k} onClick={() => chgStatus(sel.id, k)} style={{ padding: "3px 8px", borderRadius: 5, border: `1px solid ${v.bd}`, background: v.bg, color: v.c, fontSize: 10, fontFamily: "var(--s)", fontWeight: 600, cursor: "pointer" }}>{v.l}</button>)}
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 14, marginBottom: 20 }}>
            {[{ l: "Added", v: fmt(sel.added) }, { l: "Modified", v: fmt(sel.modified) }, { l: "Size", v: sel.size }, { l: "Pages", v: sel.pages }].map((x, i) => <div key={i}><div style={{ fontFamily: "var(--s)", fontSize: 10, color: T.txD, textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 3 }}>{x.l}</div><div style={{ fontFamily: "var(--m)", fontSize: 13, color: T.txt }}>{x.v}</div></div>)}
          </div>
          {sel.provisions?.length > 0 && <div style={{ background: T.bgH, borderRadius: 10, padding: "16px 18px", marginBottom: 14, border: `1px solid ${T.bdr}` }}>
            <div style={{ fontFamily: "var(--s)", fontSize: 10, fontWeight: 700, color: T.gold, textTransform: "uppercase", letterSpacing: ".1em", marginBottom: 10 }}>Key Provisions</div>
            {sel.provisions.map((p, i) => <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 8, marginBottom: 6 }}><span style={{ color: T.gold, fontSize: 7, marginTop: 5 }}>◆</span><span style={{ fontFamily: "var(--s)", fontSize: 13, color: T.txt, lineHeight: 1.5 }}>{p}</span></div>)}
          </div>}
          {sel.bens?.length > 0 && <div style={{ background: T.bgH, borderRadius: 10, padding: "16px 18px", marginBottom: 14, border: `1px solid ${T.bdr}` }}>
            <div style={{ fontFamily: "var(--s)", fontSize: 10, fontWeight: 700, color: T.txG, textTransform: "uppercase", letterSpacing: ".1em", marginBottom: 10 }}>Beneficiaries</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{sel.bens.map((b, i) => <span key={i} style={{ fontFamily: "var(--s)", fontSize: 12, color: T.txt, background: T.bgCard, padding: "5px 12px", borderRadius: 7, border: `1px solid ${T.bdr}` }}>👤 {b}</span>)}</div>
          </div>}
          <div style={{ background: T.bgH, borderRadius: 10, padding: "16px 18px", marginBottom: 20, border: `1px solid ${T.bdr}` }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <span style={{ fontFamily: "var(--s)", fontSize: 10, fontWeight: 700, color: T.txD, textTransform: "uppercase", letterSpacing: ".1em" }}>Notes</span>
              {!eNotes ? <Btn v="ghost" sz="sm" onClick={() => { setENotes(true); setTNotes(sel.notes); }}>Edit</Btn> : <div style={{ display: "flex", gap: 6 }}><Btn v="ghost" sz="sm" onClick={() => setENotes(false)}>Cancel</Btn><Btn sz="sm" onClick={saveNotes}>Save</Btn></div>}
            </div>
            {eNotes ? <textarea value={tNotes} onChange={e => setTNotes(e.target.value)} rows={3} style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: `1px solid ${T.bdr}`, background: T.bgCard, fontFamily: "var(--s)", fontSize: 13, color: T.txt, outline: "none" }} /> :
              <p style={{ fontFamily: "var(--s)", fontSize: 13, color: sel.notes ? T.txt : T.txD, lineHeight: 1.6 }}>{sel.notes || "No notes."}</p>}
          </div>
          <div style={{ display: "flex", gap: 10, justifyContent: "space-between" }}>
            <Btn v="danger" sz="sm" onClick={() => delDoc(sel.id)}>Delete</Btn>
            <Btn v="secondary" sz="sm">Download</Btn>
          </div>
        </>}
      </Mod>

      {/* UPLOAD */}
      <Mod open={upOpen} close={() => setUpOpen(false)} title="Add Document" sub="Catalog a new estate document">
        <div onClick={() => fr.current?.click()} style={{ border: `2px dashed ${T.bdr}`, borderRadius: 12, padding: 28, textAlign: "center", marginBottom: 20, cursor: "pointer", background: `${T.gold}04` }}>
          <div style={{ fontSize: 24, marginBottom: 6, opacity: .3 }}>📎</div>
          <p style={{ fontFamily: "var(--s)", fontSize: 13, color: T.txM }}>Click to select a file</p>
          <p style={{ fontFamily: "var(--s)", fontSize: 11, color: T.txD, marginTop: 3 }}>PDF, DOCX, XLSX, images</p>
          <input ref={fr} type="file" accept=".pdf,.docx,.doc,.xlsx,.jpg,.jpeg,.png" style={{ display: "none" }} onChange={e => { const f = e.target.files?.[0]; if (f) { const ext = f.name.split(".").pop().toLowerCase(); const m = { pdf: "pdf", docx: "docx", doc: "docx", xlsx: "xlsx", jpg: "img", jpeg: "img", png: "img" }; setUf(p => ({ ...p, name: p.name || f.name.replace(/\.[^/.]+$/, ""), type: m[ext] || "pdf" })); } }} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <Inp label="Document Name *" val={uf.name} set={v => setUf(p => ({ ...p, name: v }))} placeholder="e.g. Smith Family Trust" />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Sel label="Category" val={uf.cat} set={v => setUf(p => ({ ...p, cat: v }))}>{CATS.map(c => <option key={c.id} value={c.id}>{c.icon} {c.label}</option>)}</Sel>
            <Sel label="File Type" val={uf.type} set={v => setUf(p => ({ ...p, type: v }))}><option value="pdf">PDF</option><option value="docx">Word</option><option value="xlsx">Spreadsheet</option><option value="img">Image</option></Sel>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Inp label="Attorney" val={uf.atty} set={v => setUf(p => ({ ...p, atty: v }))} placeholder="David Chen, Esq." />
            <Inp label="Firm" val={uf.firm} set={v => setUf(p => ({ ...p, firm: v }))} placeholder="Chen & Associates" />
          </div>
          <Inp label="Beneficiaries (comma-separated)" val={uf.bens} set={v => setUf(p => ({ ...p, bens: v }))} placeholder="Sarah Smith, Emma Smith" />
          <label style={{ display: "block" }}><span style={{ fontFamily: "var(--s)", fontSize: 11, fontWeight: 600, color: T.txM, textTransform: "uppercase", letterSpacing: ".08em", display: "block", marginBottom: 6 }}>Key Provisions (one per line)</span><textarea value={uf.provs} onChange={e => setUf(p => ({ ...p, provs: e.target.value }))} rows={3} placeholder={"Successor trustee: Sarah\nPour-over provision"} style={{ width: "100%", padding: "10px 14px", borderRadius: 8, border: `1px solid ${T.bdr}`, background: T.bgCard, fontFamily: "var(--s)", fontSize: 14, color: T.txt, outline: "none" }} /></label>
          <label style={{ display: "block" }}><span style={{ fontFamily: "var(--s)", fontSize: 11, fontWeight: 600, color: T.txM, textTransform: "uppercase", letterSpacing: ".08em", display: "block", marginBottom: 6 }}>Notes</span><textarea value={uf.notes} onChange={e => setUf(p => ({ ...p, notes: e.target.value }))} rows={2} placeholder="Key details..." style={{ width: "100%", padding: "10px 14px", borderRadius: 8, border: `1px solid ${T.bdr}`, background: T.bgCard, fontFamily: "var(--s)", fontSize: 14, color: T.txt, outline: "none" }} /></label>
        </div>
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 20 }}>
          <Btn v="secondary" onClick={() => setUpOpen(false)}>Cancel</Btn>
          <Btn off={!uf.name.trim()} onClick={addDoc}>Add to Vault</Btn>
        </div>
      </Mod>
    </div>
  );
}
