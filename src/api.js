const BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : {};
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const health    = ()         => request('/health');

export const fetchJobs = ()         => request('/jobs');
export const fetchJob  = (id)       => request(`/jobs/${id}`);
export const createJob = (job)      => request('/jobs',       { method: 'POST',   body: JSON.stringify(job) });
export const updateJob = (id, job)  => request(`/jobs/${id}`, { method: 'PUT',    body: JSON.stringify(job) });
export const deleteJob = (id)       => request(`/jobs/${id}`, { method: 'DELETE' });

export const fetchEvents = (jobId) =>
  request(jobId ? `/events?jobId=${encodeURIComponent(jobId)}` : '/events');
export const fetchEvent  = (id)        => request(`/events/${id}`);
export const createEvent = (event)     => request('/events',       { method: 'POST',   body: JSON.stringify(event) });
export const updateEvent = (id, event) => request(`/events/${id}`, { method: 'PUT',    body: JSON.stringify(event) });
export const deleteEvent = (id)        => request(`/events/${id}`, { method: 'DELETE' });

export const fetchTargets = ()          => request('/targets');
export const fetchTarget  = (id)        => request(`/targets/${id}`);
export const createTarget = (target)    => request('/targets',       { method: 'POST',   body: JSON.stringify(target) });
export const updateTarget = (id, target) => request(`/targets/${id}`, { method: 'PUT',    body: JSON.stringify(target) });
export const deleteTarget = (id)        => request(`/targets/${id}`, { method: 'DELETE' });
