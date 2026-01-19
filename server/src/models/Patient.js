import mongoose from 'mongoose'
const Schema = mongoose.Schema

export const ConsentStatus = {
  PENDING: 'PENDING',
  GRANTED: 'GRANTED',
  REVOKED: 'REVOKED'
}

export const PatientSchema = new Schema(
  {
    phoneNumber: {
      type: String,
      required: true,
      unique: true,
      // E.164 format validation
      validate: {
        validator: function(v) {
          return /^\+[1-9]\d{1,14}$/.test(v)
        },
        message: props => `${props.value} is not a valid E.164 phone number`
      }
    },
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    providerId: { type: Schema.Types.ObjectId, ref: 'Provider', required: true },
    consentStatus: {
      type: String,
      enum: Object.values(ConsentStatus),
      default: ConsentStatus.PENDING
    }
  },
  { timestamps: true, toJSON: { virtuals: true } }
)

PatientSchema.virtual('provider', {
  localField: 'providerId',
  ref: 'Provider',
  foreignField: '_id',
  justOne: true
})

PatientSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`
})
