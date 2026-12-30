import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

export const api = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({ baseUrl: '/api' }),
  tagTypes: ['Job', 'Event', 'Target'],
  endpoints: (builder) => ({
    // ---------- Jobs ----------
    getJobs: builder.query({
      query: () => '/jobs',
      providesTags: (result) =>
        result?.jobs
          ? [
              ...result.jobs.map(({ _id }) => ({ type: 'Job', id: _id })),
              { type: 'Job', id: 'LIST' },
            ]
          : [{ type: 'Job', id: 'LIST' }],
    }),
    createJob: builder.mutation({
      query: (body) => ({ url: '/jobs', method: 'POST', body }),
      invalidatesTags: [
        { type: 'Job', id: 'LIST' },
        { type: 'Event', id: 'LIST' },
      ],
    }),
    updateJob: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/jobs/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: (result, error, { id }) => [
        { type: 'Job', id },
        { type: 'Job', id: 'LIST' },
        { type: 'Event', id: 'LIST' },
      ],
    }),
    deleteJob: builder.mutation({
      query: (id) => ({ url: `/jobs/${id}`, method: 'DELETE' }),
      invalidatesTags: [
        { type: 'Job', id: 'LIST' },
        { type: 'Event', id: 'LIST' },
      ],
    }),

    // ---------- Events ----------
    getEvents: builder.query({
      query: (jobId) =>
        jobId ? `/events?jobId=${encodeURIComponent(jobId)}` : '/events',
      providesTags: [{ type: 'Event', id: 'LIST' }],
    }),
    createEvent: builder.mutation({
      query: (body) => ({ url: '/events', method: 'POST', body }),
      invalidatesTags: [{ type: 'Event', id: 'LIST' }],
    }),
    updateEvent: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/events/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: [{ type: 'Event', id: 'LIST' }],
    }),
    deleteEvent: builder.mutation({
      query: (id) => ({ url: `/events/${id}`, method: 'DELETE' }),
      invalidatesTags: [{ type: 'Event', id: 'LIST' }],
    }),

    // ---------- Targets ----------
    getTargets: builder.query({
      query: () => '/targets',
      providesTags: [{ type: 'Target', id: 'LIST' }],
    }),
    createTarget: builder.mutation({
      query: (body) => ({ url: '/targets', method: 'POST', body }),
      invalidatesTags: [{ type: 'Target', id: 'LIST' }],
    }),
    updateTarget: builder.mutation({
      query: ({ id, ...body }) => ({
        url: `/targets/${id}`,
        method: 'PUT',
        body,
      }),
      invalidatesTags: [{ type: 'Target', id: 'LIST' }],
    }),
    deleteTarget: builder.mutation({
      query: (id) => ({ url: `/targets/${id}`, method: 'DELETE' }),
      invalidatesTags: [{ type: 'Target', id: 'LIST' }],
    }),
  }),
});

export const {
  useGetJobsQuery,
  useCreateJobMutation,
  useUpdateJobMutation,
  useDeleteJobMutation,
  useGetEventsQuery,
  useCreateEventMutation,
  useUpdateEventMutation,
  useDeleteEventMutation,
  useGetTargetsQuery,
  useCreateTargetMutation,
  useUpdateTargetMutation,
  useDeleteTargetMutation,
} = api;