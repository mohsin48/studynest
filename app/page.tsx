"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase, supabaseConfigured } from "@/lib/supabase";

type Task = { id: string; title: string; done: boolean; date: string };
type Note = { id: string; title: string; body: string };
const starterTasks: Task[] = [
  { id: "starter-1", title: "Review today's lecture notes", done: false, date: "Today" },
  { id: "starter-2", title: "Practice 20 math problems", done: false, date: "Today" },
  { id: "starter-3", title: "Prepare assignment outline", done: true, date: "Tomorrow" },
];

export default function Home() {
  const [tab, setTab] = useState("Overview");
  const [tasks, setTasks] = useState<Task[]>(starterTasks);
  const [notes, setNotes] = useState<Note[]>([]);
  const [taskText, setTaskText] = useState("");
  const [noteTitle, setNoteTitle] = useState("");
  const [noteBody, setNoteBody] = useState("");
  const [gpa, setGpa] = useState("3.75");
  const [credits, setCredits] = useState("24");
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [workspaceReady, setWorkspaceReady] = useState(false);
  const [demoMode, setDemoMode] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState("");
  const [authError, setAuthError] = useState("");
  const [syncMessage, setSyncMessage] = useState("");

  useEffect(() => {
    if (!supabaseConfigured || !supabase) {
      setAuthReady(true);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setAuthReady(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!authReady) return;
    if (user && supabase) {
      let active = true;
      setWorkspaceReady(false);
      supabase.from("user_workspaces").select("tasks, notes").eq("user_id", user.id).maybeSingle()
        .then(({ data, error }) => {
          if (!active) return;
          if (error) {
            setSyncMessage("Cloud data could not be loaded. Check your Supabase table setup.");
            setTasks(starterTasks);
            setNotes([]);
          } else if (data) {
            setTasks(Array.isArray(data.tasks) ? data.tasks as Task[] : []);
            setNotes(Array.isArray(data.notes) ? data.notes as Note[] : []);
          } else {
            setTasks([]);
            setNotes([]);
          }
          setWorkspaceReady(true);
        });
      return () => { active = false; };
    }
    if (!supabaseConfigured) {
      try {
        const savedTasks = localStorage.getItem("studynest-tasks");
        const savedNotes = localStorage.getItem("studynest-notes");
        if (savedTasks) setTasks(JSON.parse(savedTasks));
        if (savedNotes) setNotes(JSON.parse(savedNotes));
      } catch {}
      setWorkspaceReady(true);
    } else {
      setWorkspaceReady(false);
    }
  }, [user, authReady]);

  useEffect(() => {
    if (!workspaceReady) return;
    const client = supabase;
    if (user && client) {
      setSyncMessage("Saving to your account…");
      const timeout = window.setTimeout(async () => {
        const { error } = await client.from("user_workspaces").upsert({
          user_id: user.id, tasks, notes, updated_at: new Date().toISOString(),
        }, { onConflict: "user_id" });
        setSyncMessage(error ? "Cloud sync failed. Please check your Supabase setup." : "All changes synced");
      }, 500);
      return () => window.clearTimeout(timeout);
    }
    if (!supabaseConfigured) {
      localStorage.setItem("studynest-tasks", JSON.stringify(tasks));
      localStorage.setItem("studynest-notes", JSON.stringify(notes));
    }
  }, [tasks, notes, user, workspaceReady]);

  const completed = tasks.filter(t => t.done).length;
  const progress = tasks.length ? Math.round(completed / tasks.length * 100) : 0;
  const nav = ["Overview", "Study Planner", "Notes", "GPA Calculator"];
  const addTask = () => {
    if (!taskText.trim()) return;
    setTasks(current => [{ id: crypto.randomUUID(), title: taskText.trim(), done: false, date: "Today" }, ...current]);
    setTaskText("");
  };
  const addNote = () => {
    if (!noteTitle.trim() || !noteBody.trim()) return;
    setNotes(current => [{ id: crypto.randomUUID(), title: noteTitle.trim(), body: noteBody.trim() }, ...current]);
    setNoteTitle(""); setNoteBody("");
  };
  const gpaValue = useMemo(() => Math.max(0, Math.min(4, Number(gpa) || 0)), [gpa]);

  const handleAuth = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase) return;
    setAuthBusy(true); setAuthError(""); setAuthMessage("");
    const result = authMode === "signup"
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
    if (result.error) setAuthError(result.error.message);
    else if (authMode === "signup" && !result.data.session) setAuthMessage("Account created. Check your email to confirm your address, then sign in.");
    else setAuthMessage(authMode === "signup" ? "Account created successfully." : "Welcome back!");
    setAuthBusy(false);
  };

  if (!authReady || (user && !workspaceReady)) {
    return <main className="auth-shell"><div className="auth-card"><div className="brand-icon">S</div><h1>Getting your StudyNest ready…</h1><p>Loading your secure student workspace.</p></div></main>;
  }

  if (supabaseConfigured && !user && !demoMode) {
    return <main className="auth-shell"><section className="auth-card">
      <a className="brand auth-brand" href="#"><span className="brand-icon">S</span><span>StudyNest<small>YOUR STUDENT SPACE</small></span></a>
      <div className="eyebrow">WELCOME TO YOUR STUDY SPACE</div>
      <h1>{authMode === "login" ? "Welcome back." : "Create your account."}</h1>
      <p className="auth-subtitle">Sign in to keep your study tasks and notes synced across devices.</p>
      <form onSubmit={handleAuth} className="auth-form">
        <label>Email address<input type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label>
        <label>Password<input type="password" required minLength={6} autoComplete={authMode === "login" ? "current-password" : "new-password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 6 characters"/></label>
        {authError && <p className="auth-error">{authError}</p>}
        {authMessage && <p className="auth-success">{authMessage}</p>}
        <button className="primary auth-submit" disabled={authBusy}>{authBusy ? "Please wait…" : authMode === "login" ? "Sign in" : "Create account"}</button>
      </form>
      <p className="auth-switch">{authMode === "login" ? "New to StudyNest?" : "Already have an account?"} <button onClick={()=>{setAuthMode(authMode === "login" ? "signup" : "login");setAuthError("");setAuthMessage("");}}>{authMode === "login" ? "Create an account" : "Sign in"}</button></p>
    </section></main>;
  }

  return <main className="shell">
    <aside className="sidebar">
      <a className="brand" href="#"><span className="brand-icon">S</span><span>StudyNest<small>YOUR STUDENT SPACE</small></span></a>
      <div className="side-label">WORKSPACE</div>
      {nav.map((item, i) => <button key={item} className={tab === item ? "nav-item active" : "nav-item"} onClick={() => setTab(item)}><span>{["⌂","▦","▤","∑"][i]}</span>{item}</button>)}
      <div className="side-bottom"><div className="help-card"><div className="help-icon">✦</div><b>Keep growing!</b><p>Small steps every day lead to big results.</p></div><div className="profile"><div className="avatar">{user?.email?.[0]?.toUpperCase() ?? "S"}</div><div><b>{user?.email ?? "Student"}</b><small>{user ? "Synced account" : "Local demo"}</small></div><button className="signout" onClick={async()=>{if(user && supabase) await supabase.auth.signOut();else setDemoMode(false);}}>Sign out</button></div></div>
    </aside>
    <section className="main">
      <header className="topbar"><div><span className="crumb">Workspace</span><span className="slash"> / </span><b>{tab}</b></div><div className="top-right"><span className="date-pill">{user ? syncMessage || "✧ Cloud workspace" : "Local demo mode"}</span><div className="avatar small">{user?.email?.[0]?.toUpperCase() ?? "S"}</div></div></header>
      <div className="content">
        {!supabaseConfigured && <div className="setup-banner"><b>Local demo mode</b><span>Add your Supabase project keys to enable secure accounts and cloud sync.</span></div>}
        {tab === "Overview" && <>
          <div className="welcome"><div><div className="eyebrow">A FRESH START ✦</div><h1>Make today <em>count.</em></h1><p>Your goals are closer than you think. Let’s make progress together.</p></div><div className="welcome-art"><div className="sun"></div><div className="book book-one"></div><div className="book book-two"></div><div className="plant">✳</div></div></div>
          <div className="section-head"><div><h2>Your overview</h2><p>A little progress adds up to big results.</p></div><span className="muted">YOUR PROGRESS</span></div>
          <div className="stats"><div className="stat"><div className="stat-top"><span>Tasks completed</span><span className="stat-icon blue">✓</span></div><strong>{completed}<small> / {tasks.length}</small></strong><div className="bar"><i style={{width:progress+"%"}} /></div><small className="positive">{progress}% completion rate</small></div><div className="stat"><div className="stat-top"><span>Saved notes</span><span className="stat-icon lilac">▤</span></div><strong>{notes.length}</strong><small className="positive">Keep your ideas organized</small></div><div className="stat"><div className="stat-top"><span>Study streak</span><span className="stat-icon peach">✦</span></div><strong>3 <small>days</small></strong><small className="positive">You’re building a habit</small></div></div>
          <div className="columns"><div className="panel"><div className="panel-head"><div><h3>Today's focus</h3><p>Your personal to-do list</p></div><button className="text-btn" onClick={() => setTab("Study Planner")}>View all →</button></div><div className="quick-add"><input value={taskText} onChange={e=>setTaskText(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addTask()} placeholder="Add a task for today..." /><button onClick={addTask}>＋</button></div><div className="task-list">{tasks.slice(0,4).map(t=><label className="task" key={t.id}><input type="checkbox" checked={t.done} onChange={()=>setTasks(current=>current.map(x=>x.id===t.id?{...x,done:!x.done}:x))}/><span className={t.done?"done":""}>{t.title}</span><small>{t.date}</small></label>)}</div></div><div className="panel quote-panel"><div className="quote-mark">“</div><h3>One page at a time.<br/>One step at a time.</h3><p>Consistency beats intensity. Show up for your goals today.</p><span className="quote-line"></span><small>YOUR DAILY REMINDER</small></div></div>
        </>}
        {tab === "Study Planner" && <><div className="page-title"><div className="eyebrow">STAY ON TRACK</div><h1>Study planner</h1><p>Plan your work, then make it happen.</p></div><div className="panel"><div className="panel-head"><div><h3>Your tasks</h3><p>{completed} of {tasks.length} completed</p></div><span className="progress-tag">{progress}% done</span></div><div className="quick-add"><input value={taskText} onChange={e=>setTaskText(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addTask()} placeholder="What do you need to study?" /><button onClick={addTask}>＋ Add task</button></div><div className="task-list">{tasks.map(t=><div className="task" key={t.id}><label><input type="checkbox" checked={t.done} onChange={()=>setTasks(current=>current.map(x=>x.id===t.id?{...x,done:!x.done}:x))}/><span className={t.done?"done":""}>{t.title}</span></label><button className="delete" onClick={()=>setTasks(current=>current.filter(x=>x.id!==t.id))}>×</button></div>)}</div>{!tasks.length&&<p className="empty">No tasks yet. Add your first study task above.</p>}</div></>}
        {tab === "Notes" && <><div className="page-title"><div className="eyebrow">YOUR KNOWLEDGE HUB</div><h1>Notes & ideas</h1><p>Keep important thoughts in one place.</p></div><div className="panel note-form"><h3>Create a note</h3><input value={noteTitle} onChange={e=>setNoteTitle(e.target.value)} placeholder="Note title"/><textarea value={noteBody} onChange={e=>setNoteBody(e.target.value)} placeholder="Write something worth remembering..."/><button className="primary" onClick={addNote}>Save note</button></div><div className="notes-grid">{notes.map(n=><article className="note-card" key={n.id}><div className="note-dot">✦</div><h3>{n.title}</h3><p>{n.body}</p><button className="delete" onClick={()=>setNotes(current=>current.filter(x=>x.id!==n.id))}>Delete</button></article>)}</div>{!notes.length&&<p className="empty">Your notes will appear here after you save one.</p>}</>}
        {tab === "GPA Calculator" && <><div className="page-title"><div className="eyebrow">KNOW YOUR PROGRESS</div><h1>GPA calculator</h1><p>Estimate your academic performance with a simple calculator.</p></div><div className="panel calculator"><div className="calc-copy"><div className="stat-icon blue">∑</div><h2>Grade point average</h2><p>Enter your GPA and completed credits to see a quick summary. This is a simple estimate, not an official transcript calculation.</p></div><div className="calc-fields"><label>Current GPA (0.00–4.00)<input type="number" min="0" max="4" step=".01" value={gpa} onChange={e=>setGpa(e.target.value)}/></label><label>Completed credits<input type="number" min="0" value={credits} onChange={e=>setCredits(e.target.value)}/></label><div className="result"><small>YOUR GPA</small><strong>{gpaValue.toFixed(2)} <span>/ 4.00</span></strong><div className="bar"><i style={{width:(gpaValue/4*100)+"%"}} /></div><small>{gpaValue>=3.5?"Excellent progress. Keep it up!":gpaValue>=3?"Good work. Keep improving!":"Every semester is a fresh opportunity."}</small></div></div></div></>}
        <footer>Made for learners, with care. <span>StudyNest © 2026</span></footer>
      </div>
    </section>
  </main>;
}
