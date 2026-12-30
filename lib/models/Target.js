import mongoose from 'mongoose';

// One company being considered for this target.
const CompanyTargetSchema = new mongoose.Schema(
  {
    company: { type: String, required: true },
    role: String,
    expected_ctc_min: Number,
    expected_ctc_max: Number,
    company_url: String,
    job_url: String,
    location: String,
    work_mode: { type: String, enum: ['onsite', 'hybrid', 'remote'] },
    notes: String,
  },
  { _id: true }
);

const TargetSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },

    // Goal range: ctc_min is the minimum acceptable number (required).
    // ctc_max is optional; if omitted the range collapses to ctc_min.
    ctc_min: { type: Number, required: true },
    ctc_max: Number,

    target_date: { type: String, required: true }, // YYYY-MM-DD

    status: {
      type: String,
      enum: ['pending', 'completed'],
      default: 'pending',
    },

    // Outcome (optional, relevant when status === 'completed').
    achieved_date: String,
    achieved_company: String,
    achieved_ctc: Number,

    currency: { type: String, default: 'INR' },

    // Companies being considered (0..n).
    companies: { type: [CompanyTargetSchema], default: [] },

    notes: String,
  },
  { timestamps: true }
);

TargetSchema.index({ status: 1, target_date: 1 });

export default mongoose.models.Target || mongoose.model('Target', TargetSchema);
