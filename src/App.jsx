import { useState } from "react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const MONTHS = ["May'25","Jun","Jul","Aug","Sep","Oct","Nov","Dec","Jan'26","Feb","Mar","Apr","May'26"];
const BG="#0d1117", CARD="#161b27", BORDER="#1e2d40", TEXT="#e2e8f0", MUTED="#64748b";

async function callClaude(prompt) {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": import.meta.env.VITE_ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true"
    },
    body: JSON.stringify({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 1000,
      messages: [{ role: "user", content: prompt }]
    })
  });
  const d = await r.json();
  return d.content?.[0]?.text || "";
}

function KPI({ label, value, accent, sub }) {
  return (
    <div style={{background:CARD,border:`1px solid ${accent?accent+"33":BORDER}`,borderRadius:12,padding:"18px 22px"}}>
      <div style={{color:MUTED,fontSize:11,textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:8}}>{label}</div>
      <div style={{color:accent||TEXT,fontSize:26,fontWeight:700}}>{value}</div>
      {sub && <div style={{color:sub.pos?"#10b981":"#ef4444",fontSize:12,fontWeight:600,marginTop:4}}>{sub.val}</div>}
    </div>
  );
}

function Slider({ label, val, set, min, max, step, pre="", suf="" }) {
  return (
    <div style={{marginBottom:18}}>
      <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
        <span style={{color:"#94a3b8",fontSize:13}}>{label}</span>
        <span style={{color:"#60a5fa",fontWeight:700,fontSize:14}}>{pre}{val>=1000?val.toLocaleString():val}{suf}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={val}
        onChange={e=>set(+e.target.value)} style={{width:"100%",accentColor:"#3b82f6"}}/>
    </div>
  );
}

function TabBtn({ label, active, onClick }) {
  return (
    <button onClick={onClick} style={{
      background:active?"#1e40af22":"transparent", color:active?"#60a5fa":MUTED,
      border:`1px solid ${active?"#3b82f6":BORDER}`, borderRadius:8, padding:"9px 16px",
      cursor:"pointer", fontSize:13, fontWeight:active?600:400,
    }}>{label}</button>
  );
}

function SearchBar({ placeholder, value, onChange, onSearch, loading, buttonLabel="Search" }) {
  return (
    <div style={{display:"flex",gap:10}}>
      <input value={value} onChange={e=>onChange(e.target.value)}
        onKeyDown={e=>e.key==="Enter"&&onSearch()}
        placeholder={placeholder}
        style={{flex:1,background:BG,border:`1px solid ${BORDER}`,borderRadius:8,color:TEXT,
          padding:"10px 16px",fontSize:14,outline:"none",fontFamily:"inherit"}}/>
      <button onClick={onSearch} disabled={loading||!value.trim()} style={{
        background:loading||!value.trim()?"#1e2d40":"linear-gradient(135deg,#3b82f6,#8b5cf6)",
        color:"#fff",border:"none",borderRadius:8,padding:"10px 22px",
        fontWeight:600,cursor:loading||!value.trim()?"not-allowed":"pointer",fontSize:14,flexShrink:0,
      }}>{loading?"Loading…":buttonLabel}</button>
    </div>
  );
}

// ── Stock Tab ─────────────────────────────────────────────────────────────────
function StockTab() {
  const [query, setQuery]   = useState("");
  const [loading,setLoading]= useState(false);
  const [stock, setStock]   = useState(null);
  const [err, setErr]       = useState(false);

  async function search() {
    if (!query.trim()) return;
    setLoading(true); setStock(null); setErr(false);
    try {
      const raw = await callClaude(
        `You are a financial data API. Return ONLY a single valid JSON object, absolutely no other text, no explanation, no markdown. For the company or ticker: "${query}". JSON shape: {"name":"Full Company Name","ticker":"TICK","revenue":"$XXB","eps":"$X.XX","pe":"XX.X×","margin":"XX.X%","growth":"+X.X% or -X.X%","pos":true,"color":"#hexcolor","prices":[12 realistic monthly closing prices as numbers]}`
      );
      const match = raw.match(/\{[\s\S]*\}/);
      if (!match) throw new Error("No JSON found");
      const parsed = JSON.parse(match[0]);
      parsed.chartData = parsed.prices.map((p, i) => ({ m: MONTHS[i], p }));
      setStock(parsed);
    } catch { setErr(true); }
    setLoading(false);
  }

  return (
    <div style={{display:"flex",flexDirection:"column",gap:18}}>
      <div style={{background:CARD,border:`1px solid ${BORDER}`,borderRadius:12,padding:24}}>
        <div style={{color:TEXT,fontWeight:600,marginBottom:4}}>Stock & Financial Lookup</div>
        <div style={{color:MUTED,fontSize:13,marginBottom:14}}>Enter any company name or ticker symbol</div>
        <SearchBar placeholder="e.g. Apple, TSLA, Goldman Sachs, NVDA…" value={query}
          onChange={setQuery} onSearch={search} loading={loading} buttonLabel="Look Up"/>
      </div>
      {err && <div style={{background:"#450a0a",border:"1px solid #ef4444",borderRadius:10,padding:14,color:"#fca5a5",fontSize:14}}>Lookup failed — please try again.</div>}
      {!stock && !loading && !err && (
        <div style={{background:CARD,border:`1px solid ${BORDER}`,borderRadius:12,padding:40,textAlign:"center"}}>
          <div style={{color:MUTED,fontSize:14}}>Search for any public company to view financials and performance data.</div>
          <div style={{color:MUTED,fontSize:12,marginTop:8,opacity:0.6}}>Try: Apple · Tesla · Goldman Sachs · Samsung · Nvidia · LVMH</div>
        </div>
      )}
      {loading && (
        <div style={{background:CARD,border:`1px solid ${BORDER}`,borderRadius:12,padding:40,textAlign:"center"}}>
          <div style={{color:TEXT,fontWeight:600,marginBottom:6}}>Fetching financial data…</div>
          <div style={{color:MUTED,fontSize:13}}>Claude is generating metrics for {query}</div>
        </div>
      )}
      {stock && (
        <>
          <div style={{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:14}}>
            <KPI label="Annual Revenue"     value={stock.revenue} sub={{val:stock.growth,pos:stock.pos}}/>
            <KPI label="Earnings Per Share" value={stock.eps}     accent="#a78bfa"/>
            <KPI label="P/E Ratio"          value={stock.pe}      accent="#60a5fa"/>
            <KPI label="Profit Margin"      value={stock.margin}  accent="#34d399"/>
          </div>
          <div style={{background:CARD,border:`1px solid ${BORDER}`,borderRadius:12,padding:24}}>
            <div style={{color:TEXT,fontWeight:600,marginBottom:2}}>{stock.name} ({stock.ticker}) · 12-Month Price</div>
            <div style={{color:MUTED,fontSize:12,marginBottom:18}}>Simulated · May 2025 – May 2026</div>
            <ResponsiveContainer width="100%" height={210}>
              <AreaChart data={stock.chartData}>
                <defs>
                  <linearGradient id="sg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor={stock.color} stopOpacity={0.3}/>
                    <stop offset="95%" stopColor={stock.color} stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={BORDER}/>
                <XAxis dataKey="m" tick={{fill:MUTED,fontSize:10}} axisLine={false} tickLine={false}/>
                <YAxis tick={{fill:MUTED,fontSize:10}} axisLine={false} tickLine={false} tickFormatter={v=>`$${v}`}/>
                <Tooltip contentStyle={{background:"#1e293b",border:`1px solid ${BORDER}`,borderRadius:8,color:TEXT}} formatter={v=>[`$${v}`,"Price"]}/>
                <Area type="monotone" dataKey="p" stroke={stock.color} strokeWidth={2} fill="url(#sg)"/>
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </div>
  );
}

// ── Sentiment Tab ─────────────────────────────────────────────────────────────
function SentimentTab() {
  const [text,setText] = useState("");
  const [loading,setLoading] = useState(false);
  const [result,setResult] = useState(null);
  const [err,setErr] = useState(false);

  async function analyze() {
    if (!text.trim()) return;
    setLoading(true); setResult(null); setErr(false);
    try {
      const raw = await callClaude(
        `Analyze this business text for sentiment. Return ONLY valid JSON, no markdown fences, no explanation:\n` +
        `{"overallSentiment":"Positive|Neutral|Negative","score":<0-100>,"investorConfidence":<0-100>,"brandPerception":<0-100>,"customerSentiment":<0-100>,"summary":"<2-3 sentence executive summary>"}\n\nText: ${text}`
      );
      const match = raw.match(/\{[\s\S]*\}/);
      if (!match) throw new Error("No JSON");
      setResult(JSON.parse(match[0]));
    } catch { setErr(true); }
    setLoading(false);
  }

  const sc = s => s==="Positive"?"#10b981":s==="Negative"?"#ef4444":"#f59e0b";
  const metrics = [["Investor Confidence","investorConfidence","#60a5fa"],["Brand Perception","brandPerception","#a78bfa"],["Customer Sentiment","customerSentiment","#34d399"]];

  return (
    <div style={{display:"flex",flexDirection:"column",gap:18}}>
      <div style={{background:CARD,border:`1px solid ${BORDER}`,borderRadius:12,padding:24}}>
        <div style={{color:TEXT,fontWeight:600,marginBottom:4}}>Paste Business Text</div>
        <div style={{color:MUTED,fontSize:13,marginBottom:14}}>Earnings calls · tweets · customer reviews · ad copy · Reddit threads</div>
        <textarea value={text} onChange={e=>setText(e.target.value)} rows={5}
          placeholder="Paste any business text here…"
          style={{width:"100%",background:BG,border:`1px solid ${BORDER}`,borderRadius:8,color:TEXT,
            padding:14,fontSize:14,resize:"vertical",outline:"none",fontFamily:"inherit",boxSizing:"border-box"}}/>
        <button onClick={analyze} disabled={loading||!text.trim()} style={{
          marginTop:10,background:loading||!text.trim()?"#1e2d40":"linear-gradient(135deg,#3b82f6,#8b5cf6)",
          color:"#fff",border:"none",borderRadius:8,padding:"10px 22px",
          fontWeight:600,cursor:loading||!text.trim()?"not-allowed":"pointer",fontSize:14,
        }}>{loading?"Analyzing…":"Analyze Sentiment"}</button>
      </div>
      {err && <div style={{background:"#450a0a",border:"1px solid #ef4444",borderRadius:10,padding:14,color:"#fca5a5",fontSize:14}}>Analysis failed — please try again.</div>}
      {result && (
        <div style={{display:"flex",flexDirection:"column",gap:14}}>
          <div style={{display:"grid",gridTemplateColumns:"1fr repeat(3,1fr)",gap:14}}>
            <div style={{background:CARD,border:`1px solid ${sc(result.overallSentiment)}44`,borderRadius:12,padding:"18px 22px"}}>
              <div style={{color:MUTED,fontSize:11,textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:8}}>Overall</div>
              <div style={{color:sc(result.overallSentiment),fontSize:18,fontWeight:700,marginBottom:4}}>{result.overallSentiment}</div>
              <div style={{color:TEXT,fontSize:30,fontWeight:800}}>{result.score}<span style={{fontSize:14,color:MUTED}}>/100</span></div>
            </div>
            {metrics.map(([label,key,color])=>(
              <div key={key} style={{background:CARD,border:`1px solid ${BORDER}`,borderRadius:12,padding:"18px 22px"}}>
                <div style={{color:MUTED,fontSize:11,textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:8}}>{label}</div>
                <div style={{color,fontSize:26,fontWeight:700,marginBottom:10}}>{result[key]}<span style={{fontSize:13,color:MUTED}}>/100</span></div>
                <div style={{background:BORDER,borderRadius:4,height:5}}>
                  <div style={{background:color,borderRadius:4,height:5,width:`${result[key]}%`,transition:"width 0.8s ease"}}/>
                </div>
              </div>
            ))}
          </div>
          <div style={{background:CARD,border:`1px solid ${BORDER}`,borderRadius:12,padding:24}}>
            <div style={{color:TEXT,fontWeight:600,marginBottom:10}}>Executive Summary</div>
            <p style={{color:"#94a3b8",lineHeight:1.75,margin:0}}>{result.summary}</p>
          </div>
        </div>
      )}
    </div>
  );
}

// ── ROI Tab ───────────────────────────────────────────────────────────────────
function ROITab() {
  const [spend,setSpend] = useState(50000);
  const [eng,setEng]     = useState(3.5);
  const [conv,setConv]   = useState(2.1);
  const [aov,setAov]     = useState(120);

  const reach     = spend * 50;
  const leads     = Math.round(reach * eng / 100);
  const customers = Math.round(leads * conv / 100);
  const revenue   = customers * aov;
  const roi       = ((revenue - spend) / spend * 100).toFixed(1);
  const cac       = customers > 0 ? (spend / customers).toFixed(2) : "—";
  const fmtRev    = revenue >= 1e6 ? `$${(revenue/1e6).toFixed(1)}M` : `$${(revenue/1000).toFixed(0)}K`;

  const funnel = [
    { label:"Reach / Impressions", val:reach,     color:"#60a5fa", w:100 },
    { label:"Engaged Users",       val:leads,     color:"#a78bfa", w:Math.max(3,eng) },
    { label:"Customers Acquired",  val:customers, color:"#10b981", w:Math.max(1.5,conv) },
  ];

  return (
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:20}}>
      <div style={{background:CARD,border:`1px solid ${BORDER}`,borderRadius:12,padding:24}}>
        <div style={{color:TEXT,fontWeight:600,marginBottom:4}}>Campaign Parameters</div>
        <div style={{color:MUTED,fontSize:13,marginBottom:22}}>Adjust sliders to model your marketing spend</div>
        <Slider label="Monthly Ad Spend"  val={spend} set={setSpend} min={1000}  max={500000} step={1000} pre="$"/>
        <Slider label="Engagement Rate"   val={eng}   set={setEng}   min={0.1}   max={15}     step={0.1}  suf="%"/>
        <Slider label="Conversion Rate"   val={conv}  set={setConv}  min={0.1}   max={10}     step={0.1}  suf="%"/>
        <Slider label="Avg. Order Value"  val={aov}   set={setAov}   min={10}    max={2000}   step={5}    pre="$"/>
      </div>
      <div style={{display:"flex",flexDirection:"column",gap:14}}>
        <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14}}>
          <div style={{background:CARD,border:"1px solid #10b98133",borderRadius:12,padding:"18px 22px"}}>
            <div style={{color:MUTED,fontSize:11,textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:8}}>Projected ROI</div>
            <div style={{color:"#10b981",fontSize:26,fontWeight:700}}>{roi}%</div>
          </div>
          <div style={{background:CARD,border:`1px solid ${BORDER}`,borderRadius:12,padding:"18px 22px"}}>
            <div style={{color:MUTED,fontSize:11,textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:8}}>Projected Revenue</div>
            <div style={{color:TEXT,fontSize:26,fontWeight:700}}>{fmtRev}</div>
          </div>
          <div style={{background:CARD,border:`1px solid ${BORDER}`,borderRadius:12,padding:"18px 22px"}}>
            <div style={{color:MUTED,fontSize:11,textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:8}}>CAC</div>
            <div style={{color:TEXT,fontSize:26,fontWeight:700}}>${cac}</div>
          </div>
          <div style={{background:CARD,border:`1px solid ${BORDER}`,borderRadius:12,padding:"18px 22px"}}>
            <div style={{color:MUTED,fontSize:11,textTransform:"uppercase",letterSpacing:"0.1em",marginBottom:8}}>New Customers</div>
            <div style={{color:TEXT,fontSize:26,fontWeight:700}}>{customers.toLocaleString()}</div>
          </div>
        </div>
        <div style={{background:CARD,border:`1px solid ${BORDER}`,borderRadius:12,padding:22,flex:1}}>
          <div style={{color:TEXT,fontWeight:600,marginBottom:16}}>Conversion Funnel</div>
          {funnel.map(({label,val,color,w})=>(
            <div key={label} style={{marginBottom:14}}>
              <div style={{display:"flex",justifyContent:"space-between",marginBottom:6}}>
                <span style={{color:MUTED,fontSize:12}}>{label}</span>
                <span style={{color:TEXT,fontSize:12,fontWeight:600}}>{val.toLocaleString()}</span>
              </div>
              <div style={{background:BORDER,borderRadius:4,height:8}}>
                <div style={{background:color,borderRadius:4,height:8,width:`${w}%`,transition:"width 0.5s ease"}}/>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Exec Tab ──────────────────────────────────────────────────────────────────
function ExecTab() {
  const [company, setCompany] = useState("");
  const [loading, setLoading] = useState(false);
  const [report,  setReport]  = useState(null);
  const [reported, setReported] = useState("");

  async function generate() {
    if (!company.trim()) return;
    setLoading(true); setReport(null);
    const name = company.trim();
    try {
      const raw = await callClaude(
        `You are a senior analyst at McKinsey. Write a concise executive intelligence report for ${name}.\n\n` +
        `Use publicly known financials and market context for this company. If it's a lesser-known company, make reasonable estimates clearly labeled as estimates.\n\n` +
        `Use these exact section headers (bold with **): **Company Overview**, **Financial Health**, **Market Risks**, **Strategic Opportunities**, **Investment Recommendation**.\n` +
        `Use bullet points with • for Risks and Opportunities (3 each). Be direct, data-driven, C-suite tone.`
      );
      setReport(raw);
      setReported(name);
    } catch { setReport(null); }
    setLoading(false);
  }

  function renderMd(text) {
    return text.split('\n').map((line,i)=>{
      const isHeader  = line.startsWith('**') && line.endsWith('**');
      const isBullet  = /^[•\-\*]\s/.test(line.trim());
      const isNumbered= /^\d+\.\s/.test(line.trim());
      if (isHeader) return (
        <div key={i} style={{color:"#60a5fa",fontWeight:700,fontSize:14,marginTop:20,marginBottom:8,
          borderLeft:"3px solid #3b82f6",paddingLeft:12}}>{line.replace(/\*\*/g,'')}</div>
      );
      if (isBullet||isNumbered) return (
        <div key={i} style={{color:"#94a3b8",paddingLeft:16,marginBottom:6,lineHeight:1.65,display:"flex",gap:8}}>
          <span style={{color:"#3b82f6",flexShrink:0}}>▸</span>
          <span>{line.replace(/^[•\-\*\d\.]\s*/,'').replace(/\*\*/g,'')}</span>
        </div>
      );
      if (!line.trim()) return <div key={i} style={{height:6}}/>;
      return <p key={i} style={{color:"#94a3b8",lineHeight:1.7,margin:"0 0 6px"}}>{line.replace(/\*\*/g,'')}</p>;
    });
  }

  return (
    <div style={{display:"flex",flexDirection:"column",gap:18}}>
      <div style={{background:CARD,border:`1px solid ${BORDER}`,borderRadius:12,padding:24}}>
        <div style={{color:TEXT,fontWeight:600,marginBottom:4}}>AI Executive Intelligence</div>
        <div style={{color:MUTED,fontSize:13,marginBottom:14}}>Enter any company — Claude generates a McKinsey-style C-suite intelligence brief</div>
        <SearchBar placeholder="e.g. Apple, SpaceX, JPMorgan Chase, LVMH, ByteDance…"
          value={company} onChange={setCompany} onSearch={generate}
          loading={loading} buttonLabel="Generate Report"/>
      </div>
      {loading && (
        <div style={{background:CARD,border:`1px solid ${BORDER}`,borderRadius:12,padding:40,textAlign:"center"}}>
          <div style={{color:TEXT,fontWeight:600,marginBottom:6}}>Generating Intelligence Report</div>
          <div style={{color:MUTED,fontSize:13}}>Claude is analyzing market data for {company}…</div>
        </div>
      )}
      {report && (
        <div style={{background:CARD,border:`1px solid ${BORDER}`,borderRadius:12,padding:30}}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:22,
            paddingBottom:18,borderBottom:`1px solid ${BORDER}`}}>
            <div>
              <div style={{color:TEXT,fontWeight:800,fontSize:19}}>Executive Intelligence Brief</div>
              <div style={{color:MUTED,fontSize:13,marginTop:3}}>{reported} · {new Date().toLocaleDateString('en-US',{month:'long',day:'numeric',year:'numeric'})}</div>
            </div>
            <div style={{background:"#10b98122",border:"1px solid #10b98166",borderRadius:8,
              padding:"5px 13px",color:"#10b981",fontSize:12,fontWeight:600,flexShrink:0}}>AI Generated</div>
          </div>
          {renderMd(report)}
        </div>
      )}
    </div>
  );
}

// ── App ───────────────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState(0);
  const tabs = ["Stock & Financials","AI Sentiment","Marketing ROI","Executive Brief"];
  return (
    <div style={{minHeight:"100vh",background:BG,fontFamily:"'Inter','Helvetica Neue',Arial,sans-serif",padding:"26px 30px",boxSizing:"border-box"}}>
      <div style={{display:"flex",alignItems:"center",gap:14,marginBottom:26}}>
        <div style={{borderRadius:12,width:44,height:44,flexShrink:0,overflow:"hidden"}}>
          <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" width="44" height="44">
            <rect width="100" height="100" fill="#000"/>
            <rect x="22" y="14" width="56" height="16" rx="1" fill="#d1d5db"/>
            <rect x="22" y="14" width="16" height="42" rx="1" fill="#d1d5db"/>
            <rect x="38" y="42" width="24" height="14" rx="1" fill="#d1d5db"/>
            <path d="M22 86 Q22 56 52 56 L66 56 L66 70 Q38 70 38 86 Z" fill="#d1d5db"/>
          </svg>
        </div>
        <div>
          <div style={{color:TEXT,fontWeight:800,fontSize:21,letterSpacing:"-0.02em"}}>FinSight.io</div>
          <div style={{color:MUTED,fontSize:12,marginTop:2}}>Financial Insights & Marketing Analytics Dashboard | Rick Gurango</div>
        </div>
        <div style={{marginLeft:"auto",display:"flex",gap:8,alignItems:"center"}}>
          <div style={{background:"#10b98122",border:"1px solid #10b98166",borderRadius:6,padding:"4px 12px",color:"#10b981",fontSize:12,fontWeight:600}}>● LIVE</div>
          <div style={{background:CARD,border:`1px solid ${BORDER}`,borderRadius:6,padding:"4px 12px",color:MUTED,fontSize:12}}>May 2026</div>
        </div>
      </div>
      <div style={{display:"flex",gap:8,marginBottom:22}}>
        {tabs.map((t,i)=><TabBtn key={i} label={t} active={tab===i} onClick={()=>setTab(i)}/>)}
      </div>
      {tab===0 && <StockTab/>}
      {tab===1 && <SentimentTab/>}
      {tab===2 && <ROITab/>}
      {tab===3 && <ExecTab/>}
    </div>
  );
}