import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowClockwise, LockKey, Plus, SignOut, Trash } from '@phosphor-icons/react';

const collections = {
  projects: { label: 'Projects', singular: 'project', fields: [
    ['title', 'Title', 'text', true], ['slug', 'Slug', 'text', true], ['summary', 'Summary', 'textarea', true],
    ['category', 'Category', 'text'], ['cover_image_url', 'Cover image URL', 'url'], ['demo_url', 'Demo URL', 'url'],
    ['repository_url', 'Repository URL', 'url'], ['problem_statement', 'Problem statement', 'textarea'],
    ['solution_overview', 'Solution overview', 'textarea'], ['role_description', 'Your role', 'textarea'],
    ['case_study_content', 'Case study content', 'textarea'], ['technologies', 'Technologies (comma separated)', 'text'],
    ['is_featured', 'Feature this project', 'checkbox'], ['status', 'Visibility', 'status'],
  ] },
  articles: { label: 'Articles', singular: 'article', fields: [
    ['title', 'Title', 'text', true], ['slug', 'Slug', 'text', true], ['excerpt', 'Excerpt', 'textarea', true],
    ['body', 'Article body (Markdown)', 'textarea', true], ['cover_image_url', 'Cover image URL', 'url'],
    ['category_id', 'Category ID (optional)', 'number'], ['author_name', 'Author name', 'text'],
    ['tags', 'Tags (comma separated)', 'text'], ['seo_title', 'SEO title', 'text'],
    ['seo_description', 'SEO description', 'textarea'], ['status', 'Visibility', 'status'],
  ] },
  services: { label: 'Services', singular: 'service', fields: [
    ['title', 'Title', 'text', true], ['slug', 'Slug', 'text', true], ['summary', 'Summary', 'textarea', true],
    ['description', 'Description', 'textarea', true], ['deliverables', 'Deliverables', 'textarea'],
    ['starting_price_text', 'Starting price text', 'text'], ['cta_label', 'Call to action label', 'text'],
    ['cta_url', 'Call to action URL', 'url'], ['display_order', 'Display order', 'number'], ['status', 'Visibility', 'status'],
  ] },
};

export default function AdminPage() {
  const [authenticated, setAuthenticated] = useState(false);
  const [checking, setChecking] = useState(true);
  const [password, setPassword] = useState('');
  const [type, setType] = useState('projects');
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const current = collections[type];

  async function request(path, options = {}) {
    const response = await fetch(`/admin-api${path}`, {
      ...options, credentials: 'same-origin',
      headers: { Accept: 'application/json', ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...options.headers },
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result?.error?.message || result?.message || `Request failed (${response.status}).`);
    return result;
  }

  async function refresh(selected = type) {
    setLoading(true); setError('');
    try { const result = await request(`/content/${selected}`); setRecords(result.data || []); }
    catch (reason) { setError(reason.message || 'Could not load content.'); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    let active = true;
    request('/session').then(() => { if (active) setAuthenticated(true); }).catch((reason) => {
      if (active && /settings are missing|not configured/i.test(reason.message)) setError(reason.message);
    })
      .finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, []);
  useEffect(() => { if (authenticated) refresh(type); }, [authenticated, type]);

  async function signIn(event) {
    event.preventDefault(); setSaving(true); setError('');
    try { await request('/login', { method: 'POST', body: JSON.stringify({ password }) }); setPassword(''); setAuthenticated(true); setMessage('Signed in.'); }
    catch (reason) { setError(reason.message || 'Could not sign in.'); }
    finally { setSaving(false); }
  }

  async function signOut() {
    try { await request('/logout', { method: 'POST' }); }
    finally { setAuthenticated(false); setRecords([]); setShowForm(false); setMessage(''); setError(''); }
  }

  function addRecord() {
    setForm(Object.fromEntries(current.fields.map(([key]) => [key,
      key === 'status' ? 'DRAFT' : key === 'author_name' ? 'SJX' : key === 'cta_label' ? 'Discuss a project' : key === 'is_featured' ? false : key === 'display_order' ? '0' : '',
    ])));
    setShowForm(true); setError(''); setMessage('');
  }

  async function saveRecord(event) {
    event.preventDefault(); setSaving(true); setError(''); setMessage('');
    const data = { ...form };
    for (const key of ['technologies', 'tags']) if (key in data) data[key] = String(data[key] || '').split(',').map((value) => value.trim()).filter(Boolean);
    for (const key of ['cover_image_url', 'demo_url', 'repository_url', 'cta_url']) if (key in data && !data[key]) data[key] = null;
    if ('category_id' in data) data.category_id = data.category_id ? Number(data.category_id) : null;
    if ('display_order' in data) data.display_order = Number(data.display_order || 0);
    try {
      await request(`/content/${type}`, { method: 'POST', body: JSON.stringify(data) });
      setShowForm(false); setMessage(`${current.singular[0].toUpperCase()}${current.singular.slice(1)} saved.`); await refresh();
    } catch (reason) { setError(reason.message || 'Could not save this record.'); }
    finally { setSaving(false); }
  }

  async function deleteRecord(record) {
    setError(''); setMessage('');
    try {
      await request(`/content/${type}/${record.id}`, { method: 'DELETE' });
      setRecords((items) => items.filter((item) => String(item.id) !== String(record.id)));
      setMessage(`“${record.title}” was deleted.`); setConfirming(null);
    } catch (reason) { setError(reason.message || 'Could not delete this record.'); }
  }

  if (checking) return <main className="admin-shell"><div className="admin-loading">Checking admin session…</div></main>;
  if (!authenticated) return <main className="admin-shell"><section className="admin-login">
    <div className="admin-wordmark">Sujith<span>.</span> <small>CONTENT ADMIN</small></div><span className="admin-kicker">PRIVATE AREA</span>
    <h1>Manage your <span>content.</span></h1><p>Sign in to add or remove portfolio projects, articles, and services.</p>
    <form onSubmit={signIn} className="admin-login-form"><label>Admin password<input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
      {error && <div className="admin-error" role="alert">{error}</div>}<button className="button button-lime" disabled={saving || !password}><LockKey size={17} />{saving ? 'Signing in…' : 'Sign in'}</button>
    </form><Link className="admin-back-link" to="/">← Back to portfolio</Link>
  </section></main>;

  return <main className="admin-shell"><div className="admin-dashboard">
    <header className="admin-topbar"><Link className="admin-wordmark" to="/">Sujith<span>.</span> <small>CONTENT ADMIN</small></Link><div className="admin-top-actions"><Link to="/" className="admin-back-link">View portfolio ↗</Link><button type="button" className="admin-quiet-button" onClick={signOut}><SignOut size={17} /> Sign out</button></div></header>
    <section className="admin-heading"><div><span className="admin-kicker">PRIVATE CONTENT MANAGER</span><h1>Keep your work <span>in view.</span></h1><p>Add content to your portfolio or remove records you no longer need.</p></div><button type="button" className="button button-lime" onClick={addRecord}><Plus size={18} weight="bold" /> Add {current.singular}</button></section>
    <div className="admin-tabs" role="tablist" aria-label="Content type">{Object.entries(collections).map(([key, item]) => <button type="button" role="tab" aria-selected={type === key} className={type === key ? 'is-active' : ''} key={key} onClick={() => { setType(key); setShowForm(false); setConfirming(null); setMessage(''); setError(''); }}>{item.label}</button>)}</div>
    {message && <div className="admin-success" role="status">{message}</div>}{error && <div className="admin-error" role="alert">{error}</div>}
    {showForm && <section className="admin-panel admin-editor"><div className="admin-panel-heading"><div><span className="admin-kicker">NEW {current.singular.toUpperCase()}</span><h2>Add {current.singular}</h2></div><button type="button" className="admin-quiet-button" onClick={() => setShowForm(false)}>Cancel</button></div>
      <form className="admin-form-grid" onSubmit={saveRecord}>{current.fields.map(([key, label, kind, required]) => <label className={kind === 'textarea' ? 'admin-field admin-field-wide' : 'admin-field'} key={key}>{label}
        {kind === 'textarea' ? <textarea rows={['body', 'case_study_content', 'description'].includes(key) ? 7 : 3} value={form[key] || ''} onChange={(event) => setForm({ ...form, [key]: event.target.value })} required={required} />
          : kind === 'checkbox' ? <span className="admin-check"><input type="checkbox" checked={Boolean(form[key])} onChange={(event) => setForm({ ...form, [key]: event.target.checked })} /> Show as featured</span>
            : kind === 'status' ? <select value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })}><option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option><option value="ARCHIVED">Archived</option></select>
              : <input type={kind} value={form[key] || ''} onChange={(event) => setForm({ ...form, [key]: event.target.value })} required={required} min={kind === 'number' ? 0 : undefined} />}
        {key === 'slug' && <small className="admin-field-hint">Unique URL text, for example my-project-name.</small>}
      </label>)}<div className="admin-form-actions"><button type="button" className="admin-quiet-button" onClick={() => setShowForm(false)}>Cancel</button><button type="submit" className="button button-lime" disabled={saving}>{saving ? 'Saving…' : `Save ${current.singular}`}</button></div></form>
    </section>}
    <section className="admin-panel admin-records"><div className="admin-panel-heading"><div><span className="admin-kicker">YOUR CONTENT</span><h2>{current.label} <span className="admin-count">{records.length}</span></h2></div><button type="button" className="admin-quiet-button" onClick={() => refresh()} disabled={loading}><ArrowClockwise size={17} /> Refresh</button></div>
      {loading ? <p className="admin-empty">Loading {current.label.toLowerCase()}…</p> : records.length ? <div className="admin-record-list">{records.map((record) => <article className="admin-record" key={record.id}><div className="admin-record-info"><div className="admin-record-title"><h3>{record.title}</h3><span className={`admin-status status-${String(record.status || 'DRAFT').toLowerCase()}`}>{record.status || 'DRAFT'}</span></div><p>/{record.slug} <span>·</span> ID {record.id}</p></div>
        {String(confirming) === String(record.id) ? <div className="admin-confirm"><span>Delete permanently?</span><button type="button" className="admin-quiet-button" onClick={() => setConfirming(null)}>Keep</button><button type="button" className="admin-delete-confirm" onClick={() => deleteRecord(record)}>Delete</button></div> : <button type="button" className="admin-delete-button" aria-label={`Delete ${record.title}`} onClick={() => setConfirming(record.id)}><Trash size={18} /> Delete</button>}</article>)}</div>
        : <div className="admin-empty"><strong>No {current.label.toLowerCase()} found.</strong><span>Add your first {current.singular} to make it available in this list.</span></div>}
    </section><p className="admin-footnote">Deleting a record removes it from the database permanently. Draft and archived records remain hidden from the public portfolio.</p>
  </div></main>;
}
