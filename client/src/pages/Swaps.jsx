import { useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

const statusBadge = {
  pending: 'badge badge-warning',
  accepted: 'badge badge-primary',
  completed: 'badge badge-success',
  rejected: 'badge badge-danger',
};

export default function Swaps({ showToast }) {
  const { user } = useAuth();
  const [tab, setTab] = useState('incoming');
  const [incoming, setIncoming] = useState([]);
  const [outgoing, setOutgoing] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedbackFor, setFeedbackFor] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [a, b] = await Promise.all([api.incoming(), api.outgoing()]);
      setIncoming(a.requests || []);
      setOutgoing(b.requests || []);
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []); // eslint-disable-line

  const act = async (fn, id, msg) => {
    try {
      await fn(id);
      showToast(msg);
      await load();
    } catch (e) {
      showToast(e.message, 'error');
    }
  };

  const list = tab === 'incoming' ? incoming : outgoing;

  return (
    <>
      <h1>Swap requests</h1>
      <div className="tabs">
        <button className={'tab' + (tab === 'incoming' ? ' active' : '')} onClick={() => setTab('incoming')}>
          Incoming ({incoming.length})
        </button>
        <button className={'tab' + (tab === 'outgoing' ? ' active' : '')} onClick={() => setTab('outgoing')}>
          Outgoing ({outgoing.length})
        </button>
      </div>

      {loading ? (
        <div className="empty">Loading…</div>
      ) : list.length === 0 ? (
        <div className="empty">No {tab} requests yet.</div>
      ) : (
        list.map((r) => {
          const otherUser = tab === 'incoming' ? r.requester : r.requested_skill?.user;
          const isMine = tab === 'outgoing';
          const canActOnPending = tab === 'incoming' && r.status === 'pending';
          const canComplete = r.status === 'accepted';
          const canReview =
            r.status === 'completed' &&
            !r.iLeftFeedback; // server doesn't return this; we let it try and surface error
          const otherUserId = isMine ? r.requested_skill?.user_id : r.requester_id;

          return (
            <div className="card" key={r.id}>
              <div className="row" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <div className="swap-row">
                  <strong>{otherUser?.first_name} {otherUser?.last_name}</strong>
                  <span className="muted">wants</span>
                  <strong>{r.requested_skill?.skill_name}</strong>
                  <span className="swap-arrow">↔</span>
                  <span className="muted">offers</span>
                  <strong>{r.offered_skill?.skill_name}</strong>
                </div>
                <span className={statusBadge[r.status] || 'badge'}>{r.status}</span>
              </div>
              {r.message && <p className="muted" style={{ marginTop: 10 }}>"{r.message}"</p>}

              <div className="row" style={{ marginTop: 12, gap: 6, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                {canActOnPending && (
                  <>
                    <button className="btn btn-danger btn-sm" onClick={() => act(api.rejectSwap, r.id, 'Rejected')}>Reject</button>
                    <button className="btn btn-sm" onClick={() => act(api.acceptSwap, r.id, 'Accepted')}>Accept</button>
                  </>
                )}
                {canComplete && (
                  <button className="btn btn-secondary btn-sm" onClick={() => act(api.completeSwap, r.id, 'Marked complete')}>
                    Mark complete
                  </button>
                )}
                {r.status === 'completed' && otherUserId && otherUserId !== user.id && (
                  <button
                    className="btn btn-sm"
                    onClick={() => setFeedbackFor({ swap_request_id: r.id, receiver_id: otherUserId, name: `${otherUser?.first_name}` })}
                  >
                    Leave feedback
                  </button>
                )}
              </div>
            </div>
          );
        })
      )}

      {feedbackFor && (
        <FeedbackModal
          target={feedbackFor}
          onClose={() => setFeedbackFor(null)}
          onSuccess={() => { setFeedbackFor(null); showToast('Feedback submitted'); load(); }}
          showToast={showToast}
        />
      )}
    </>
  );
}

function FeedbackModal({ target, onClose, onSuccess, showToast }) {
  const [rating, setRating] = useState(5);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.createFeedback({
        swap_request_id: target.swap_request_id,
        receiver_id: target.receiver_id,
        rating,
        review_text: text,
      });
      onSuccess();
    } catch (e) {
      showToast(e.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 20 }}>
      <form onClick={(e) => e.stopPropagation()} onSubmit={submit} className="card" style={{ width: '100%', maxWidth: 460 }}>
        <h2>Rate {target.name}</h2>
        <div className="form-row">
          <label>Rating</label>
          <div className="row" style={{ gap: 4, fontSize: '1.6rem', cursor: 'pointer' }}>
            {[1, 2, 3, 4, 5].map((n) => (
              <span key={n} onClick={() => setRating(n)} style={{ color: n <= rating ? 'var(--warning)' : 'var(--border)' }}>★</span>
            ))}
          </div>
        </div>
        <div className="form-row">
          <label>Review (optional)</label>
          <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} />
        </div>
        <div className="row" style={{ justifyContent: 'flex-end', gap: 8 }}>
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn" disabled={busy}>{busy ? 'Sending…' : 'Submit'}</button>
        </div>
      </form>
    </div>
  );
}
