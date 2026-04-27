import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import SkillCard from '../components/SkillCard.jsx';
import SwapModal from './SwapModal.jsx';

export default function Browse({ showToast }) {
  const { user } = useAuth();
  const nav = useNavigate();
  const [skills, setSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [level, setLevel] = useState('');
  const [target, setTarget] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const params = {};
      if (q) params.q = q;
      if (level) params.level = level;
      const res = await api.listSkills(params);
      setSkills(res.skills || []);
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []); // eslint-disable-line

  const onSearch = (e) => {
    e.preventDefault();
    load();
  };

  const askSwap = (skill) => {
    if (!user) return nav('/login');
    if (skill.user && skill.user.id === user.id) return showToast("That's your own skill", 'error');
    setTarget(skill);
  };

  return (
    <>
      <div style={{ marginBottom: 18 }}>
        <h1>Discover skills</h1>
        <p className="muted">Find someone to learn from. Offer a skill in return.</p>
      </div>

      <form className="toolbar" onSubmit={onSearch}>
        <input
          placeholder="Search skill, category, description…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          style={{ flex: 1, minWidth: 220 }}
        />
        <select value={level} onChange={(e) => setLevel(e.target.value)}>
          <option value="">Any level</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="expert">Expert</option>
        </select>
        <button className="btn btn-secondary">Search</button>
      </form>

      {loading ? (
        <div className="empty">Loading…</div>
      ) : skills.length === 0 ? (
        <div className="empty">No skills found. Be the first to post one.</div>
      ) : (
        <div className="grid">
          {skills.map((s) => (
            <SkillCard
              key={s.id}
              skill={s}
              action={
                user && s.user && s.user.id !== user.id ? (
                  <button className="btn btn-sm" onClick={() => askSwap(s)}>Request swap</button>
                ) : null
              }
            />
          ))}
        </div>
      )}

      {target && (
        <SwapModal
          target={target}
          onClose={() => setTarget(null)}
          onSuccess={() => {
            setTarget(null);
            showToast('Swap request sent!');
          }}
          showToast={showToast}
        />
      )}
    </>
  );
}
