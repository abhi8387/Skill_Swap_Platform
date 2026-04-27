import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import SkillCard from '../components/SkillCard.jsx';

export default function UserProfile({ showToast }) {
  const { id } = useParams();
  const [user, setUser] = useState(null);
  const [reviews, setReviews] = useState(null);

  useEffect(() => {
    Promise.all([api.getUser(id), api.userReviews(id)])
      .then(([u, r]) => { setUser(u); setReviews(r); })
      .catch((e) => showToast(e.message, 'error'));
  }, [id]); // eslint-disable-line

  if (!user) return <div className="empty">Loading…</div>;

  const initials = `${user.first_name?.[0] || ''}${user.last_name?.[0] || ''}`.toUpperCase();
  const stats = user.stats || {};

  return (
    <>
      <div className="profile-header">
        <div className="avatar">{initials || '?'}</div>
        <div style={{ flex: 1 }}>
          <h1 style={{ margin: 0 }}>{user.first_name} {user.last_name}</h1>
          {user.location && <div className="muted">{user.location}</div>}
          <div className="stats-row" style={{ marginTop: 10 }}>
            <div><span className="stat-num">{stats.skills_count ?? 0}</span> skills</div>
            <div><span className="stat-num">{stats.swaps_completed ?? 0}</span> swaps completed</div>
            <div>
              <span className="stat-num">{stats.average_rating ?? 0}</span>{' '}
              <span className="stars">★</span>{' '}
              <span className="muted">({stats.total_reviews ?? 0})</span>
            </div>
          </div>
        </div>
      </div>

      {user.bio && <p>{user.bio}</p>}

      <h2>Skills</h2>
      {user.skills?.length === 0 ? (
        <div className="empty">No skills posted yet.</div>
      ) : (
        <div className="grid">
          {user.skills?.map((s) => <SkillCard key={s.id} skill={{ ...s, user }} />)}
        </div>
      )}

      <h2 style={{ marginTop: 28 }}>Reviews</h2>
      <div className="card">
        {reviews?.reviews?.length ? (
          reviews.reviews.map((r) => (
            <div className="review" key={r.id}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <strong>{r.giver?.first_name} {r.giver?.last_name}</strong>
                <span className="stars">{'★'.repeat(r.rating)}<span style={{ color: 'var(--border)' }}>{'★'.repeat(5 - r.rating)}</span></span>
              </div>
              {r.review_text && <p style={{ marginTop: 6 }}>{r.review_text}</p>}
            </div>
          ))
        ) : (
          <div className="empty" style={{ padding: 20 }}>No reviews yet.</div>
        )}
      </div>
    </>
  );
}
