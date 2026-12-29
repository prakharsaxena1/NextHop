import mongoose from 'mongoose';

const SalarySchema = new mongoose.Schema(
  {
    ctc: Number,
    fixed: Number,
    variable: Number,
  },
  { _id: false }
);

const JobSchema = new mongoose.Schema(
  {
    company: { type: String, required: true },
    designation: { type: String, required: true },
    work_mode: { type: String, enum: ['onsite', 'hybrid', 'remote'] },
    location: String,
    company_url: String,
    notes: String,
    reason_for_leaving: String,
    currency: { type: String, default: 'INR' },
    salary_start: SalarySchema,
    salary_end: SalarySchema,
    joined_date: String,
    exit_date: String,
  },
  { timestamps: true }
);

JobSchema.index({ joined_date: 1 });

export default mongoose.models.Job || mongoose.model('Job', JobSchema);
