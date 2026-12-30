import {
  displayExitDate,
  fmtINR,
  fmtL,
  getLastCtc,
  isCurrentJob,
} from '../../utils/format.js';
import JobDetails from './JobDetails.jsx';

export default function JobDetailPane({
  job,
  events,
  eventsLoading,
  eventsError,
  detailsOpen,
  onToggleDetails,
  onEditJob,
  onDeleteJob,
  onAddEvent,
  onEditEvent,
  onDeleteEvent,
}) {
  if (!job) {
    return (
      <section className="job-detail-pane">
        <div className="wip-card">
          <h3>Select a job</h3>
          <p>Pick a job on the left to view its details and events.</p>
        </div>
      </section>
    );
  }

  const lastCtc = getLastCtc(job);

  return (
    <section className="job-detail-pane">
      <div className="job-detail-header">
        <div className="job-detail-header-main">
          <div className="job-detail-title-row">
            <h2>{job.company}</h2>
            <span className="pill">{job.designation}</span>
            {job.work_mode && <span className="pill">{job.work_mode}</span>}
            {job.location && <span className="pill">{job.location}</span>}
            {isCurrentJob(job.exit_date) && (
              <span className="legend-now">Present</span>
            )}
          </div>
          <p className="crud-meta">
            {job.joined_date || '—'} → {displayExitDate(job.exit_date)}
          </p>
          <p className="crud-meta">
            Start CTC: {fmtINR(job.salary_start?.ctc)} · End CTC:{' '}
            {fmtINR(job.salary_end?.ctc)}
            {lastCtc != null && ` · Latest: ${fmtL(lastCtc)}`}
          </p>
        </div>
        <div className="job-detail-actions">
          <button type="button" className="btn small" onClick={onEditJob}>
            Edit Job
          </button>
          <button
            type="button"
            className="btn small danger"
            onClick={onDeleteJob}
          >
            Delete
          </button>
        </div>
      </div>

      <div className="details-section">
        <button
          type="button"
          className={`details-toggle ${detailsOpen ? 'open' : ''}`}
          onClick={onToggleDetails}
        >
          <span className="accordion-chevron">▸</span>
          <span>Details</span>
        </button>

        <div className={`details-collapse ${detailsOpen ? 'open' : ''}`}>
          <div className="details-collapse-inner">
            <div className="details-panel">
              <JobDetails job={job} />
            </div>
          </div>
        </div>
      </div>

      <div className="events-section">
        <div className="events-section-header">
          <h3>Events ({events.length})</h3>
          <button type="button" className="btn primary small" onClick={onAddEvent}>
            + Add Event
          </button>
        </div>

        {eventsError && <div className="error-banner">{eventsError}</div>}

        {eventsLoading ? (
          <p className="muted">Loading events…</p>
        ) : (
          <div className="crud-list">
            {events.length === 0 && (
              <p className="muted">No events for this job yet.</p>
            )}
            {events.map((event) => (
              <div className="crud-row" key={event._id}>
                <div className="crud-main">
                  <h3>
                    {event.title}
                    {event.date && <span className="pill">{event.date}</span>}
                    {event.type && (
                      <span className={`pill type-${event.type}`}>
                        {event.type}
                      </span>
                    )}
                    {event.auto && <span className="pill">auto</span>}
                  </h3>
                  {event.description && (
                    <p className="crud-meta">{event.description}</p>
                  )}
                  {event.amount != null && (
                    <p className="crud-meta">
                      Amount: {fmtINR(event.amount)}
                    </p>
                  )}
                  {event.link && (
                    <p className="crud-meta">
                      <a href={event.link} target="_blank" rel="noreferrer">
                        Link
                      </a>
                    </p>
                  )}
                </div>
                <div className="crud-actions">
                  <button
                    type="button"
                    className="btn small"
                    onClick={() => onEditEvent(event)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn small danger"
                    onClick={() => onDeleteEvent(event._id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}