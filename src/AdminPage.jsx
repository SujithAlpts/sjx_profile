import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowClockwise, LockKey, Plus, SignOut, Trash } from '@phosphor-icons/react';

const collections = {
  projects: { label: 'Projects', singular: 'project', fields: [
    ['title', 'Title', 'text', true], ['slug', 'Slug', 'text', true], ['summary', 'Summary', 'textarea', true],
    ['seo_title', 'SEO title', 'text'], ['seo_description', 'SEO description', 'textarea'],
    ['category', 'Category', 'text'], ['cover_image_url', 'Cover image', 'image'], ['cover_image_alt', 'Cover image description', 'text'], ['demo_url', 'Demo URL', 'url'],
    ['repository_url', 'Repository URL', 'url'], ['problem_statement', 'Problem statement', 'textarea'],
    ['solution_overview', 'Solution overview', 'textarea'], ['role_description', 'Your role', 'textarea'],
    ['case_study_content', 'Case study content', 'textarea'], ['technologies', 'Technologies (comma separated)', 'text'],
    ['is_featured', 'Feature this project', 'checkbox'], ['status', 'Visibility', 'status'],
  ] },
  articles: { label: 'Articles', singular: 'article', fields: [
    ['title', 'Title', 'text', true], ['slug', 'Slug', 'text', true], ['excerpt', 'Excerpt', 'textarea', true],
    ['body', 'Article body (Markdown)', 'textarea', true], ['cover_image_url', 'Cover image', 'article-image'],
    ['category_id', 'Category ID (optional)', 'number'], ['author_name', 'Author name', 'text'],
    ['tags', 'Tags (comma separated)', 'text'], ['seo_title', 'SEO title', 'text'],
    ['seo_description', 'SEO description', 'textarea'], ['status', 'Visibility', 'status'],
  ] },
  services: { label: 'Services', singular: 'service', fields: [
    ['title', 'Title', 'text', true], ['slug', 'Slug', 'text', true], ['summary', 'Summary', 'textarea', true],
    ['seo_title', 'SEO title', 'text'], ['seo_description', 'SEO description', 'textarea'],
    ['description', 'Description', 'textarea', true], ['deliverables', 'Deliverables', 'textarea'],
    ['starting_price_text', 'Starting price text', 'text'], ['cta_label', 'Call to action label', 'text'],
    ['cta_url', 'Call to action URL', 'url'], ['display_order', 'Display order', 'number'], ['status', 'Visibility', 'status'],
  ] },
};

function adminImageUrl(value) {
  if (!value || /^https?:\/\//i.test(value)) return value || '';
  const base = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '');
  return value.startsWith('/api/v1/') ? `${base}${value.slice('/api/v1'.length)}` : value;
}

export default function AdminPage() {
  const [authenticated, setAuthenticated] = useState(false);
  const [checking, setChecking] = useState(true);
  const [password, setPassword] = useState('');
  const [type, setType] = useState('projects');
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({});
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState('');
  const [inlineFiles, setInlineFiles] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [contactDetails, setContactDetails] = useState({ email_address: '', phone_number: '' });
  const [contactLoading, setContactLoading] = useState(false);
  const [contactSaving, setContactSaving] = useState(false);
  const [contactMessage, setContactMessage] = useState('');
  const [contactError, setContactError] = useState('');
  const current = collections[type];

  useEffect(() => {
    if (!coverFile) { setCoverPreview(''); return undefined; }
    const preview = URL.createObjectURL(coverFile);
    setCoverPreview(preview);
    return () => URL.revokeObjectURL(preview);
  }, [coverFile]);

  async function request(path, options = {}) {
    const response = await fetch(`/admin-api${path}`, {
      ...options, credentials: 'same-origin',
      headers: { Accept: 'application/json', ...(options.body && !(options.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}), ...options.headers },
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

  async function refreshContactDetails() {
    setContactLoading(true); setContactError('');
    try {
      const result = await request('/contact-details');
      setContactDetails(result.data || { email_address: '', phone_number: '' });
    } catch (reason) { setContactError(reason.message || 'Could not load contact details.'); }
    finally { setContactLoading(false); }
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
  useEffect(() => { if (authenticated) refreshContactDetails(); }, [authenticated]);

  async function saveContactDetails(event) {
    event.preventDefault(); setContactSaving(true); setContactError(''); setContactMessage('');
    try {
      await request('/contact-details', { method: 'PUT', body: JSON.stringify(contactDetails) });
      setContactMessage('Contact details saved.');
      await refreshContactDetails();
    } catch (reason) { setContactError(reason.message || 'Could not save contact details.'); }
    finally { setContactSaving(false); }
  }

  async function signIn(event) {
    event.preventDefault(); setSaving(true); setError('');
    try { await request('/login', { method: 'POST', body: JSON.stringify({ password }) }); setPassword(''); setAuthenticated(true); setMessage('Signed in.'); }
    catch (reason) { setError(reason.message || 'Could not sign in.'); }
    finally { setSaving(false); }
  }

  async function signOut() {
    try { await request('/logout', { method: 'POST' }); }
    finally { setAuthenticated(false); setRecords([]); setShowForm(false); setCoverFile(null); setMessage(''); setError(''); }
  }

  function addRecord() {
    setCoverFile(null);
    setInlineFiles([]);
    setForm(Object.fromEntries(current.fields.map(([key]) => [key,
      key === 'status' ? 'DRAFT' : key === 'author_name' ? 'SJX' : key === 'cta_label' ? 'Discuss a project' : key === 'is_featured' ? false : key === 'display_order' ? '0' : '',
    ])));
    setEditingId(null);
    setShowForm(true); setError(''); setMessage('');
  }

  function formFromRecord(record) {
    return Object.fromEntries(current.fields.map(([key]) => {
      let value = record[key];
      if (key === 'technologies' || key === 'tags') value = Array.isArray(value) ? value.join(', ') : '';
      else if (key === 'is_featured') value = Boolean(value);
      else if (value == null) value = '';
      else if (key === 'category_id' || key === 'display_order') value = String(value);
      return [key, value];
    }));
  }

  function payloadFromForm(values) {
    const data = { ...values };
    for (const key of ['technologies', 'tags']) if (key in data) {
      data[key] = Array.isArray(data[key]) ? data[key] : String(data[key] || '').split(',').map((value) => value.trim()).filter(Boolean);
    }
    for (const key of ['cover_image_url', 'demo_url', 'repository_url', 'cta_url']) if (key in data && !data[key]) data[key] = null;
    if ('category_id' in data) data.category_id = data.category_id ? Number(data.category_id) : null;
    if ('display_order' in data) data.display_order = Number(data.display_order || 0);
    return data;
  }

  function editRecord(record) {
    setCoverFile(null);
    setInlineFiles([]);
    setForm(formFromRecord(record)); setEditingId(record.id); setShowForm(true); setError(''); setMessage('');
  }

  async function saveRecord(event) {
    event.preventDefault(); setSaving(true); setError(''); setMessage('');
    const uploadedImages = [];
    try {
      const editing = editingId !== null;
      const path = editing ? `/content/${type}/${editingId}` : `/content/${type}`;
      const payload = payloadFromForm(form);
      if (type === 'projects' && coverFile) {
        const upload = new FormData(); upload.append('file', coverFile);
        const result = await request('/uploads/projects', { method: 'POST', body: upload });
        uploadedImages.push({ ...result.data, endpoint: '/uploads/projects' });
        payload.cover_image_url = result.data.url;
      }
      if (type === 'articles' && coverFile) {
        const upload = new FormData(); upload.append('file', coverFile);
        const result = await request('/uploads/articles', { method: 'POST', body: upload });
        uploadedImages.push({ ...result.data, endpoint: '/uploads/articles' });
        payload.cover_image_url = result.data.url;
      }
      if (type === 'articles') {
        for (const item of inlineFiles) {
          const marker = `__SJX_INLINE_IMAGE_${item.id}__`;
          if (!payload.body.includes(marker)) continue;
          const upload = new FormData(); upload.append('file', item.file);
          const result = await request('/uploads/articles', { method: 'POST', body: upload });
          uploadedImages.push({ ...result.data, endpoint: '/uploads/articles' });
          payload.body = payload.body.replaceAll(marker, result.data.url);
        }
      }
      await request(path, { method: editing ? 'PUT' : 'POST', body: JSON.stringify(payload) });
      setCoverFile(null);
      setInlineFiles([]);
      setShowForm(false); setEditingId(null);
      setMessage(`${current.singular[0].toUpperCase()}${current.singular.slice(1)} ${editing ? 'updated' : 'saved'}.`);
      await refresh();
    } catch (reason) {
      await Promise.all(uploadedImages.map((image) => request(`${image.endpoint}/${encodeURIComponent(image.filename)}`, { method: 'DELETE' }).catch(() => {})));
      setError(reason.message || 'Could not save this record.');
    }
    finally { setSaving(false); }
  }

  async function publishRecord(record) {
    setSaving(true); setError(''); setMessage('');
    try {
      const data = payloadFromForm(formFromRecord(record)); data.status = 'PUBLISHED';
      await request(`/content/${type}/${record.id}`, { method: 'PUT', body: JSON.stringify(data) });
      setMessage(`“${record.title}” is now published.`); await refresh();
    } catch (reason) { setError(reason.message || 'Could not publish this record.'); }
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
    <div className="admin-tabs" role="tablist" aria-label="Content type">{Object.entries(collections).map(([key, item]) => <button type="button" role="tab" aria-selected={type === key} className={type === key ? 'is-active' : ''} key={key} onClick={() => { setType(key); setShowForm(false); setCoverFile(null); setEditingId(null); setConfirming(null); setMessage(''); setError(''); }}>{item.label}</button>)}</div>
    <section className="admin-panel admin-contact-details"><div className="admin-panel-heading"><div><span className="admin-kicker">PUBLIC PROFILE</span><h2>Contact details</h2></div><button type="button" className="admin-quiet-button" onClick={refreshContactDetails} disabled={contactLoading}><ArrowClockwise size={17} /> Refresh</button></div>
      <p className="admin-contact-copy">These details power the public email and WhatsApp links on your contact page.</p>
      {contactMessage && <div className="admin-success" role="status">{contactMessage}</div>}{contactError && <div className="admin-error" role="alert">{contactError}</div>}
      {contactLoading ? <p className="admin-empty">Loading contact details…</p> : <form className="admin-contact-form" onSubmit={saveContactDetails}>
        <label className="admin-field">Public email address<input type="email" autoComplete="email" maxLength="254" required value={contactDetails.email_address} onChange={(event) => setContactDetails({ ...contactDetails, email_address: event.target.value })} /></label>
        <label className="admin-field">Phone / WhatsApp number<input type="tel" autoComplete="tel" maxLength="40" pattern="\+?[0-9][0-9\s().-]{6,38}" title="Use an international phone number with its country code." required value={contactDetails.phone_number} onChange={(event) => setContactDetails({ ...contactDetails, phone_number: event.target.value })} /><small className="admin-field-hint">Include the country code so the WhatsApp link opens correctly.</small></label>
        <div className="admin-form-actions"><button type="submit" className="button button-lime" disabled={contactSaving}>{contactSaving ? 'Saving…' : 'Save contact details'}</button></div>
      </form>}
    </section>
    {message && <div className="admin-success" role="status">{message}</div>}{error && <div className="admin-error" role="alert">{error}</div>}
    {showForm && <section className="admin-panel admin-editor"><div className="admin-panel-heading"><div><span className="admin-kicker">{editingId !== null ? 'EDIT' : 'NEW'} {current.singular.toUpperCase()}</span><h2>{editingId !== null ? 'Edit' : 'Add'} {current.singular}</h2></div><button type="button" className="admin-quiet-button" onClick={() => setShowForm(false)}>Cancel</button></div>
      <form className="admin-form-grid" onSubmit={saveRecord}>{current.fields.map(([key, label, kind, required]) => <label className={kind === 'textarea' ? 'admin-field admin-field-wide' : 'admin-field'} key={key}>{label}
        {kind === 'textarea' ? <><textarea rows={['body', 'case_study_content', 'description'].includes(key) ? 7 : 3} value={form[key] || ''} onChange={(event) => setForm({ ...form, [key]: event.target.value })} required={required} />{key === 'body' && <><small className="admin-field-hint">Markdown is supported. Use ## for headings, three backticks around code, and the button below to upload inline images.</small><div className="admin-inline-upload"><label className="admin-quiet-button">Add inline image<input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(event) => { const file = event.target.files?.[0]; if (!file) return; const id = crypto.randomUUID(); setInlineFiles((items) => [...items, { id, file }]); setForm((values) => ({ ...values, body: `${values.body || ''}${values.body ? '\n\n' : ''}![${file.name.replace(/\.[^.]+$/, '')}](__SJX_INLINE_IMAGE_${id}__)\n` })); event.target.value = ''; }} /></label><small className="admin-field-hint">JPEG, PNG, WebP · up to 8 MB each. Images are saved with this article.</small></div></>}</>
          : kind === 'checkbox' ? <span className="admin-check"><input type="checkbox" checked={Boolean(form[key])} onChange={(event) => setForm({ ...form, [key]: event.target.checked })} /> Show as featured</span>
            : kind === 'status' ? <select value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })}><option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option><option value="ARCHIVED">Archived</option></select>
              : kind === 'image' || kind === 'article-image' ? <div className="admin-image-upload"><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setCoverFile(event.target.files?.[0] || null)} /><small className="admin-field-hint">JPEG, PNG, or WebP · up to 8 MB</small>{(coverPreview || form.cover_image_url) && <img src={coverPreview || adminImageUrl(form.cover_image_url)} alt={`${current.singular} cover preview`} />}<div className="admin-inline-upload">{form.cover_image_url && <button type="button" className="admin-quiet-button" onClick={() => { setCoverFile(null); setForm((values) => ({ ...values, cover_image_url: '' })); }}>Remove cover</button>}</div></div>
              : <input type={kind} value={form[key] || ''} onChange={(event) => setForm({ ...form, [key]: event.target.value })} required={required} min={kind === 'number' ? 0 : undefined} />}
        {key === 'slug' && <small className="admin-field-hint">Unique URL text, for example my-project-name.</small>}
      </label>)}<div className="admin-form-actions"><button type="button" className="admin-quiet-button" onClick={() => setShowForm(false)}>Cancel</button><button type="submit" className="button button-lime" disabled={saving}>{saving ? 'Saving…' : editingId !== null ? 'Save changes' : `Save ${current.singular}`}</button></div></form>
    </section>}
    <section className="admin-panel admin-records"><div className="admin-panel-heading"><div><span className="admin-kicker">YOUR CONTENT</span><h2>{current.label} <span className="admin-count">{records.length}</span></h2></div><button type="button" className="admin-quiet-button" onClick={() => refresh()} disabled={loading}><ArrowClockwise size={17} /> Refresh</button></div>
      {loading ? <p className="admin-empty">Loading {current.label.toLowerCase()}…</p> : records.length ? <div className="admin-record-list">{records.map((record) => <article className="admin-record" key={record.id}><div className="admin-record-info"><div className="admin-record-title"><h3>{record.title}</h3><span className={`admin-status status-${String(record.status || 'DRAFT').toLowerCase()}`}>{record.status || 'DRAFT'}</span></div><p>/{record.slug} <span>·</span> ID {record.id}</p></div>
        {String(confirming) === String(record.id) ? <div className="admin-confirm"><span>Delete permanently?</span><button type="button" className="admin-quiet-button" onClick={() => setConfirming(null)}>Keep</button><button type="button" className="admin-delete-confirm" onClick={() => deleteRecord(record)}>Delete</button></div> : <div className="admin-record-actions">{record.status !== 'PUBLISHED' && <button type="button" className="admin-publish-button" onClick={() => publishRecord(record)} disabled={saving}>Publish</button>}<button type="button" className="admin-edit-button" aria-label={`Edit ${record.title}`} onClick={() => editRecord(record)}>Edit</button><button type="button" className="admin-delete-button" aria-label={`Delete ${record.title}`} onClick={() => setConfirming(record.id)}><Trash size={18} /> Delete</button></div>}</article>)}</div>
        : <div className="admin-empty"><strong>No {current.label.toLowerCase()} found.</strong><span>Add your first {current.singular} to make it available in this list.</span></div>}
    </section><p className="admin-footnote">Deleting a record removes it from the database permanently. Draft and archived records remain hidden from the public portfolio.</p>
  </div></main>;
}
