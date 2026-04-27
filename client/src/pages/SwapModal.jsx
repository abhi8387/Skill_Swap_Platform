import { useEffect, useState } from 'react';
import { api } from '../api/client.js';

export default function SwapModal({ target, onClose, onSuccess, showToast }) {
  const [mySkills, setMySkills] = useState([]);
  const [offered, setOffered] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api.mySkills().then((r) => {
      setMySkills(r.skills || []);
      if (r.skills && r.skills.length) setOffered(String(r.skills[0].id));
    }).catch((e) => showToast(e.message, 'error'));
  }, []); // eslint-disable-line

  const submit = async (e) => {
    e.preventDefault();
    if (!offered) return;
    setSubmitting(true);
    try {
      await api.createSwap({
        requested_skill_id: target.id,
        offered_skill_id: Number(offered),
        message,
      });
      onSuccess();
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div onClick={onClose} style={overlay}>
      <form onClick={(e) => e.stopPropagation()} onSubmit={submit} className="card" style={modal}>
        <h2>Request swap</h2>
        <p className="muted" style={{ marginBottom: 14 }}>
          You want to learn <strong style={{ color: 'var(--text)' }}>{target.skill_name}</strong>{' '}
          from {target.user?.first_name}.
        </p>

        {mySkills.length === 0 ? (
          <div className="error">
            You need to post at least one skill of your own first. Head to “My Skills”.
          </div>
        ) : (
          <>
            <div className="form-row">
              <label>Skill you'll offer in return</label>
              <select value={offered} onChange={(e) => setOffered(e.target.value)}>
                {mySkills.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.skill_name} · {s.level}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-row">
              <label>Message (optional)</label>
              <textarea
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Hey! I'd love to learn from you…"
              />
            </div>
          </>
        )}

        <div className="row" style={{ justifyContent: 'flex-end', gap: 8 }}>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn" disabled={submitting || mySkills.length === 0}>
            {submitting ? 'Sending…' : 'Send request'}
          </button>
        </div>
      </form>
    </div>
  );
}

const overlay = {
  position: 'fixed',
  inset: 0,
  background: 'rgba(0,0,0,0.55)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 50,
  padding: 20,
};
const modal = {
  width: '100%',
  maxWidth: 460,
};
