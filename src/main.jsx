import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  ArrowRight,
  Brain,
  Check,
  Circle,
  LogOut,
  Plus,
  RefreshCw,
  Sparkles,
  Target,
} from 'lucide-react';
import './styles.css';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001/api';

function api(path, options = {}) {
  const token = localStorage.getItem('journal_token');
  return fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  }).then(async response => {
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'Request failed');
    return data;
  });
}

function App() {
  const [token, setToken] = useState(localStorage.getItem('journal_token') || '');
  const [user, setUser] = useState(null);
  const [objectives, setObjectives] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [selectedDetail, setSelectedDetail] = useState(null);
  const [quests, setQuests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const selectedObjective = selectedDetail?.objective || objectives.find(o => o._id === selectedId) || null;
  const completion = useMemo(() => {
    if (!quests.length) return 0;
    const done = quests.filter(q => q.status === 'done').length;
    return Math.round((done / quests.length) * 100);
  }, [quests]);

  useEffect(() => {
    if (!token) return;
    api('/auth/me')
      .then(res => setUser(res.user))
      .catch(() => logout());
    loadObjectives();
  }, [token]);

  useEffect(() => {
    if (!selectedId) return;
    api(`/objectives/${selectedId}`)
      .then(res => {
        setSelectedDetail(res);
        setQuests(res.quests || []);
      })
      .catch(err => setError(err.message));
  }, [selectedId]);

  function logout() {
    localStorage.removeItem('journal_token');
    setToken('');
    setUser(null);
    setObjectives([]);
    setSelectedId('');
    setSelectedDetail(null);
    setQuests([]);
  }

  function loadObjectives() {
    setLoading(true);
    api('/objectives?limit=50')
      .then(res => {
        setObjectives(res.items || []);
        if (!selectedId && res.items?.length) setSelectedId(res.items[0]._id);
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }

  async function createObjective(formData) {
    const payload = Object.fromEntries(formData.entries());
    payload.tags = String(payload.tags || '').split(',').map(s => s.trim()).filter(Boolean);
    const res = await api('/objectives', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setObjectives(prev => [res.objective, ...prev]);
    setSelectedId(res.objective._id);
  }

  async function createQuest(formData) {
    if (!selectedObjective) return;
    const title = String(formData.get('title') || '').trim();
    if (!title) return;
    const res = await api('/quests', {
      method: 'POST',
      body: JSON.stringify({
        objectiveId: selectedObjective._id,
        title,
        body: formData.get('body') || '',
        type: formData.get('type') || 'mission',
      }),
    });
    setQuests(prev => [res.quest, ...prev]);
  }

  async function toggleQuest(quest) {
    const status = quest.status === 'done' ? 'open' : 'done';
    const res = await api(`/quests/${quest._id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setQuests(prev => prev.map(q => q._id === quest._id ? res.quest : q));
  }

  async function generateQuests() {
    if (!selectedObjective) return;
    setLoading(true);
    try {
      const res = await api('/ai/quest-plan', {
        method: 'POST',
        body: JSON.stringify({ objectiveId: selectedObjective._id }),
      });
      for (const q of res.quests || []) {
        await api('/quests', {
          method: 'POST',
          body: JSON.stringify({
            objectiveId: selectedObjective._id,
            title: q.title,
            body: q.body || '',
            type: q.type || 'mission',
            steps: q.steps || [],
            aiMeta: { generated: true, model: res.source },
          }),
        });
      }
      const detail = await api(`/objectives/${selectedObjective._id}`);
      setSelectedDetail(detail);
      setQuests(detail.quests || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  if (!token) {
    return <AuthScreen onAuthed={(nextToken, nextUser) => {
      localStorage.setItem('journal_token', nextToken);
      setToken(nextToken);
      setUser(nextUser);
    }} />;
  }

  return (
    <main className="shell">
      <div className="background-grid" />
      <header className="topbar">
        <div>
          <span className="eyebrow">Funnel Journal</span>
          <h1>Objectives into quests.</h1>
        </div>
        <div className="user-chip">
          <span>{user?.displayName || user?.email}</span>
          <button type="button" onClick={logout} aria-label="Log out"><LogOut size={16} /></button>
        </div>
      </header>

      {error && <button className="error" type="button" onClick={() => setError('')}>{error}</button>}

      <section className="dashboard">
        <aside className="rail">
          <div className="rail-head">
            <strong>Objectives</strong>
            <button type="button" onClick={loadObjectives} aria-label="Reload objectives"><RefreshCw size={15} /></button>
          </div>

          <form className="objective-form" action={async formData => createObjective(formData)}>
            <input name="title" placeholder="New objective" required />
            <textarea name="desiredState" placeholder="Desired state" rows="2" />
            <input name="tags" placeholder="tags, comma, separated" />
            <button type="submit"><Plus size={15} /> Add</button>
          </form>

          <div className="objective-list">
            {objectives.map(objective => (
              <button
                key={objective._id}
                type="button"
                className={objective._id === selectedId ? 'objective active' : 'objective'}
                onClick={() => setSelectedId(objective._id)}
              >
                <span><Target size={15} /> {objective.title}</span>
                <small>{objective.status}</small>
              </button>
            ))}
            {!objectives.length && !loading && <p className="empty">Create an objective to start the loop.</p>}
          </div>
        </aside>

        <section className="workbench">
          {selectedObjective ? (
            <>
              <div className="objective-hero">
                <div>
                  <span className="eyebrow">Selected objective</span>
                  <h2>{selectedObjective.title}</h2>
                  <p>{selectedObjective.desiredState || 'Define the desired state and turn it into quests.'}</p>
                </div>
                <div className="meter">
                  <strong>{completion}%</strong>
                  <span>quest completion</span>
                </div>
              </div>

              <div className="action-strip">
                <button type="button" onClick={generateQuests} disabled={loading}>
                  <Sparkles size={16} /> {loading ? 'Thinking...' : 'Generate quests'}
                </button>
                <span>{quests.length} quest{quests.length === 1 ? '' : 's'} in this objective</span>
              </div>

              <div className="quest-grid">
                <form className="quest-composer" action={async formData => createQuest(formData)}>
                  <span className="eyebrow">Manual quest</span>
                  <input name="title" placeholder="Quest title" required />
                  <textarea name="body" placeholder="What needs to happen?" rows="4" />
                  <select name="type" defaultValue="mission">
                    <option value="mission">Mission</option>
                    <option value="todo">Todo</option>
                    <option value="note">Note</option>
                    <option value="reflection">Reflection</option>
                    <option value="plan">Plan</option>
                  </select>
                  <button type="submit"><ArrowRight size={16} /> Create quest</button>
                </form>

                <div className="quests">
                  {quests.map(quest => (
                    <article key={quest._id} className={quest.status === 'done' ? 'quest done' : 'quest'}>
                      <button type="button" className="quest-check" onClick={() => toggleQuest(quest)}>
                        {quest.status === 'done' ? <Check size={16} /> : <Circle size={16} />}
                      </button>
                      <div>
                        <div className="quest-meta">
                          <span>{quest.type}</span>
                          <span>{quest.status}</span>
                          {quest.aiMeta?.generated && <span>AI</span>}
                        </div>
                        <h3>{quest.title}</h3>
                        {quest.body && <p>{quest.body}</p>}
                        {!!quest.steps?.length && (
                          <ul>
                            {quest.steps.slice(0, 4).map(step => <li key={step._id || step.title}>{step.title}</li>)}
                          </ul>
                        )}
                      </div>
                    </article>
                  ))}
                  {!quests.length && <p className="empty">No quests yet. Generate or create the first one.</p>}
                </div>
              </div>
            </>
          ) : (
            <div className="blank-state">
              <Brain size={42} />
              <h2>No objective selected.</h2>
              <p>Create one on the left. The journal becomes useful the moment an objective has quests attached.</p>
            </div>
          )}
        </section>
      </section>
    </main>
  );
}

function AuthScreen({ onAuthed }) {
  const [mode, setMode] = useState('login');
  const [error, setError] = useState('');

  async function submit(formData) {
    try {
      const payload = Object.fromEntries(formData.entries());
      const res = await api(`/auth/${mode}`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      onAuthed(res.token, res.user);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <main className="auth-shell">
      <div className="auth-card">
        <span className="eyebrow">Funnel Journal</span>
        <h1>Make the objective real.</h1>
        <p>Private objectives, concrete quests, optional AI planning. Standalone template, clean enough to fork.</p>
        {error && <button className="error" type="button" onClick={() => setError('')}>{error}</button>}
        <form action={submit}>
          {mode === 'register' && <input name="displayName" placeholder="Display name" />}
          <input name="email" type="email" placeholder="Email" required />
          <input name="password" type="password" placeholder="Password" required minLength="8" />
          <button type="submit">{mode === 'login' ? 'Log in' : 'Create account'}</button>
        </form>
        <button className="mode-toggle" type="button" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
          {mode === 'login' ? 'Need an account?' : 'Already have an account?'}
        </button>
      </div>
    </main>
  );
}

createRoot(document.getElementById('root')).render(<App />);
