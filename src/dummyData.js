// This is what the dashboard renders. It mirrors the exact shape the
// /api/jobs endpoints return, so swapping to real data later is a
// one-line change in App.jsx.
export const DUMMY_JOBS = [
  {
    company: 'Outmarch',
    salary_start: { ctc: '300000', fixed: '300000', variable: '0' },
    salary_end: { ctc: '555000', fixed: '499500', variable: '55500' },
    joined_date: '07-10-2022',
    exit_date: '03-01-2025',
    designation: 'Software Engineer',
  },
  {
    company: "Lowe's",
    salary_start: { ctc: '1320000', fixed: '1200000', variable: '120000' },
    salary_end: { ctc: '1617000', fixed: '1471000', variable: '1471000' },
    joined_date: '05-01-2025',
    exit_date: '29-01-2027',
    designation: 'Software Engineer',
  },
  {
    company: "Anko GCC",
    salary_start: { ctc: '2500000', fixed: '2100000', variable: '400000' },
    salary_end: { ctc: '2500000', fixed: '2100000', variable: '400000' },
    joined_date: '01-02-2027',
    exit_date: 'Currently Employed',
    designation: 'Engineer',
  },
];
