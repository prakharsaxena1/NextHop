import { useEffect, useMemo, useState } from 'react';
import {
  useGetJobsQuery,
  useGetEventsQuery,
  useCreateJobMutation,
  useUpdateJobMutation,
  useDeleteJobMutation,
  useCreateEventMutation,
  useUpdateEventMutation,
  useDeleteEventMutation,
} from '../../store/api.js';
import {
  toNum,
  toDateInputValue,
  getLastCtc,
  getErrorMessage,
} from '../../utils/format.js';
import JobSidebar from './JobSidebar.jsx';
import JobDetailPane from './JobDetailPane.jsx';
import JobModal from './JobModal.jsx';
import EventModal from './EventModal.jsx';
import '../../styles/action-centre.css';

const emptyJobForm = {
  company: '',
  designation: '',
  work_mode: '',
  location: '',
  company_url: '',
  notes: '',
  reason_for_leaving: '',
  currency: 'INR',
  joined_date: '',
  exit_date: '',
  start_ctc: '',
  start_fixed: '',
  start_variable: '',
  end_ctc: '',
  end_fixed: '',
  end_variable: '',
};

const emptyEventForm = {
  title: '',
  type: 'custom',
  date: '',
  description: '',
  amount: '',
  link: '',
};

function jobToForm(job) {
  return {
    company: job.company || '',
    designation: job.designation || '',
    work_mode: job.work_mode || '',
    location: job.location || '',
    company_url: job.company_url || '',
    notes: job.notes || '',
    reason_for_leaving: job.reason_for_leaving || '',
    currency: job.currency || 'INR',
    joined_date: toDateInputValue(job.joined_date),
    exit_date: toDateInputValue(job.exit_date),
    start_ctc: job.salary_start?.ctc ?? '',
    start_fixed: job.salary_start?.fixed ?? '',
    start_variable: job.salary_start?.variable ?? '',
    end_ctc: job.salary_end?.ctc ?? '',
    end_fixed: job.salary_end?.fixed ?? '',
    end_variable: job.salary_end?.variable ?? '',
  };
}

function jobFormToPayload(f) {
  const payload = {
    company: f.company.trim(),
    designation: f.designation.trim(),
    location: f.location.trim(),
    company_url: f.company_url.trim(),
    notes: f.notes.trim(),
    reason_for_leaving: f.reason_for_leaving.trim(),
    currency: f.currency.trim() || 'INR',
    joined_date: f.joined_date.trim(),
    exit_date: f.exit_date.trim() || null,
    salary_start: {
      ctc: toNum(f.start_ctc),
      fixed: toNum(f.start_fixed),
      variable: toNum(f.start_variable),
    },
    salary_end: {
      ctc: toNum(f.end_ctc),
      fixed: toNum(f.end_fixed),
      variable: toNum(f.end_variable),
    },
  };
  if (f.work_mode) payload.work_mode = f.work_mode;
  return payload;
}

function groupEventsByJob(eventsList) {
  const map = {};
  (eventsList || []).forEach((ev) => {
    const jobId =
      typeof ev.job === 'object' && ev.job !== null ? ev.job._id : ev.job;
    if (!jobId) return;
    if (!map[jobId]) map[jobId] = [];
    map[jobId].push(ev);
  });
  return map;
}

export default function ActionCentre() {
  const { data: jobsData, isFetching: jobsFetching } = useGetJobsQuery();
  const {
    data: eventsData,
    isFetching: eventsFetching,
    error: eventsQueryError,
  } = useGetEventsQuery();

  const [createJob] = useCreateJobMutation();
  const [updateJob] = useUpdateJobMutation();
  const [deleteJob] = useDeleteJobMutation();

  const [createEvent] = useCreateEventMutation();
  const [updateEvent] = useUpdateEventMutation();
  const [deleteEvent] = useDeleteEventMutation();

  const jobs = jobsData?.jobs || [];
  const eventsByJob = useMemo(
    () => groupEventsByJob(eventsData?.events || []),
    [eventsData]
  );

  const [selectedJobId, setSelectedJobId] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const [jobModalOpen, setJobModalOpen] = useState(false);
  const [editingJobId, setEditingJobId] = useState(null);
  const [jobForm, setJobForm] = useState(emptyJobForm);
  const [jobFormError, setJobFormError] = useState('');
  const [jobSaving, setJobSaving] = useState(false);

  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [eventJobId, setEventJobId] = useState(null);
  const [editingEventId, setEditingEventId] = useState(null);
  const [eventForm, setEventForm] = useState(emptyEventForm);
  const [eventFormError, setEventFormError] = useState('');
  const [eventSaving, setEventSaving] = useState(false);

  const [pageError, setPageError] = useState('');
  const [eventActionError, setEventActionError] = useState('');

  useEffect(() => {
    if (jobsFetching) return;
    if (!jobs.length) {
      setSelectedJobId(null);
    } else if (!selectedJobId || !jobs.some((j) => j._id === selectedJobId)) {
      setSelectedJobId(jobs[0]._id);
    }
  }, [jobs, jobsFetching, selectedJobId]);

  const selectedJob = jobs.find((j) => j._id === selectedJobId) || null;
  const selectedEvents = selectedJob ? eventsByJob[selectedJob._id] || [] : [];
  const eventsLoading =
    eventsFetching && !eventsData?.events ? true : false;

  const selectJob = (jobId) => {
    setSelectedJobId(jobId);
    setDetailsOpen(false);
  };

  // ---------- Job modal handlers ----------
  const openCreateJob = () => {
    setEditingJobId(null);
    setJobForm(emptyJobForm);
    setJobFormError('');
    setJobModalOpen(true);
  };

  const openEditJob = (job) => {
    setEditingJobId(job._id);
    setJobForm(jobToForm(job));
    setJobFormError('');
    setJobModalOpen(true);
  };

  const closeJobModal = () => {
    setJobModalOpen(false);
    setEditingJobId(null);
    setJobForm(emptyJobForm);
    setJobFormError('');
  };

  const onJobChange = (field) => (e) =>
    setJobForm((f) => ({ ...f, [field]: e.target.value }));

  const submitJob = async (e) => {
    e.preventDefault();
    setJobSaving(true);
    setJobFormError('');
    try {
      const payload = jobFormToPayload(jobForm);
      if (editingJobId) {
        await updateJob({ id: editingJobId, ...payload }).unwrap();
      } else {
        const res = await createJob(payload).unwrap();
        if (res?.job?._id) setSelectedJobId(res.job._id);
      }
      closeJobModal();
      setDetailsOpen(false);
    } catch (err) {
      setJobFormError(getErrorMessage(err, 'Failed to save job'));
    } finally {
      setJobSaving(false);
    }
  };

  const onDeleteJob = async (jobId) => {
    if (!window.confirm('Delete this job and all its events?')) return;
    setPageError('');
    try {
      await deleteJob(jobId).unwrap();
      setDetailsOpen(false);
    } catch (err) {
      setPageError(getErrorMessage(err, 'Failed to delete job'));
    }
  };

  // ---------- Event modal handlers ----------
  const openAddEvent = (jobId) => {
    setEventJobId(jobId);
    setEditingEventId(null);
    setEventForm(emptyEventForm);
    setEventFormError('');
    setEventModalOpen(true);
  };

  const openEditEvent = (jobId, event) => {
    setEventJobId(jobId);
    setEditingEventId(event._id);
    setEventForm({
      title: event.title || '',
      type: event.type || 'custom',
      date: toDateInputValue(event.date),
      description: event.description || '',
      amount: event.amount ?? '',
      link: event.link || '',
    });
    setEventFormError('');
    setEventModalOpen(true);
  };

  const closeEventModal = () => {
    setEventModalOpen(false);
    setEditingEventId(null);
    setEventJobId(null);
    setEventForm(emptyEventForm);
    setEventFormError('');
  };

  const onEventChange = (field) => (e) =>
    setEventForm((f) => ({ ...f, [field]: e.target.value }));

  const submitEvent = async (e) => {
    e.preventDefault();
    if (!eventJobId) return;

    let amount = null;
    if (eventForm.amount !== '' && eventForm.amount != null) {
      const n = Number(eventForm.amount);
      if (!Number.isFinite(n)) {
        setEventFormError('Amount must be a number.');
        return;
      }
      amount = n;
    }

    setEventSaving(true);
    setEventFormError('');
    try {
      const payload = {
        title: eventForm.title.trim(),
        type: eventForm.type || 'custom',
        date: eventForm.date.trim(),
        description: eventForm.description.trim(),
        amount,
        link: eventForm.link.trim(),
      };

      if (editingEventId) {
        await updateEvent({ id: editingEventId, ...payload }).unwrap();
      } else {
        await createEvent({ ...payload, job: eventJobId }).unwrap();
      }
      closeEventModal();
    } catch (err) {
      setEventFormError(getErrorMessage(err, 'Failed to save event'));
    } finally {
      setEventSaving(false);
    }
  };

  const onDeleteEvent = async (jobId, eventId) => {
    if (!window.confirm('Delete this event?')) return;
    setEventActionError('');
    try {
      await deleteEvent(eventId).unwrap();
    } catch (err) {
      setEventActionError(getErrorMessage(err, 'Failed to delete event'));
    }
  };

  const eventJob = jobs.find((j) => j._id === eventJobId);
  const defaultEventAmount = getLastCtc(eventJob);

  const eventsError =
    eventActionError || getErrorMessage(eventsQueryError, '');

  return (
    <div className="action-centre-root">
      <div className="page-header">
        <h2>Action Centre</h2>
        <button type="button" className="btn primary" onClick={openCreateJob}>
          + Add Job
        </button>
      </div>

      {pageError && <div className="error-banner">{pageError}</div>}

      {!jobsData && jobsFetching ? (
        <p className="muted">Loading jobs…</p>
      ) : jobs.length === 0 ? (
        <div className="wip-card">
          <h3>No jobs yet</h3>
          <p>Add a job to start tracking its details and events.</p>
        </div>
      ) : (
        <div className="action-centre-layout">
          <JobSidebar
            jobs={jobs}
            selectedJobId={selectedJobId}
            eventsByJob={eventsByJob}
            onSelectJob={selectJob}
          />

          <JobDetailPane
            job={selectedJob}
            events={selectedEvents}
            eventsLoading={eventsLoading}
            eventsError={eventsError}
            detailsOpen={detailsOpen}
            onToggleDetails={() => setDetailsOpen((v) => !v)}
            onEditJob={() => openEditJob(selectedJob)}
            onDeleteJob={() => onDeleteJob(selectedJob._id)}
            onAddEvent={() => openAddEvent(selectedJob._id)}
            onEditEvent={(event) => openEditEvent(selectedJob._id, event)}
            onDeleteEvent={(eventId) =>
              onDeleteEvent(selectedJob._id, eventId)
            }
          />
        </div>
      )}

      {jobModalOpen && (
        <JobModal
          editing={Boolean(editingJobId)}
          form={jobForm}
          onChange={onJobChange}
          onSubmit={submitJob}
          onClose={closeJobModal}
          saving={jobSaving}
          error={jobFormError}
        />
      )}

      {eventModalOpen && (
        <EventModal
          editing={Boolean(editingEventId)}
          form={eventForm}
          onChange={onEventChange}
          onSubmit={submitEvent}
          onClose={closeEventModal}
          saving={eventSaving}
          error={eventFormError}
          defaultAmount={defaultEventAmount}
        />
      )}
    </div>
  );
}