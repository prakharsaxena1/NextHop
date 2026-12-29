import mongoose from 'mongoose';

const TargetSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    target_ctc: { type: Number, required: true },
    target_date: { type: String, required: true },
    notes: String,
  },
  { timestamps: true }
);

export default mongoose.models.Target || mongoose.model('Target', TargetSchema);
