import mongoose from 'mongoose'
const Schema = mongoose.Schema

export const ReportStatus = {
  UNREPORTED: 'UNREPORTED',
  REPORTED: 'REPORTED'
}

export const JournalEntrySchema = new Schema(
  {
    patientId: { type: Schema.Types.ObjectId, ref: 'Patient', required: true },
    rawMessageBody: { type: String, required: true },
    receivedAt: { type: Date, default: Date.now },
    aiSummary: { type: Schema.Types.Mixed, default: null }, // JSONB equivalent, leave empty for now
    reportStatus: {
      type: String,
      enum: Object.values(ReportStatus),
      default: ReportStatus.UNREPORTED
    }
  },
  { timestamps: true, toJSON: { virtuals: true } }
)

JournalEntrySchema.virtual('patient', {
  localField: 'patientId',
  ref: 'Patient',
  foreignField: '_id',
  justOne: true
})
