import { Link } from 'react-router-dom';

const levelClass = {
  beginner: 'badge',
  intermediate: 'badge badge-primary',
  expert: 'badge badge-success',
};

export default function SkillCard({ skill, action }) {
  const owner = skill.user;
  return (
    <div className="card">
      <div className="skill-card-head">
        <div>
          <div className="skill-card-name">{skill.skill_name}</div>
          <div className="skill-card-meta">{skill.category || 'Uncategorized'}</div>
        </div>
        <span className={levelClass[skill.level] || 'badge'}>{skill.level}</span>
      </div>
      <div className="skill-card-desc">{skill.description || <span className="muted">No description</span>}</div>
      <div className="skill-card-foot">
        {owner ? (
          <Link to={`/users/${owner.id}`} className="muted">
            by {owner.first_name} {owner.last_name}
          </Link>
        ) : <span />}
        {action}
      </div>
    </div>
  );
}
