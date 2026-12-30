import mongoose from 'mongoose';

// Embedded Google Drive attachment metadata — the file itself lives in Drive.
const DocumentSchema = new mongoose.Schema(
  {
    drive_file_id: { type: String, required: true },
    name: { type: String, required: true },
    url: String,
    mime_type: String,
    size: Number,
    label: String,
    uploaded_at: { type: Date, default: Date.now },
  },
  { _id: false }
);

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

    // Money — optional. If left blank on create/update, API defaults to job's last CTC.
    amount: Number,
    currency: { type: String, default: 'INR' },

    link: String,
    documents: { type: [DocumentSchema], default: [] },
    tags: { type: [String], default: [] },

    auto: { type: Boolean, default: false },
  },
  { timestamps: true }
);

EventSchema.index({ job: 1, date: -1 });
EventSchema.index({ job: 1, type: 1 });

export default mongoose.models.Event || mongoose.model('Event', EventSchema);
