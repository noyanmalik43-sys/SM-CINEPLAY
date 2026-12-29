import React, { useEffect, useMemo, useState } from "react";
import {
  onAuthStateChanged, signInWithEmailAndPassword, signOut
} from "firebase/auth";
import {
  addDoc, collection, deleteDoc, doc, getDocs, orderBy, query,
  serverTimestamp, updateDoc
} from "firebase/firestore";
import {
  Activity, Film, Clapperboard, LayoutDashboard, LogOut, Plus, Search,
  Settings, ShieldCheck, Tv, Users, X, Pencil, Trash2, Upload, Eye,
  EyeOff, LoaderCircle, Menu, RefreshCw
} from "lucide-react";
import { auth, db } from "./firebase";

const ADMIN_UID = "REPLACE_WITH_YOUR_FIREBASE_ADMIN_UID";

const emptyMovie = {
  title: "", description: "", language: "Hindi", genre: "Action",
  releaseYear: new Date().getFullYear(), quality: "1080p",
  posterUrl: "", bannerUrl: "", videoUrl: "", status: "draft",
  featured: false, type: "movie"
};
const emptySeries = {
  title: "", description: "", language: "Hindi", genre: "Drama",
  releaseYear: new Date().getFullYear(), posterUrl: "", bannerUrl: "",
  status: "draft", featured: false, type: "series"
};

function Login({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e) {
    e.preventDefault(); setBusy(true); setError("");
    try { await onLogin(email.trim(), password); }
    catch { setError("Login nahi hua. Email/password check karo aur Firebase Authentication setup verify karo."); }
    finally { setBusy(false); }
  }
  return <main className="login-wrap">
    <form className="login-card" onSubmit={submit}>
      <div className="brand-mark">SM<span>▶</span></div>
      <p className="eyebrow">SM CINEPLAY CONTROL ROOM</p>
      <h1>Admin Login</h1>
      <p className="muted">Sign in with your authorized administrator account.</p>
      <label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required placeholder="admin@example.com" autoComplete="username" /></label>
      <label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required placeholder="Your password" autoComplete="current-password" /></label>
      {error && <div className="error">{error}</div>}
      <button className="primary full" disabled={busy}>{busy ? "Signing in..." : "Sign in securely"}</button>
      <p className="tiny center">Access is restricted to the configured admin UID.</p>
    </form>
  </main>;
}

function Field({ label, children }) {
  return <label className="field">{label}{children}</label>;
}

function ContentModal({ kind, item, onClose, onSave }) {
  const [form, setForm] = useState(item || (kind === "movie" ? emptyMovie : emptySeries));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const isMovie = kind === "movie";
  const set = (key, value) => setForm(old => ({...old, [key]: value}));
  async function save(e) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      let next = {...form, type: kind, releaseYear: Number(form.releaseYear)};
      if (!next.title.trim()) throw new Error("Title zaroori hai.");
      await onSave(next);
      onClose();
    } catch (err) { setError(err.message || "Save nahi hua. Firebase rules aur connection check karo."); }
    finally { setBusy(false); }
  }
  return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget && onClose()}>
    <form className="modal" onSubmit={save}>
      <div className="modal-head"><div><p className="eyebrow">{item ? "EDIT CONTENT" : "NEW CONTENT"}</p><h2>{item ? "Update" : "Add"} {isMovie ? "Movie" : "Web Series"}</h2></div><button type="button" className="icon-btn" onClick={onClose}><X/></button></div>
      <div className="form-grid">
        <Field label="Title *"><input value={form.title} onChange={e=>set("title",e.target.value)} required /></Field>
        <Field label="Language"><select value={form.language} onChange={e=>set("language",e.target.value)}>{["Hindi","English","Tamil","Telugu","Malayalam","Kannada","Bengali","Other"].map(x=><option key={x}>{x}</option>)}</select></Field>
        <Field label="Genre"><select value={form.genre} onChange={e=>set("genre",e.target.value)}>{["Action","Comedy","Drama","Horror","Romance","Thriller","Adventure","Sci-Fi","Animation","Documentary","Other"].map(x=><option key={x}>{x}</option>)}</select></Field>
        <Field label="Release year"><input type="number" min="1888" max="2100" value={form.releaseYear} onChange={e=>set("releaseYear",e.target.value)} /></Field>
        {isMovie && <Field label="Video quality"><select value={form.quality} onChange={e=>set("quality",e.target.value)}>{["360p","480p","720p","1080p","4K"].map(x=><option key={x}>{x}</option>)}</select></Field>}
        <Field label="Publish status"><select value={form.status} onChange={e=>set("status",e.target.value)}><option value="draft">Draft</option><option value="published">Published</option></select></Field>
        <Field label="Poster image URL"><input type="url" value={form.posterUrl || ""} onChange={e=>set("posterUrl",e.target.value)} placeholder="https://example.com/poster.jpg" /></Field>
        <Field label="Banner image URL"><input type="url" value={form.bannerUrl || ""} onChange={e=>set("bannerUrl",e.target.value)} placeholder="https://example.com/banner.jpg" /></Field>
        {isMovie && <Field label="Authorized video URL"><input type="url" value={form.videoUrl || ""} onChange={e=>set("videoUrl",e.target.value)} placeholder="https://..." /></Field>}
        <Field label="Description"><textarea rows="4" value={form.description} onChange={e=>set("description",e.target.value)} /></Field>
      </div>
      <label className="check"><input type="checkbox" checked={!!form.featured} onChange={e=>set("featured",e.target.checked)} /> Show in featured section</label>
      {error && <div className="error">{error}</div>}
      <div className="modal-actions"><button type="button" className="secondary" onClick={onClose}>Cancel</button><button className="primary" disabled={busy}>{busy ? "Saving..." : "Save content"}</button></div>
    </form>
  </div>;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [section, setSection] = useState("dashboard");
  const [movies, setMovies] = useState([]);
  const [series, setSeries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modal, setModal] = useState(null);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [mobileNav, setMobileNav] = useState(false);

  useEffect(() => onAuthStateChanged(auth, current => { setUser(current); setAuthReady(true); }), []);
  const isAdmin = !!user && user.uid === ADMIN_UID;

  async function loadContent() {
    if (!isAdmin) return;
    setLoading(true);
    try {
      const [m, s] = await Promise.all([
        getDocs(query(collection(db,"movies"), orderBy("createdAt","desc"))),
        getDocs(query(collection(db,"series"), orderBy("createdAt","desc")))
      ]);
      setMovies(m.docs.map(d=>({id:d.id,...d.data()})));
      setSeries(s.docs.map(d=>({id:d.id,...d.data()})));
    } catch (e) { setNotice("Data load error: " + e.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { if (isAdmin) loadContent(); }, [isAdmin]);

  async function login(email,password) {
    const result = await signInWithEmailAndPassword(auth,email,password);
    if (result.user.uid !== ADMIN_UID) { await signOut(auth); throw new Error("Not authorized"); }
  }
  async function saveContent(kind, data) {
    const target = kind === "movie" ? "movies" : "series";
    if (data.id) {
      const {id,...payload} = data;
      await updateDoc(doc(db,target,id), {...payload, updatedAt: serverTimestamp()});
    } else {
      const {id,...payload} = data;
      await addDoc(collection(db,target), {...payload, createdAt: serverTimestamp(), updatedAt: serverTimestamp()});
    }
    setNotice("Content saved successfully.");
    await loadContent();
  }
  async function removeContent(kind, item) {
    if (!window.confirm(`Delete "${item.title}"? This cannot be undone.`)) return;
    const target = kind === "movie" ? "movies" : "series";
    try {
      await deleteDoc(doc(db,target,item.id));
      setNotice("Content deleted.");
      await loadContent();
    } catch(e) { setNotice("Delete error: " + e.message); }
  }
  async function togglePublish(kind,item) {
    const target = kind === "movie" ? "movies" : "series";
    try {
      await updateDoc(doc(db,target,item.id), {status:item.status==="published"?"draft":"published", updatedAt:serverTimestamp()});
      await loadContent();
    } catch(e) { setNotice("Update error: "+e.message); }
  }

  const all = [...movies.map(x=>({...x,kind:"movie"})),...series.map(x=>({...x,kind:"series"}))];
  const filtered = all.filter(x => `${x.title} ${x.genre} ${x.language}`.toLowerCase().includes(search.toLowerCase()));
  const stats = useMemo(()=>({
    movies: movies.length, series: series.length,
    published: all.filter(x=>x.status==="published").length,
    drafts: all.filter(x=>x.status!=="published").length
  }),[movies,series]);
  if (!authReady) return <div className="loading-screen"><LoaderCircle className="spin"/> Checking admin session...</div>;
  if (!user || !isAdmin) return <Login onLogin={login}/>;

  const nav = [
    ["dashboard","Dashboard",LayoutDashboard],
    ["movies","Movies",Film],
    ["series","Web Series",Tv],
    ["content","All Content",Clapperboard],
    ["users","Users",Users],
    ["settings","Settings",Settings]
  ];
  const title = nav.find(n=>n[0]===section)?.[1] || "Dashboard";
  function contentTable(items) {
    return <div className="table-wrap"><table><thead><tr><th>Content</th><th>Type</th><th>Language</th><th>Status</th><th>Actions</th></tr></thead><tbody>
      {items.map(item=><tr key={item.kind+item.id}><td><div className="content-cell">{item.posterUrl ? <img src={item.posterUrl} alt="" /> : <div className="poster-placeholder"><Film size={18}/></div>}<div><b>{item.title}</b><small>{item.genre || "Uncategorized"} · {item.releaseYear || "—"}</small></div></div></td><td>{item.kind==="movie"?"Movie":"Series"}</td><td>{item.language || "—"}</td><td><span className={`status ${item.status}`}>{item.status || "draft"}</span></td><td><div className="actions"><button title="Edit" className="icon-btn" onClick={()=>setModal({kind:item.kind,item})}><Pencil size={16}/></button><button title="Publish/unpublish" className="icon-btn" onClick={()=>togglePublish(item.kind,item)}>{item.status==="published"?<EyeOff size={16}/>:<Eye size={16}/>}</button><button title="Delete" className="icon-btn danger" onClick={()=>removeContent(item.kind,item)}><Trash2 size={16}/></button></div></td></tr>)}
      {!items.length && <tr><td colSpan="5" className="empty">No content found. Add your first title.</td></tr>}
    </tbody></table></div>;
  }
  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav?"open":""}`}>
      <div className="side-brand"><div className="brand-mark small">SM<span>▶</span></div><div><b>SM CINEPLAY</b><small>ADMIN CONSOLE</small></div><button className="icon-btn mobile-close" onClick={()=>setMobileNav(false)}><X/></button></div>
      <div className="nav-label">WORKSPACE</div>
      {nav.map(([id,label,Icon])=><button key={id} className={`nav-item ${section===id?"active":""}`} onClick={()=>{setSection(id);setMobileNav(false);}}><Icon size={18}/>{label}{id==="users"&&<span className="soon">Soon</span>}</button>)}
      <div className="sidebar-bottom"><div className="admin-chip"><div className="avatar">{(user.email||"A")[0].toUpperCase()}</div><div><b>Administrator</b><small>{user.email}</small></div></div><button className="nav-item logout" onClick={()=>signOut(auth)}><LogOut size={18}/>Sign out</button></div>
    </aside>
    {mobileNav && <div className="scrim" onClick={()=>setMobileNav(false)} />}
    <main className="main">
      <header className="topbar"><button className="icon-btn menu-btn" onClick={()=>setMobileNav(true)}><Menu/></button><div><p className="eyebrow">CONTROL ROOM / {title.toUpperCase()}</p><h1>{title}</h1></div><div className="top-actions"><span className="secure"><ShieldCheck size={15}/> Secure session</span><button className="icon-btn" onClick={loadContent} title="Refresh"><RefreshCw size={17}/></button></div></header>
      {notice && <div className="notice">{notice}<button className="icon-btn" onClick={()=>setNotice("")}><X size={15}/></button></div>}
      {section==="dashboard" && <>
        <section className="welcome"><div><p className="eyebrow">OVERVIEW</p><h2>Your content, under control.</h2><p>Manage your licensed movie and series catalogue from one place.</p></div><button className="primary" onClick={()=>setModal({kind:"movie"})}><Plus size={17}/> Add movie</button></section>
        <div className="stats-grid">
          {[["Total movies",stats.movies,Film],["Web series",stats.series,Tv],["Published",stats.published,Eye],["Drafts",stats.drafts,Activity]].map(([label,value,Icon])=><div className="stat-card" key={label}><div className="stat-top"><span>{label}</span><Icon size={18}/></div><strong>{value}</strong><small>Current catalogue</small></div>)}
        </div>
        <section className="panel"><div className="panel-head"><div><h3>Recently added</h3><p>Latest titles in your catalogue</p></div><button className="text-btn" onClick={()=>setSection("content")}>View all →</button></div>{contentTable(all.slice(0,6))}</section>
      </>}
      {(section==="movies"||section==="series"||section==="content") && <section className="panel"><div className="panel-head"><div><h3>{section==="movies"?"Movie library":section==="series"?"Series library":"All content"}</h3><p>Manage your catalogue and publishing status.</p></div><button className="primary" onClick={()=>setModal({kind:section==="series"?"series":"movie"})}><Plus size={17}/> Add {section==="series"?"series":"movie"}</button></div><div className="toolbar"><div className="searchbox"><Search size={17}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search title, genre, language..." /></div><span className="muted tiny">{loading?"Loading...":`${(section==="movies"?filtered.filter(x=>x.kind==="movie"):section==="series"?filtered.filter(x=>x.kind==="series"):filtered).length} items`}</span></div>{contentTable(section==="movies"?filtered.filter(x=>x.kind==="movie"):section==="series"?filtered.filter(x=>x.kind==="series"):filtered)}</section>}
      {section==="users" && <section className="panel placeholder-panel"><Users size={34}/><h2>User management comes next</h2><p>Public user accounts should be added after the viewer app and its privacy rules are designed.</p></section>}
      {section==="settings" && <section className="panel placeholder-panel"><Settings size={34}/><h2>Project settings</h2><p>Admin access is restricted by the Firebase UID configured in the source code and security rules.</p><p className="tiny">Never share your Firebase service-account private key in the browser or GitHub.</p></section>}
      <footer>SM CINEPLAY ADMIN <span>·</span> Manage content you own or are licensed to distribute.</footer>
    </main>
    {modal && <ContentModal kind={modal.kind} item={modal.item} onClose={()=>setModal(null)} onSave={data=>saveContent(modal.kind,data)} />}
  </div>;
}
