import mongoose from 'mongoose';

const EventSchema = new mongoose.Schema(
  {
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Job',
      required: true,
      index: true,
    },
    title: { type: String, required: true },
    type: {
      type: String,
      enum: [
        'joined',
        'exit',
        'appraisal',
        'promotion',
        'bonus',
        'project',
        'appreciation',
        'note',
        'custom',
      ],
      default: 'custom',
    },
    date: String,
    description: String,
    amount: Number,
    link: String,
    auto: { type: Boolean, default: false },
  },
  { timestamps: true }
);

EventSchema.index({ job: 1, date: -1 });
EventSchema.index({ job: 1, type: 1 });

export default mongoose.models.Event || mongoose.model('Event', EventSchema);
