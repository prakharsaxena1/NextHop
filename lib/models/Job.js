import mongoose from 'mongoose';

const SalarySchema = new mongoose.Schema(
  {
    ctc: String,
    fixed: String,
    variable: String,
  },
  { _id: false }
);

const JobSchema = new mongoose.Schema(
  {
    company: { type: String, required: true },
    designation: { type: String, required: true },
    salary_start: SalarySchema,
    salary_end: SalarySchema,
    joined_date: String,
    exit_date: String,
  },
  { timestamps: true }
);

export default mongoose.models.Job || mongoose.model('Job', JobSchema);
