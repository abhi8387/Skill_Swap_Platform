import { useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

const empty = { skill_name: '', category: '', level: 'beginner', description: '', availability: '' };

export default function MySkills({ showToast }) {
  const { user } = useAuth();
  const [skills, setSkills] = useState([]);
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const r = await api.mySkills();
    setSkills(r.skills || []);
  };

  useEffect(() => { load().catch((e) => showToast(e.message, 'error')); }, []); // eslint-disable-line

  const onChange = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (editingId) {
        await api.updateSkill(editingId, form);
        showToast('Skill updated');
      } else {
        await api.createSkill(form);
        showToast('Skill added');
      }
      setForm(empty);
      setEditingId(null);
      await load();
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (s) => {
    setEditingId(s.id);
    setForm({
      skill_name: s.skill_name,
      category: s.category || '',
      level: s.level,
      description: s.description || '',
      availability: s.availability || '',
    });
  };

  const remove = async (id) => {
    if (!confirm('Delete this skill?')) return;
    try {
      await api.deleteSkill(id);
      showToast('Deleted');
      await load();
    } catch (e) {
      showToast(e.message, 'error');
    }
  };

  return (
    <>
      <div className="profile-header">
        <div className="avatar">{(user.first_name?.[0] || '?').toUpperCase()}</div>
        <div>
          <h1 style={{ margin: 0 }}>{user.first_name} {user.last_name}</h1>
          <div className="muted">{user.email}</div>
        </div>
      </div>

      <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: 24 }}>
        <div>
          <h2>{editingId ? 'Edit skill' : 'Add a skill you can teach'}</h2>
          <form onSubmit={submit} className="card">
            <div className="form-row">
              <label>Skill name</label>
              <input value={form.skill_name} onChange={onChange('skill_name')} required />
            </div>
            <div className="row" style={{ gap: 10 }}>
              <div className="form-row" style={{ flex: 1 }}>
                <label>Category</label>
                <input value={form.category} onChange={onChange('category')} placeholder="e.g. Music" />
              </div>
              <div className="form-row" style={{ flex: 1 }}>
                <label>Level</label>
                <select value={form.level} onChange={onChange('level')}>
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="expert">Expert</option>
                </select>
              </div>
            </div>
            <div className="form-row">
              <label>Description</label>
              <textarea rows={3} value={form.description} onChange={onChange('description')} />
            </div>
            <div className="form-row">
              <label>Availability</label>
              <input value={form.availability} onChange={onChange('availability')} placeholder="Weekends" />
            </div>
            <div className="row" style={{ justifyContent: 'flex-end', gap: 8 }}>
              {editingId && (
                <button type="button" className="btn btn-ghost" onClick={() => { setEditingId(null); setForm(empty); }}>
                  Cancel
                </button>
              )}
              <button className="btn" disabled={busy}>
                {busy ? 'Saving…' : editingId ? 'Save changes' : 'Add skill'}
              </button>
            </div>
          </form>
        </div>

        <div>
          <h2>Your skills ({skills.length})</h2>
          {skills.length === 0 ? (
            <div className="card empty">No skills yet — add one to start swapping.</div>
          ) : (
            skills.map((s) => (
              <div key={s.id} className="card">
                <div className="skill-card-head">
                  <div>
                    <div className="skill-card-name">{s.skill_name}</div>
                    <div className="skill-card-meta">{s.category || 'Uncategorized'}</div>
                  </div>
                  <span className="badge">{s.level}</span>
                </div>
                {s.description && <div className="skill-card-desc">{s.description}</div>}
                <div className="skill-card-foot">
                  <span className="muted">{s.availability || '—'}</span>
                  <div className="row" style={{ gap: 6 }}>
                    <button className="btn btn-ghost btn-sm" onClick={() => startEdit(s)}>Edit</button>
                    <button className="btn btn-danger btn-sm" onClick={() => remove(s.id)}>Delete</button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </>
  );
}
