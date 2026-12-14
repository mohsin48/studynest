"use client";

import { useEffect, useMemo, useState } from "react";

type Task = { id: number; title: string; done: boolean; date: string };
type Note = { id: number; title: string; body: string };
const starterTasks: Task[] = [
  { id: 1, title: "Review today's lecture notes", done: false, date: "Today" },
  { id: 2, title: "Practice 20 math problems", done: false, date: "Today" },
  { id: 3, title: "Prepare assignment outline", done: true, date: "Tomorrow" },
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
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    try {
      const t = localStorage.getItem("studynest-tasks");
      const n = localStorage.getItem("studynest-notes");
      if (t) setTasks(JSON.parse(t));
      if (n) setNotes(JSON.parse(n));
    } catch {}
    setMounted(true);
  }, []);
  useEffect(() => { if (mounted) localStorage.setItem("studynest-tasks", JSON.stringify(tasks)); }, [tasks, mounted]);
  useEffect(() => { if (mounted) localStorage.setItem("studynest-notes", JSON.stringify(notes)); }, [notes, mounted]);

  const completed = tasks.filter(t => t.done).length;
  const progress = tasks.length ? Math.round(completed / tasks.length * 100) : 0;
  const nav = ["Overview", "Study Planner", "Notes", "GPA Calculator"];
  const addTask = () => {
    if (!taskText.trim()) return;
    setTasks([{ id: Date.now(), title: taskText.trim(), done: false, date: "Today" }, ...tasks]);
    setTaskText("");
  };
  const addNote = () => {
    if (!noteTitle.trim() || !noteBody.trim()) return;
    setNotes([{ id: Date.now(), title: noteTitle.trim(), body: noteBody.trim() }, ...notes]);
    setNoteTitle(""); setNoteBody("");
  };
  const gpaValue = useMemo(() => Math.max(0, Math.min(4, Number(gpa) || 0)), [gpa]);

  return <main className="shell">
    <aside className="sidebar">
      <a className="brand" href="#"><span className="brand-icon">S</span><span>StudyNest<small>YOUR STUDENT SPACE</small></span></a>
      <div className="side-label">WORKSPACE</div>
      {nav.map((item, i) => <button key={item} className={tab === item ? "nav-item active" : "nav-item"} onClick={() => setTab(item)}><span>{["⌂","▦","▤","∑"][i]}</span>{item}</button>)}
      <div className="side-bottom"><div className="help-card"><div className="help-icon">✦</div><b>Keep growing!</b><p>Small steps every day lead to big results.</p></div><div className="profile"><div className="avatar">S</div><div><b>Student</b><small>Free workspace</small></div><span className="dots">•••</span></div></div>
    </aside>
    <section className="main">
      <header className="topbar"><div><span className="crumb">Workspace</span><span className="slash"> / </span><b>{tab}</b></div><div className="top-right"><span className="date-pill">✧ Your space to succeed</span><div className="avatar small">S</div></div></header>
      <div className="content">
        {tab === "Overview" && <>
          <div className="welcome"><div><div className="eyebrow">MONDAY MOTIVATION ✦</div><h1>Make today <em>count.</em></h1><p>Your goals are closer than you think. Let’s make progress together.</p></div><div className="welcome-art"><div className="sun"></div><div className="book book-one"></div><div className="book book-two"></div><div className="plant">✳</div></div></div>
          <div className="section-head"><div><h2>Your overview</h2><p>A little progress adds up to big results.</p></div><span className="muted">THIS WEEK</span></div>
          <div className="stats"><div className="stat"><div className="stat-top"><span>Tasks completed</span><span className="stat-icon blue">✓</span></div><strong>{completed}<small> / {tasks.length}</small></strong><div className="bar"><i style={{width:progress+"%"}} /></div><small className="positive">{progress}% completion rate</small></div><div className="stat"><div className="stat-top"><span>Saved notes</span><span className="stat-icon lilac">▤</span></div><strong>{notes.length}</strong><small className="positive">Keep your ideas organized</small></div><div className="stat"><div className="stat-top"><span>Study streak</span><span className="stat-icon peach">✦</span></div><strong>3 <small>days</small></strong><small className="positive">You’re building a habit</small></div></div>
          <div className="columns"><div className="panel"><div className="panel-head"><div><h3>Today's focus</h3><p>Your personal to-do list</p></div><button className="text-btn" onClick={() => setTab("Study Planner")}>View all →</button></div><div className="quick-add"><input value={taskText} onChange={e=>setTaskText(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addTask()} placeholder="Add a task for today..." /><button onClick={addTask}>＋</button></div><div className="task-list">{tasks.slice(0,4).map(t=><label className="task" key={t.id}><input type="checkbox" checked={t.done} onChange={()=>setTasks(tasks.map(x=>x.id===t.id?{...x,done:!x.done}:x))}/><span className={t.done?"done":""}>{t.title}</span><small>{t.date}</small></label>)}</div></div><div className="panel quote-panel"><div className="quote-mark">“</div><h3>One page at a time.<br/>One step at a time.</h3><p>Consistency beats intensity. Show up for your goals today.</p><span className="quote-line"></span><small>YOUR DAILY REMINDER</small></div></div>
        </>}
        {tab === "Study Planner" && <><div className="page-title"><div className="eyebrow">STAY ON TRACK</div><h1>Study planner</h1><p>Plan your work, then make it happen.</p></div><div className="panel"><div className="panel-head"><div><h3>Your tasks</h3><p>{completed} of {tasks.length} completed</p></div><span className="progress-tag">{progress}% done</span></div><div className="quick-add"><input value={taskText} onChange={e=>setTaskText(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addTask()} placeholder="What do you need to study?" /><button onClick={addTask}>＋ Add task</button></div><div className="task-list">{tasks.map(t=><div className="task" key={t.id}><label><input type="checkbox" checked={t.done} onChange={()=>setTasks(tasks.map(x=>x.id===t.id?{...x,done:!x.done}:x))}/><span className={t.done?"done":""}>{t.title}</span></label><button className="delete" onClick={()=>setTasks(tasks.filter(x=>x.id!==t.id))}>×</button></div>)}</div>{!tasks.length&&<p className="empty">No tasks yet. Add your first study task above.</p>}</div></>}
        {tab === "Notes" && <><div className="page-title"><div className="eyebrow">YOUR KNOWLEDGE HUB</div><h1>Notes & ideas</h1><p>Keep important thoughts in one place.</p></div><div className="panel note-form"><h3>Create a note</h3><input value={noteTitle} onChange={e=>setNoteTitle(e.target.value)} placeholder="Note title"/><textarea value={noteBody} onChange={e=>setNoteBody(e.target.value)} placeholder="Write something worth remembering..."/><button className="primary" onClick={addNote}>Save note</button></div><div className="notes-grid">{notes.map(n=><article className="note-card" key={n.id}><div className="note-dot">✦</div><h3>{n.title}</h3><p>{n.body}</p><button className="delete" onClick={()=>setNotes(notes.filter(x=>x.id!==n.id))}>Delete</button></article>)}</div>{!notes.length&&<p className="empty">Your notes will appear here after you save one.</p>}</>}
        {tab === "GPA Calculator" && <><div className="page-title"><div className="eyebrow">KNOW YOUR PROGRESS</div><h1>GPA calculator</h1><p>Estimate your academic performance with a simple calculator.</p></div><div className="panel calculator"><div className="calc-copy"><div className="stat-icon blue">∑</div><h2>Grade point average</h2><p>Enter your GPA and completed credits to see a quick summary. This is a simple estimate, not an official transcript calculation.</p></div><div className="calc-fields"><label>Current GPA (0.00–4.00)<input type="number" min="0" max="4" step=".01" value={gpa} onChange={e=>setGpa(e.target.value)}/></label><label>Completed credits<input type="number" min="0" value={credits} onChange={e=>setCredits(e.target.value)}/></label><div className="result"><small>YOUR GPA</small><strong>{gpaValue.toFixed(2)} <span>/ 4.00</span></strong><div className="bar"><i style={{width:(gpaValue/4*100)+"%"}} /></div><small>{gpaValue>=3.5?"Excellent progress. Keep it up!":gpaValue>=3?"Good work. Keep improving!":"Every semester is a fresh opportunity."}</small></div></div></div></>}
        <footer>Made for learners, with care. <span>StudyNest © 2026</span></footer>
      </div>
    </section>
  </main>;
}