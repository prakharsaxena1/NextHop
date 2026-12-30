import { displayExitDate, isCurrentJob } from '../../utils/format.js';

export default function JobSidebar({
  jobs,
  selectedJobId,
  eventsByJob,
  onSelectJob,
}) {
  return (
    <aside className="jobs-sidebar">
      <div className="jobs-sidebar-list">
        {jobs.map((job) => {
          const isActive = job._id === selectedJobId;
          const count = (eventsByJob[job._id] || []).length;
          const current = isCurrentJob(job.exit_date);

          return (
            <div
              key={job._id}
              className={`job-list-item ${isActive ? 'active' : ''}`}
              onClick={() => onSelectJob(job._id)}
            >
              <div className="job-list-item-top">
                <div className="job-list-item-title">
                  <h3>{job.company}</h3>
                  {current && <span className="legend-now">Present</span>}
                </div>
              </div>

              <div className="job-list-item-sub">{job.designation}</div>
              <div className="job-list-item-meta">
                {job.joined_date || '—'} → {displayExitDate(job.exit_date)}
              </div>
              <div className="job-list-item-meta">
                {count} {count === 1 ? 'event' : 'events'}
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}