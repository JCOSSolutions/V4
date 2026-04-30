import { useState, useMemo, useEffect, useCallback } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  ResponsiveContainer, Cell,
} from "recharts";

// ─── Rating parser — handles both label format AND column-ID format ───────────
function getRating(val) {
  if (!val) return 0;
  if (typeof val === "object") val = val.value || val.label || val.id || "";
  const s = String(val).toLowerCase().trim();
  if (s.includes("exceeds")) return 3;
  if (s === "good") return 2;
  if (s.includes("needs")) return 1;
  // fallback: column-ID format
  if (val === "jL7p") return 3;
  if (val === "ddvk") return 2;
  if (val === "iWGM") return 1;
  return 0;
}

// ─── MATRIX_LOOKUP: matrixFieldId → { propId, propName, category, rowIds, items }
// rowIds MUST match the order of items so we can correctly map each row answer
const MATRIX_LOOKUP = {
  // SBH 1 & 2
  "1PyW": { propId:"46hE", propName:"SBH 1 & 2", category:"team",
    rowIds:["jHn8","tU2V","7W9e","mUyw","cABD"],
    items:["Competency","Courtesy & Professionalism","Responsiveness & Effective Communication","Engagement or Physical Presence","Consistent Implementation of Rules & Guidelines"] },
  "2P1E": { propId:"46hE", propName:"SBH 1 & 2", category:"service",
    rowIds:["pidm","b4bH","dvUJ","qhpd","qNE6","rAUw","h6c7"],
    items:["Overall Cleanliness & Upkeep","Front Desk / Receptionist","Billing & Collection","Equipment Uptime","Construction / Renovation Process","Community Engagement","Circulars & Advisories"] },
  "4F1T": { propId:"46hE", propName:"SBH 1 & 2", category:"common",
    rowIds:["a1jx","eoGw","37GD","3C75","9o2W","nxE5","gEp2","dZnW"],
    items:["Landscape / Hardscape / Gardens","Swimming Pool","Restrooms / Shower Area","Sports & Recreational Facilities","Streetlights / Perimeter Lights","Road Networks & Sidewalks","Entry Statement / Entrance Gate","Clubhouse / Function Hall"] },
  // OR
  "8wvm": { propId:"66FR", propName:"OR", category:"common",
    rowIds:["9gAW","cRit","jcc9","fL9H","2549","npJD","5zib","548f","j2iN","rf3J","izc1"],
    items:["Landscape / Hardscape / Garden","Swimming Pool","Restrooms / Shower Area","Playground","Streetlights / Perimeter Lights","Façade / Entry Statement","Lobbies and Reception","Hallways","Parking Areas","Viewing Decks","Elevators"] },
  "kFSS": { propId:"66FR", propName:"OR", category:"service",
    rowIds:["7gdk","gypT","sA7X","2fSS","bxun","8XBq","pPAw"],
    items:["Overall Cleanliness & Upkeep","Front Desk / Receptionist","Billing & Collection","Equipment Uptime","Construction / Renovation Process","Community Engagement","Circulars & Advisories"] },
  "kfau": { propId:"66FR", propName:"OR", category:"team",
    rowIds:["m8LL","iLu9","eoq2","to1S","joJV"],
    items:["Competency","Courtesy & Professionalism","Responsiveness & Effective Communication","Engagement or Physical Presence","Consistent Implementation of Rules & Guidelines"] },
  // SBH 3
  "cZ5t": { propId:"bAvM", propName:"SBH 3", category:"common",
    rowIds:["oh8q","u1Tg","9DCZ","4KuB","nU9w","qZDR","2T62","hA31"],
    items:["Landscape / Hardscape / Gardens","Swimming Pool","Restrooms / Shower Area","Sports & Recreational Facilities","Streetlights / Perimeter Lights","Road Networks & Sidewalks","Entry Statement / Entrance Gate","Clubhouse / Function Hall"] },
  "rdv9": { propId:"bAvM", propName:"SBH 3", category:"service",
    rowIds:["8rD6","i4oj","qDRA","78Ra","2KBm","kYuy","n5UV"],
    items:["Overall Cleanliness & Upkeep","Front Desk / Receptionist","Billing & Collection","Equipment Uptime","Construction / Renovation Process","Community Engagement","Circulars & Advisories"] },
  "sSNg": { propId:"bAvM", propName:"SBH 3", category:"team",
    rowIds:["kEpE","eeB6","iNmL","vf9W","pjFn"],
    items:["Competency","Courtesy & Professionalism","Responsiveness & Effective Communication","Engagement or Physical Presence","Consistent Implementation of Rules & Guidelines"] },
  // DLJ
  "4j8Z": { propId:"c6ox", propName:"DLJ", category:"service",
    rowIds:["7n3E","qpws","bcMo","iF6x","psY1","nRps","c1Uf"],
    items:["Overall Cleanliness & Upkeep","Front Desk / Receptionist","Billing & Collection","Equipment Uptime","Construction / Renovation Process","Community Engagement","Circulars & Advisories"] },
  "i1CF": { propId:"c6ox", propName:"DLJ", category:"team",
    rowIds:["uiuz","2i1T","kAD7","qJiD","ckCB"],
    items:["Competency","Courtesy & Professionalism","Responsiveness & Effective Communication","Engagement or Physical Presence","Consistent Implementation of Rules & Guidelines"] },
  "n85v": { propId:"c6ox", propName:"DLJ", category:"common",
    rowIds:["pi4w","eQE6","vREF","rNfZ","mM5b","o5W7","51Ey","xiX8"],
    items:["Landscape / Hardscape / Gardens","Swimming Pool","Restrooms / Shower Area","Sports Facilities","Streetlights / Perimeter Lights","Road Networks & Sidewalks","Entry Statement / Entrance Gate","Clubhouse / Function Halls"] },
  // ELH
  "d9Y9": { propId:"eomo", propName:"ELH", category:"common",
    rowIds:["4ZRT","w8Kp","ohca","eY7d","hKvW","vrua","okPk","2DdS"],
    items:["Landscape / Hardscape / Gardens","Swimming Pool","Restrooms / Shower Area","Sports & Recreational Facilities","Streetlights / Perimeter Lights","Road Networks & Sidewalks","Entry Statement / Entrance Gate","Clubhouse / Pavilion"] },
  "eTA6": { propId:"eomo", propName:"ELH", category:"team",
    rowIds:["1EqU","wLd8","9nSE","iFcn","m7jX"],
    items:["Competency","Courtesy & Professionalism","Responsiveness & Effective Communication","Engagement or Physical Presence","Consistent Implementation of Rules & Guidelines"] },
  "ijaM": { propId:"eomo", propName:"ELH", category:"service",
    rowIds:["jnUc","eiX4","oFRP","6ygy","ukGW","wWKS","fMZJ"],
    items:["Overall Cleanliness & Upkeep","Front Desk / Receptionist","Billing & Collection","Equipment Uptime","Construction / Renovation Process","Community Engagement","Circulars & Advisories"] },
  // AW
  "1uya": { propId:"j4Ej", propName:"AW", category:"service",
    rowIds:["e9Fi","wt7p","4WVb","7ymg","x71q","tB7h","qe9r"],
    items:["Overall Cleanliness & Upkeep","Front Desk / Receptionist","Billing & Collection","Equipment Uptime","Construction / Renovation Process","Community Engagement","Circulars & Advisories"] },
  "8vFM": { propId:"j4Ej", propName:"AW", category:"team",
    rowIds:["o31F","egZA","xtp4","5sgg","1VVL"],
    items:["Competency","Courtesy & Professionalism","Responsiveness & Effective Communication","Engagement or Physical Presence","Consistent Implementation of Rules & Guidelines"] },
  "ekps": { propId:"j4Ej", propName:"AW", category:"common",
    rowIds:["iQUg","2PEB","fXXN","7MDN","qC7a","wpHC","gGEC","4rDk","7sv3"],
    items:["Landscape / Hardscape / Gardens","Swimming Pools","Restrooms / Shower Area","Sports & Recreational Facilities","Streetlights / Perimeter Lights","Function Hall","Road Networks & Sidewalks","Entry Statement / Entrance Gate","Clubhouse"] },
  // BNV
  "254u": { propId:"jBQA", propName:"BNV", category:"common",
    rowIds:["c6Wi","fFtN","ia1h","5LdF","jmXj","cBVo","gdnV","mAve"],
    items:["Landscape / Hardscape / Garden","Swimming Pools","Restrooms / Shower Area","Sports & Recreational Facilities","Streetlights / Perimeter Lights","Clubhouse","Road Networks & Sidewalks","Entry Statement"] },
  "9j7A": { propId:"jBQA", propName:"BNV", category:"service",
    rowIds:["wok1","smFa","2Tjh","riok","22su","hhn3","j8GQ"],
    items:["Overall Cleanliness & Upkeep","Front Desk / Receptionist","Billing & Collection","Equipment Uptime","Construction / Renovation Process","Community Engagement","Circulars & Advisories"] },
  "9mNa": { propId:"jBQA", propName:"BNV", category:"team",
    rowIds:["cyZV","caL9","orJF","deqE","5Edo"],
    items:["Competency","Courtesy & Professionalism","Responsiveness & Effective Communication","Engagement or Physical Presence","Consistent Implementation of Rules & Guidelines"] },
  // Pahara
  "6ew7": { propId:"kj3f", propName:"Pahara", category:"service",
    rowIds:["n3WZ","g6KE","dnSB","r8sD","3Zb4","tixz","u5mU"],
    items:["Overall Cleanliness & Upkeep","Front Desk / Receptionist","Billing & Collection","Equipment Uptime","Construction / Renovation Process","Community Engagement","Circulars & Advisories"] },
  "e5VX": { propId:"kj3f", propName:"Pahara", category:"common",
    rowIds:["hbc7","pov6","g7Wf","x92b","5kzR","jiXh","i4zt","6WaY"],
    items:["Landscape / Hardscape / Gardens","Swimming Pools","Restrooms / Shower Area","Sports & Recreational Facilities","Streetlights / Perimeter Lights","Clubhouse / Function Room","Road Networks & Sidewalks","Entry Statement / Entrance Gate"] },
  "sp3W": { propId:"kj3f", propName:"Pahara", category:"team",
    rowIds:["jnMN","qvFx","sgBr","a4jq","njUo"],
    items:["Competency","Courtesy & Professionalism","Responsiveness & Effective Communication","Engagement or Physical Presence","Consistent Implementation of Rules & Guidelines"] },
  // TG
  "j31s": { propId:"mEM1", propName:"TG", category:"common",
    rowIds:["hNRU","pxYF","gSU5","dxBq","vdkF","upvt","sse3","cD59"],
    items:["Landscape / Hardscape / Garden","Swimming Pool","Restrooms","Sports & Recreational Facilities","Perimeter Lights","Main Lobbies / Reception Areas","Hallways","Elevators"] },
  "mhx6": { propId:"mEM1", propName:"TG", category:"service",
    rowIds:["sAXg","hB64","cq5v","mH4j","g6uM","cNqh","6gsf"],
    items:["Overall Cleanliness & Upkeep","Front Desk / Receptionist","Billing & Collection","Equipment Uptime","Construction / Renovation Process","Community Engagement","Circulars & Advisories"] },
  "oi3x": { propId:"mEM1", propName:"TG", category:"team",
    rowIds:["djjg","ks5h","mScg","hE62","gi8i"],
    items:["Competency","Courtesy & Professionalism","Responsiveness & Effective Communication","Engagement or Physical Presence","Consistent Implementation of Rules & Guidelines"] },
  // OGV
  "3AMZ": { propId:"oKCU", propName:"OGV", category:"team",
    rowIds:["2Ex5","3YbT","hAZN","nQ3A","3gG6"],
    items:["Competency","Courtesy & Professionalism","Responsiveness & Effective Communication","Engagement or Physical Presence","Consistent Implementation of Rules & Guidelines"] },
  "5zRh": { propId:"oKCU", propName:"OGV", category:"service",
    rowIds:["dD57","avLt","kNB7","8Af1","ud1Z","n9fa","3hdG"],
    items:["Overall Cleanliness & Upkeep","Front Desk / Receptionist","Billing & Collection","Equipment Uptime","Construction / Renovation Process","Community Engagement","Circulars & Advisories"] },
  "oc8A": { propId:"oKCU", propName:"OGV", category:"common",
    rowIds:["mN41","dLe3","hgNH","2v1c","vM6z","aZ3S","b1Ld","cgHk","pxj4","oYfA","4Lkv"],
    items:["Landscape / Hardscape / Garden","Swimming Pool","Restrooms / Shower Area","Sports Facility (Gym)","Streetlights / Perimeter Lights","Façade / Entry Statement","Lobbies and Reception","Hallways","Parking Areas","Board Room","Elevators"] },
  // HP
  "9xSs": { propId:"ovNY", propName:"HP", category:"service",
    rowIds:["3CX4","tvmT","2f5y","rTtq","9pUD","iUGk","3zBg"],
    items:["Overall Cleanliness & Upkeep","Front Desk / Receptionist","Billing & Collection","Equipment Uptime","Construction / Renovation Process","Community Engagement","Circulars & Advisories"] },
  "d78p": { propId:"ovNY", propName:"HP", category:"team",
    rowIds:["7yur","cLDD","quBZ","k3DS","mQov"],
    items:["Competency","Courtesy & Professionalism","Responsiveness & Effective Communication","Engagement or Physical Presence","Consistent Implementation of Rules & Guidelines"] },
  "syMo": { propId:"ovNY", propName:"HP", category:"common",
    rowIds:["mhc2","tDL9","jat5","o1qm","es55","mgez","hCzk","9LmE","cGjn","eSX4"],
    items:["Landscape / Hardscape","Swimming Pools","Restrooms","Sports & Recreational Facilities","Perimeter Lights","Function Room","Main Lobbies / Reception Areas","Hallways","Elevators","Pavilion"] },
  // TVR
  "8DFA": { propId:"tApk", propName:"TVR", category:"service",
    rowIds:["xqB2","cPfu","1HyL","4AY2","qmg1","1iUQ","x21w"],
    items:["Overall Cleanliness & Upkeep","Front Desk / Receptionist","Billing & Collection","Equipment Uptime","Construction / Renovation Process","Community Engagement","Circulars & Advisories"] },
  "9thr": { propId:"tApk", propName:"TVR", category:"common",
    rowIds:["eHFo","fT9d","r9ch","m1YQ","3uSY","d8C5","e9Jv","wvBW","5PVf"],
    items:["Landscape / Hardscape","Restrooms","Perimeter Lights","Main Lobby / Reception Area","Hallways","Elevators","Music Room","Jacuzzi","Billiards"] },
  "wRB4": { propId:"tApk", propName:"TVR", category:"team",
    rowIds:["3jG6","kBGo","uRjg","v71K","op4A"],
    items:["Competency","Courtesy & Professionalism","Responsiveness & Effective Communication","Engagement or Physical Presence","Consistent Implementation of Rules & Guidelines"] },
  // Manor
  "dWhD": { propId:"xu7X", propName:"Manor", category:"common",
    rowIds:["7EUM","svzM","n2vu","gFD3","8UJ5","icpf","cL1m"],
    items:["Landscape / Hardscape","Restrooms","Façade / Entry Statement","Main Lobby / Reception Area","Hallways","Parking Area","Elevators"] },
  "gq2F": { propId:"xu7X", propName:"Manor", category:"team",
    rowIds:["fJ83","bdsE","buuo","6tS1","vLKL"],
    items:["Competency","Courtesy & Professionalism","Responsiveness & Effective Communication","Engagement or Physical Presence","Consistent Implementation of Rules & Guidelines"] },
  "rTgK": { propId:"xu7X", propName:"Manor", category:"service",
    rowIds:["s3f8","48T5","kWjZ","7kUE","5mwN","7nRg","gRL7"],
    items:["Overall Cleanliness & Upkeep","Front Desk / Receptionist","Billing & Collection","Equipment Uptime","Construction / Renovation Process","Community Engagement","Circulars & Advisories"] },
};

const PROPERTIES = {
  "46hE":"SBH 1 & 2","66FR":"OR","bAvM":"SBH 3","c6ox":"DLJ",
  "eomo":"ELH","j4Ej":"AW","jBQA":"BNV","kj3f":"Pahara",
  "mEM1":"TG","oKCU":"OGV","ovNY":"HP","tApk":"TVR","xu7X":"Manor",
};

const CAT_CONFIG = {
  team:    { label:"Team",         color:"#f59e0b" },
  service: { label:"Service",      color:"#06b6d4" },
  common:  { label:"Common Areas", color:"#a855f7" },
};

// ─── Fillout API ──────────────────────────────────────────────────────────────
async function fetchAllSubmissions(apiKey, formId) {
  const all = [];
  let offset = 0;
  const limit = 150;
  while (true) {
    const res = await fetch(
      `https://api.fillout.com/v1/api/forms/${formId}/submissions?limit=${limit}&offset=${offset}&sort=desc`,
      { headers: { Authorization: `Bearer ${apiKey}` } }
    );
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `HTTP ${res.status}`);
    }
    const data = await res.json();
    all.push(...(data.responses || []));
    if (all.length >= (data.totalResponses || 0) || !data.responses?.length) break;
    offset += limit;
  }
  return all;
}

// ─── mapSubmission: converts one Fillout API response → typed submission ──────
function mapSubmission(resp) {
  const questions = resp.questions || [];

  // Name field (personal info step, widget geLP)
  const nameQ = questions.find(q => q.id === "geLP");
  const residentName = nameQ?.value || "Anonymous";

  const catScores = {
    team:    { pts:0, max:0 },
    service: { pts:0, max:0 },
    common:  { pts:0, max:0 },
  };
  const catItems = { team:[], service:[], common:[] };
  let propId   = null;
  let propName = "Unknown Property";

  questions.forEach(q => {
    const info = MATRIX_LOOKUP[q.id];
    // Must be a known matrix field with an object value
    if (!info) return;
    if (!q.value || typeof q.value !== "object" || Array.isArray(q.value)) return;

    propId   = info.propId;
    propName = info.propName;
    const cat = info.category;

    // Map each row using its rowId so order is guaranteed correct
    const itemRatings = info.rowIds.map((rowId, idx) => {
      const rawVal = q.value[rowId];     // could be label or colId
      const rating = getRating(rawVal);
      return {
        label:   info.items[idx] || rowId,
        rating,
        raw:     rawVal,
      };
    });

    const pts = itemRatings.reduce((s, i) => s + i.rating, 0);
    catScores[cat].pts += pts;
    catScores[cat].max += info.rowIds.length * 3;
    catItems[cat]       = itemRatings;
  });

  const totalPts = catScores.team.pts + catScores.service.pts + catScores.common.pts;
  const totalMax = catScores.team.max + catScores.service.max + catScores.common.max;

  return {
    id:           resp.submissionId,
    propertyId:   propId   || "UNK",
    propertyName: propName,
    residentName,
    submittedAt:  new Date(resp.submissionTime),
    catScores,
    catItems,
    totalPts,
    totalMax,
    overallPct:   totalMax > 0 ? Math.round((totalPts / totalMax) * 100) : 0,
  };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
const avg        = a  => a.length ? a.reduce((x,y)=>x+y,0)/a.length : 0;
const safeAvg    = a  => { const f=a.filter(n=>n>0); return f.length ? avg(f) : 0; };
const catPctFn   = s  => s.max>0 ? Math.round((s.pts/s.max)*100) : 0;
const scoreColor = v  => v>=75?"#10b981":v>=50?"#f59e0b":"#ef4444";
const scoreLabel = v  => v>=75?"Exceeds":v>=50?"Good":"Needs Work";

// ─── Shared UI ────────────────────────────────────────────────────────────────
const Card = ({children,style={}}) => (
  <div style={{background:"rgba(255,255,255,0.035)",border:"1px solid rgba(255,255,255,0.07)",borderRadius:12,padding:24,...style}}>{children}</div>
);
const SectionTitle = ({children,color}) => (
  <div style={{fontSize:13,fontWeight:600,marginBottom:20,color:color||"rgba(255,255,255,0.85)"}}>{children}</div>
);
function StatCard({label,value,sub,color}){
  return(
    <Card style={{display:"flex",flexDirection:"column",gap:6}}>
      <div style={{fontSize:10,color:"rgba(255,255,255,0.4)",textTransform:"uppercase",letterSpacing:"0.1em"}}>{label}</div>
      <div style={{fontSize:28,fontWeight:700,lineHeight:1,fontFamily:"Georgia,serif",color:color||"#fff"}}>{value}</div>
      {sub&&<div style={{fontSize:11,color:"rgba(255,255,255,0.35)"}}>{sub}</div>}
    </Card>
  );
}
function ProgressBar({value,color,height=6}){
  return(
    <div style={{background:"rgba(255,255,255,0.08)",borderRadius:height,height,overflow:"hidden"}}>
      <div style={{width:`${Math.min(100,Math.max(0,value||0))}%`,background:color,height:"100%",borderRadius:height,transition:"width 0.5s ease"}}/>
    </div>
  );
}
const Tip=({active,payload,label})=>{
  if(!active||!payload?.length) return null;
  return(
    <div style={{background:"#141820",border:"1px solid rgba(255,255,255,0.1)",borderRadius:8,padding:"10px 14px",fontSize:12}}>
      <div style={{color:"rgba(255,255,255,0.5)",marginBottom:6}}>{label}</div>
      {payload.map((p,i)=>(
        <div key={i} style={{display:"flex",gap:10,justifyContent:"space-between",marginTop:3}}>
          <span style={{color:"rgba(255,255,255,0.6)"}}>{p.name}</span>
          <span style={{fontWeight:700,color:p.color||"#fff"}}>{typeof p.value==="number"?`${p.value}%`:p.value}</span>
        </div>
      ))}
    </div>
  );
};
function TabBtn({id,current,label,onClick}){
  return(
    <button onClick={()=>onClick(id)} style={{padding:"13px 20px",background:"none",border:"none",borderBottom:`2px solid ${current===id?"#f59e0b":"transparent"}`,color:current===id?"#fff":"rgba(255,255,255,0.38)",fontSize:13,fontWeight:current===id?600:400,fontFamily:"sans-serif",cursor:"pointer"}}>
      {label}
    </button>
  );
}
function FilterBtn({active,color,label,onClick}){
  return(
    <button onClick={onClick} style={{padding:"7px 16px",borderRadius:8,border:"1px solid",borderColor:active?color:"rgba(255,255,255,0.1)",background:active?`${color}18`:"transparent",color:active?color:"rgba(255,255,255,0.45)",fontSize:12,fontFamily:"sans-serif",cursor:"pointer",fontWeight:active?600:400,transition:"all 0.15s"}}>
      {label}
    </button>
  );
}

// ─── Connect Screen ───────────────────────────────────────────────────────────
function ConnectScreen({onConnect}){
  const [apiKey,setApiKey]=useState("");
  const [formId,setFormId]=useState("");
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");

  async function go(){
    if(!apiKey.trim()){setError("Please enter your Fillout API key.");return;}
    if(!formId.trim()){setError("Please enter your Form ID.");return;}
    setLoading(true);setError("");
    try{
      const responses=await fetchAllSubmissions(apiKey.trim(),formId.trim());
      onConnect(apiKey.trim(),formId.trim(),responses);
    }catch(e){setError(`Connection failed: ${e.message}`);}
    finally{setLoading(false);}
  }

  return(
    <div style={{minHeight:"100vh",background:"#090b11",color:"#e8eaf0",display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"sans-serif"}}>
      <div style={{width:"100%",maxWidth:500,padding:24}}>
        <div style={{textAlign:"center",marginBottom:44}}>
          <div style={{fontFamily:"Georgia,serif",fontSize:26,color:"#fff",marginBottom:8}}>Survey Analytics</div>
          <div style={{fontSize:13,color:"rgba(255,255,255,0.4)"}}>Connect your Fillout account to view real-time satisfaction data</div>
        </div>
        <Card style={{padding:32}}>
          <div style={{background:"rgba(245,158,11,0.07)",border:"1px solid rgba(245,158,11,0.18)",borderRadius:8,padding:"12px 14px",marginBottom:22,fontSize:12,color:"rgba(255,255,255,0.55)",lineHeight:1.6}}>
            Go to <a href="https://build.fillout.com/home/settings/developer" target="_blank" rel="noreferrer" style={{color:"#f59e0b",textDecoration:"none",fontWeight:600}}>build.fillout.com → Settings → Developer</a> to copy your API key.
            <br/>Your Form ID is in the URL when editing your form on Fillout.
          </div>
          <label style={{fontSize:11,color:"rgba(255,255,255,0.4)",textTransform:"uppercase",letterSpacing:"0.08em",display:"block",marginBottom:7}}>Fillout API Key</label>
          <input type="password" placeholder="sk_prod_..." value={apiKey} onChange={e=>setApiKey(e.target.value)} onKeyDown={e=>e.key==="Enter"&&go()}
            style={{width:"100%",background:"rgba(255,255,255,0.06)",border:"1px solid rgba(255,255,255,0.12)",borderRadius:8,padding:"11px 14px",color:"#fff",fontSize:13,outline:"none",fontFamily:"sans-serif",marginBottom:18,boxSizing:"border-box"}}/>
          <label style={{fontSize:11,color:"rgba(255,255,255,0.4)",textTransform:"uppercase",letterSpacing:"0.08em",display:"block",marginBottom:7}}>Form ID</label>
          <input placeholder="e.g. abc123xyz" value={formId} onChange={e=>setFormId(e.target.value)}
            style={{width:"100%",background:"rgba(255,255,255,0.06)",border:"1px solid rgba(255,255,255,0.12)",borderRadius:8,padding:"11px 14px",color:"#f59e0b",fontSize:13,outline:"none",fontFamily:"monospace",marginBottom:22,boxSizing:"border-box"}}/>
          {error&&<div style={{background:"rgba(239,68,68,0.1)",border:"1px solid rgba(239,68,68,0.3)",borderRadius:8,padding:"10px 14px",fontSize:12,color:"#ef4444",marginBottom:16}}>{error}</div>}
          <button onClick={go} disabled={loading} style={{width:"100%",padding:"13px",borderRadius:9,border:"none",background:loading?"rgba(245,158,11,0.35)":"#f59e0b",color:"#000",fontWeight:700,fontSize:14,fontFamily:"sans-serif",cursor:loading?"not-allowed":"pointer"}}>
            {loading?"Connecting to Fillout…":"Connect & Load Live Data →"}
          </button>
        </Card>
        <div style={{marginTop:14,padding:"11px 15px",background:"rgba(6,182,212,0.07)",border:"1px solid rgba(6,182,212,0.18)",borderRadius:8,fontSize:11,color:"rgba(100,220,240,0.7)",lineHeight:1.7}}>
          🔒 Your API key is stored only in this browser session and never saved elsewhere.
        </div>
      </div>
    </div>
  );
}

// ─── Overview Tab ─────────────────────────────────────────────────────────────
function OverviewTab({overviewData,propNames,setPropNames}){
  const [editing,setEditing]=useState(null);
  const [editVal,setEditVal]=useState("");
  const totalSubs=overviewData.reduce((s,d)=>s+d.count,0);
  const globalPct=Math.round(safeAvg(overviewData.map(d=>d.overallPct)));
  const best=overviewData.reduce((a,b)=>b.overallPct>(a?.overallPct||0)?b:a,null);
  const overallBar=overviewData.map(d=>({name:d.name,Overall:d.overallPct}));
  const catBar=overviewData.map(d=>({name:d.name,Team:d.teamPct,Service:d.servicePct,"Common Areas":d.commonPct}));

  return(
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:14}}>
        <StatCard label="Total Responses" value={totalSubs} sub="Across all properties"/>
        <StatCard label="Overall Avg" value={`${globalPct}%`} sub="Survey score" color="#f59e0b"/>
        <StatCard label="Properties" value={overviewData.length} sub="Active this period" color="#06b6d4"/>
        <StatCard label="Top Property" value={best?.name||"—"} sub={`${best?.overallPct||0}% overall`} color="#10b981"/>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
        <Card>
          <SectionTitle>Overall Score — All Properties</SectionTitle>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={overallBar}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)"/>
              <XAxis dataKey="name" tick={{fill:"rgba(255,255,255,0.45)",fontSize:10}} axisLine={false} tickLine={false}/>
              <YAxis domain={[0,100]} tick={{fill:"rgba(255,255,255,0.3)",fontSize:10}} axisLine={false} tickLine={false} tickFormatter={v=>`${v}%`}/>
              <Tooltip content={<Tip/>}/>
              <Bar dataKey="Overall" radius={[5,5,0,0]}>{overallBar.map((e,i)=><Cell key={i} fill={scoreColor(e.Overall)}/>)}</Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card>
          <SectionTitle>Category Breakdown — All Properties</SectionTitle>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={catBar} barGap={2} barCategoryGap="18%">
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)"/>
              <XAxis dataKey="name" tick={{fill:"rgba(255,255,255,0.45)",fontSize:10}} axisLine={false} tickLine={false}/>
              <YAxis domain={[0,100]} tick={{fill:"rgba(255,255,255,0.3)",fontSize:10}} axisLine={false} tickLine={false} tickFormatter={v=>`${v}%`}/>
              <Tooltip content={<Tip/>}/>
              <Legend wrapperStyle={{fontSize:11,color:"rgba(255,255,255,0.5)"}}/>
              <Bar dataKey="Team" fill="#f59e0b" radius={[4,4,0,0]}/>
              <Bar dataKey="Service" fill="#06b6d4" radius={[4,4,0,0]}/>
              <Bar dataKey="Common Areas" fill="#a855f7" radius={[4,4,0,0]}/>
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>
      <Card>
        <SectionTitle>Property Summary <span style={{fontSize:11,fontWeight:400,color:"rgba(255,255,255,0.3)"}}>— click name to rename</span></SectionTitle>
        <div style={{overflowX:"auto"}}>
          <table style={{width:"100%",borderCollapse:"separate",borderSpacing:"0 4px",fontSize:12}}>
            <thead>
              <tr style={{fontSize:10,color:"rgba(255,255,255,0.3)",textTransform:"uppercase",letterSpacing:"0.07em"}}>
                {["Property","Responses","Overall %","Team %","Service %","Common %"].map(h=>(
                  <th key={h} style={{padding:"6px 12px",textAlign:h==="Property"?"left":"center",fontWeight:500}}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {overviewData.map(d=>(
                <tr key={d.propId} style={{background:"rgba(255,255,255,0.02)"}}>
                  <td style={{padding:"11px 12px"}}>
                    {editing===d.propId?(
                      <input autoFocus value={editVal} onChange={e=>setEditVal(e.target.value)}
                        onBlur={()=>{setPropNames(p=>({...p,[d.propId]:editVal}));setEditing(null);}}
                        onKeyDown={e=>{if(e.key==="Enter"){setPropNames(p=>({...p,[d.propId]:editVal}));setEditing(null);}if(e.key==="Escape")setEditing(null);}}
                        style={{background:"rgba(255,255,255,0.08)",border:"1px solid rgba(245,158,11,0.4)",borderRadius:5,padding:"3px 8px",color:"#fff",fontSize:12,outline:"none",width:180,fontFamily:"sans-serif"}}/>
                    ):(
                      <span onClick={()=>{setEditing(d.propId);setEditVal(d.name);}} style={{cursor:"pointer",borderBottom:"1px dashed rgba(255,255,255,0.18)",paddingBottom:1}}>{d.name}</span>
                    )}
                  </td>
                  <td style={{padding:"11px 12px",textAlign:"center",color:"rgba(255,255,255,0.5)"}}>{d.count}</td>
                  <td style={{padding:"11px 12px",textAlign:"center",fontWeight:700,color:scoreColor(d.overallPct)}}>{d.overallPct}%</td>
                  <td style={{padding:"11px 12px",textAlign:"center",color:"#f59e0b"}}>{d.teamPct}%</td>
                  <td style={{padding:"11px 12px",textAlign:"center",color:"#06b6d4"}}>{d.servicePct}%</td>
                  <td style={{padding:"11px 12px",textAlign:"center",color:"#a855f7"}}>{d.commonPct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

// ─── Property Tab ─────────────────────────────────────────────────────────────
function PropertyTab({propNames,submissions,selectedProp,setSelectedProp}){
  const propIds=useMemo(()=>[...new Set(submissions.map(s=>s.propertyId))],[submissions]);
  const subs=useMemo(()=>submissions.filter(s=>s.propertyId===selectedProp),[submissions,selectedProp]);

  const teamPct   =Math.round(safeAvg(subs.filter(s=>s.catScores.team.max>0).map(s=>catPctFn(s.catScores.team))));
  const servicePct=Math.round(safeAvg(subs.filter(s=>s.catScores.service.max>0).map(s=>catPctFn(s.catScores.service))));
  const commonPct =Math.round(safeAvg(subs.filter(s=>s.catScores.common.max>0).map(s=>catPctFn(s.catScores.common))));
  const overallAvg=Math.round(safeAvg(subs.map(s=>s.overallPct)));

  // Build per-item stats for each category
  const catItemData=useMemo(()=>{
    if(!subs.length) return [];
    return Object.entries(CAT_CONFIG).map(([catKey,config])=>{
      const subsWithCat=subs.filter(s=>s.catItems[catKey]?.length>0);
      if(!subsWithCat.length) return null;
      const numItems=subsWithCat[0].catItems[catKey].length;
      const items=Array.from({length:numItems},(_, idx)=>{
        const label=subsWithCat[0].catItems[catKey][idx]?.label||`Item ${idx+1}`;
        const ratings=subsWithCat.map(s=>s.catItems[catKey][idx]?.rating||0);
        const a=avg(ratings);
        return{
          label,
          avg:a,
          pct:Math.round((a/3)*100),
          exceeds:ratings.filter(r=>r===3).length,
          good:ratings.filter(r=>r===2).length,
          needs:ratings.filter(r=>r===1).length,
        };
      });
      const catP=catKey==="team"?teamPct:catKey==="service"?servicePct:commonPct;
      return{catKey,...config,catPctVal:catP,items};
    }).filter(Boolean);
  },[subs]);

  const radarData=catItemData.flatMap(cat=>cat.items.map(item=>({subject:item.label.slice(0,20),value:item.pct,fullMark:100})));

  return(
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
        {propIds.map(id=>(
          <FilterBtn key={id} active={selectedProp===id} color="#f59e0b" label={propNames[id]||PROPERTIES[id]||id} onClick={()=>setSelectedProp(id)}/>
        ))}
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:14}}>
        <StatCard label="Responses" value={subs.length} sub={propNames[selectedProp]||PROPERTIES[selectedProp]||selectedProp}/>
        <StatCard label="Overall Score" value={`${overallAvg}%`} sub="Survey average" color="#f59e0b"/>
        <StatCard label="Service" value={`${servicePct}%`} color="#06b6d4"/>
        <StatCard label="Rating" value={scoreLabel(overallAvg)} color={scoreColor(overallAvg)}/>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
        <Card>
          <SectionTitle>Category Balance</SectionTitle>
          {radarData.length>0?(
            <ResponsiveContainer width="100%" height={260}>
              <RadarChart data={radarData} margin={{top:10,right:40,bottom:10,left:40}}>
                <PolarGrid stroke="rgba(255,255,255,0.07)"/>
                <PolarAngleAxis dataKey="subject" tick={{fill:"rgba(255,255,255,0.4)",fontSize:9}}/>
                <PolarRadiusAxis domain={[0,100]} tick={false} axisLine={false}/>
                <Radar dataKey="value" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.15} strokeWidth={2} dot={{r:3,fill:"#f59e0b"}}/>
              </RadarChart>
            </ResponsiveContainer>
          ):<div style={{color:"rgba(255,255,255,0.3)",fontSize:12,padding:20}}>No radar data yet</div>}
        </Card>
        <Card>
          <SectionTitle>Category Scores</SectionTitle>
          <div style={{display:"flex",flexDirection:"column",gap:22}}>
            {[["Team",teamPct,"#f59e0b"],["Service",servicePct,"#06b6d4"],["Common Areas",commonPct,"#a855f7"]].map(([label,val,color])=>(
              <div key={label}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:8}}>
                  <span style={{fontSize:12,color,fontWeight:600}}>{label}</span>
                  <span style={{fontSize:15,fontWeight:700,color}}>{val}%</span>
                </div>
                <ProgressBar value={val} color={color} height={8}/>
              </div>
            ))}
          </div>
        </Card>
      </div>
      {catItemData.map(cat=>(
        <Card key={cat.catKey}>
          <SectionTitle color={cat.color}>{cat.label} — Item Breakdown</SectionTitle>
          <div style={{display:"flex",flexDirection:"column",gap:14}}>
            {cat.items.map((item,idx)=>(
              <div key={idx}>
                <div style={{display:"grid",gridTemplateColumns:"1fr 70px 55px auto",gap:12,alignItems:"center",marginBottom:6}}>
                  <span style={{fontSize:11}}>{item.label}</span>
                  <span style={{fontSize:20,fontWeight:700,color:scoreColor(item.pct),fontFamily:"Georgia,serif"}}>{item.pct}%</span>
                  <span style={{fontSize:10,color:"rgba(255,255,255,0.3)"}}>{item.avg.toFixed(2)}/3</span>
                  <div style={{display:"flex",gap:12}}>
                    {[["Exceeds",item.exceeds,"#10b981"],["Good",item.good,"#f59e0b"],["Needs",item.needs,"#ef4444"]].map(([l,v,c])=>(
                      <div key={l} style={{display:"flex",alignItems:"center",gap:4,fontSize:10}}>
                        <div style={{width:6,height:6,borderRadius:"50%",background:c}}/>
                        <span style={{color:"rgba(255,255,255,0.4)"}}>{l}</span>
                        <span style={{fontWeight:700,color:c}}>{v}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <ProgressBar value={item.pct} color={scoreColor(item.pct)} height={4}/>
              </div>
            ))}
          </div>
        </Card>
      ))}
      <Card>
        <SectionTitle>Recent Submissions</SectionTitle>
        <table style={{width:"100%",borderCollapse:"separate",borderSpacing:"0 3px",fontSize:11}}>
          <thead>
            <tr style={{fontSize:9,color:"rgba(255,255,255,0.3)",textTransform:"uppercase"}}>
              {["Resident","Date Submitted","Team %","Service %","Common %","Overall %"].map(h=>(
                <th key={h} style={{padding:"5px 10px",textAlign:h==="Resident"||h==="Date Submitted"?"left":"center",fontWeight:500}}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {subs.slice(0,12).map(s=>(
              <tr key={s.id} style={{background:"rgba(255,255,255,0.018)"}}>
                <td style={{padding:"9px 10px"}}>{s.residentName}</td>
                <td style={{padding:"9px 10px",color:"rgba(255,255,255,0.4)"}}>{new Date(s.submittedAt).toLocaleDateString("en-PH",{year:"numeric",month:"short",day:"numeric"})}</td>
                <td style={{padding:"9px 10px",textAlign:"center",color:"#f59e0b"}}>{catPctFn(s.catScores.team)}%</td>
                <td style={{padding:"9px 10px",textAlign:"center",color:"#06b6d4"}}>{catPctFn(s.catScores.service)}%</td>
                <td style={{padding:"9px 10px",textAlign:"center",color:"#a855f7"}}>{catPctFn(s.catScores.common)}%</td>
                <td style={{padding:"9px 10px",textAlign:"center",fontWeight:700,color:scoreColor(s.overallPct)}}>{s.overallPct}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

// ─── Category Tab ─────────────────────────────────────────────────────────────
function CategoryTab({overviewData,selectedCat,setSelectedCat}){
  const cat=CAT_CONFIG[selectedCat];
  const key=selectedCat==="team"?"teamPct":selectedCat==="service"?"servicePct":"commonPct";
  return(
    <div style={{display:"flex",flexDirection:"column",gap:20}}>
      <div style={{display:"flex",gap:8}}>
        {Object.entries(CAT_CONFIG).map(([k,c])=>(
          <FilterBtn key={k} active={selectedCat===k} color={c.color} label={c.label} onClick={()=>setSelectedCat(k)}/>
        ))}
      </div>
      <div style={{display:"grid",gridTemplateColumns:`repeat(${Math.min(overviewData.length,5)},1fr)`,gap:12}}>
        {overviewData.map(d=>(
          <Card key={d.propId} style={{padding:16}}>
            <div style={{fontSize:11,color:"rgba(255,255,255,0.6)",marginBottom:8}}>{d.name}</div>
            <div style={{fontSize:26,fontWeight:700,color:scoreColor(d[key]),fontFamily:"Georgia,serif",lineHeight:1,marginBottom:8}}>{d[key]}%</div>
            <ProgressBar value={d[key]} color={cat.color} height={4}/>
            <div style={{fontSize:9,color:"rgba(255,255,255,0.28)",marginTop:6}}>{d.count} responses</div>
          </Card>
        ))}
      </div>
      <Card>
        <SectionTitle color={cat.color}>{cat.label} Score — All Properties</SectionTitle>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={overviewData.map(d=>({name:d.name,Score:d[key]}))}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)"/>
            <XAxis dataKey="name" tick={{fill:"rgba(255,255,255,0.45)",fontSize:10}} axisLine={false} tickLine={false}/>
            <YAxis domain={[0,100]} tick={{fill:"rgba(255,255,255,0.3)",fontSize:10}} axisLine={false} tickLine={false} tickFormatter={v=>`${v}%`}/>
            <Tooltip content={<Tip/>}/>
            <Bar dataKey="Score" name={`${cat.label} %`} radius={[6,6,0,0]}>
              {overviewData.map((e,i)=><Cell key={i} fill={scoreColor(e[key])}/>)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Card>
      <Card>
        <SectionTitle>All 3 Categories Compared</SectionTitle>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={overviewData.map(d=>({name:d.name,Team:d.teamPct,Service:d.servicePct,"Common Areas":d.commonPct}))} barGap={2} barCategoryGap="20%">
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)"/>
            <XAxis dataKey="name" tick={{fill:"rgba(255,255,255,0.45)",fontSize:10}} axisLine={false} tickLine={false}/>
            <YAxis domain={[0,100]} tick={{fill:"rgba(255,255,255,0.3)",fontSize:10}} axisLine={false} tickLine={false} tickFormatter={v=>`${v}%`}/>
            <Tooltip content={<Tip/>}/>
            <Legend wrapperStyle={{fontSize:11,color:"rgba(255,255,255,0.5)"}}/>
            <Bar dataKey="Team" fill="#f59e0b" radius={[4,4,0,0]}/>
            <Bar dataKey="Service" fill="#06b6d4" radius={[4,4,0,0]}/>
            <Bar dataKey="Common Areas" fill="#a855f7" radius={[4,4,0,0]}/>
          </BarChart>
        </ResponsiveContainer>
      </Card>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
const TABS=[{id:"overview",label:"All Properties"},{id:"property",label:"By Property"},{id:"category",label:"By Category"}];

export default function App(){
  const [connected,setConnected]=useState(false);
  const [apiKey,setApiKey]=useState("");
  const [formId,setFormId]=useState("");
  const [rawResponses,setRawResponses]=useState([]);
  const [lastRefresh,setLastRefresh]=useState(null);
  const [refreshing,setRefreshing]=useState(false);
  const [tab,setTab]=useState("overview");
  const [selectedProp,setSelectedProp]=useState(null);
  const [selectedCat,setSelectedCat]=useState("team");
  const [propNames,setPropNames]=useState({...PROPERTIES});

  // Parse raw API responses into typed submissions
  // Keep ALL submissions including UNK so we can still show them if needed
  const submissions=useMemo(()=>rawResponses.map(mapSubmission),[rawResponses]);
  const validSubs  =useMemo(()=>submissions.filter(s=>s.propertyId!=="UNK"),[submissions]);

  const propIds=useMemo(()=>[...new Set(validSubs.map(s=>s.propertyId))],[validSubs]);

  useEffect(()=>{
    if(!selectedProp&&propIds.length) setSelectedProp(propIds[0]);
  },[propIds]);

  const overviewData=useMemo(()=>propIds.map(pid=>{
    const subs=validSubs.filter(s=>s.propertyId===pid);
    if(!subs.length) return null;
    return{
      propId:pid,
      name:propNames[pid]||PROPERTIES[pid]||pid,
      count:subs.length,
      overallPct:Math.round(safeAvg(subs.map(s=>s.overallPct))),
      teamPct:   Math.round(safeAvg(subs.filter(s=>s.catScores.team.max>0).map(s=>catPctFn(s.catScores.team)))),
      servicePct:Math.round(safeAvg(subs.filter(s=>s.catScores.service.max>0).map(s=>catPctFn(s.catScores.service)))),
      commonPct: Math.round(safeAvg(subs.filter(s=>s.catScores.common.max>0).map(s=>catPctFn(s.catScores.common)))),
    };
  }).filter(Boolean),[propIds,validSubs,propNames]);

  const refresh=useCallback(async()=>{
    if(!apiKey) return;
    setRefreshing(true);
    try{
      const responses=await fetchAllSubmissions(apiKey,formId);
      setRawResponses(responses);
      setLastRefresh(new Date());
    }catch(e){console.error("Refresh error:",e);}
    finally{setRefreshing(false);}
  },[apiKey,formId]);

  useEffect(()=>{
    if(!connected) return;
    const interval=setInterval(refresh,60_000);
    return ()=>clearInterval(interval);
  },[connected,refresh]);

  function handleConnect(key,fid,responses){
    setApiKey(key);setFormId(fid);
    setRawResponses(responses);
    setLastRefresh(new Date());
    setConnected(true);
  }

  if(!connected) return <ConnectScreen onConnect={handleConnect}/>;

  const unkCount=submissions.length-validSubs.length;

  return(
    <div style={{minHeight:"100vh",background:"#090b11",color:"#e8eaf0",fontFamily:"sans-serif"}}>
      <style>{`*{box-sizing:border-box}button{cursor:pointer}::-webkit-scrollbar{width:5px;height:5px}::-webkit-scrollbar-thumb{background:rgba(255,255,255,0.1);border-radius:3px}`}</style>
      <header style={{padding:"0 32px",height:54,borderBottom:"1px solid rgba(255,255,255,0.06)",background:"rgba(9,11,17,0.9)",position:"sticky",top:0,zIndex:100,backdropFilter:"blur(8px)",display:"flex",alignItems:"center",gap:14}}>
        <span style={{fontFamily:"Georgia,serif",fontSize:17}}>Survey Analytics</span>
        <span style={{fontSize:11,padding:"2px 9px",borderRadius:4,background:"rgba(245,158,11,0.1)",color:"#f59e0b",border:"1px solid rgba(245,158,11,0.2)"}}>2026 Customer Satisfaction</span>
        <div style={{marginLeft:"auto",display:"flex",alignItems:"center",gap:10}}>
          {unkCount>0&&<span style={{fontSize:11,color:"rgba(239,68,68,0.6)"}}>⚠ {unkCount} unmatched</span>}
          {lastRefresh&&<span style={{fontSize:11,color:"rgba(255,255,255,0.28)"}}>Updated {lastRefresh.toLocaleTimeString("en-PH",{hour:"2-digit",minute:"2-digit"})}</span>}
          <button onClick={refresh} disabled={refreshing} style={{padding:"5px 13px",borderRadius:6,border:"1px solid rgba(255,255,255,0.1)",background:"transparent",color:refreshing?"rgba(255,255,255,0.25)":"rgba(255,255,255,0.55)",fontSize:12,fontFamily:"sans-serif"}}>
            {refreshing?"Refreshing…":"↻ Refresh"}
          </button>
          <button onClick={()=>{setConnected(false);setRawResponses([]);setSelectedProp(null);}} style={{padding:"5px 13px",borderRadius:6,border:"1px solid rgba(239,68,68,0.22)",background:"rgba(239,68,68,0.07)",color:"#ef4444",fontSize:12,fontFamily:"sans-serif"}}>Disconnect</button>
        </div>
      </header>
      <div style={{padding:"0 32px",borderBottom:"1px solid rgba(255,255,255,0.06)",display:"flex"}}>
        {TABS.map(t=><TabBtn key={t.id} id={t.id} current={tab} label={t.label} onClick={setTab}/>)}
      </div>
      <main style={{padding:"28px 32px",maxWidth:1440,margin:"0 auto"}}>
        {validSubs.length===0?(
          <Card style={{textAlign:"center",padding:60}}>
            <div style={{fontSize:16,color:"rgba(255,255,255,0.4)",marginBottom:8}}>
              {submissions.length>0
                ?`${submissions.length} submission(s) loaded but no property matched. Check your Form ID.`
                :"No submissions found. Check your Form ID and API key."}
            </div>
            <div style={{fontSize:12,color:"rgba(255,255,255,0.25)",marginTop:8}}>
              Total loaded: {submissions.length} | Valid: {validSubs.length} | Unmatched: {unkCount}
            </div>
          </Card>
        ):(
          <>
            {tab==="overview"&&<OverviewTab overviewData={overviewData} propNames={propNames} setPropNames={setPropNames}/>}
            {tab==="property"&&selectedProp&&<PropertyTab propNames={propNames} submissions={validSubs} selectedProp={selectedProp} setSelectedProp={setSelectedProp}/>}
            {tab==="category"&&<CategoryTab overviewData={overviewData} selectedCat={selectedCat} setSelectedCat={setSelectedCat}/>}
          </>
        )}
      </main>
    </div>
  );
}
