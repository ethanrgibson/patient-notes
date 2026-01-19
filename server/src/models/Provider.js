import mongoose from 'mongoose'
const Schema = mongoose.Schema

export const ProviderSchema = new Schema(
  {
    clinicName: { type: String, required: true },
    notificationEmail: { type: String, required: true, lowercase: true },
    timezone: { type: String, default: 'America/Los_Angeles' }
  },
  { timestamps: true, toJSON: { virtuals: true } }
)
