import mongoose from 'mongoose'
import { AccountSchema } from '../models/Account.js'
import { ValueSchema } from '../models/Value.js'
import { ProviderSchema } from '../models/Provider.js'
import { PatientSchema } from '../models/Patient.js'
import { JournalEntrySchema } from '../models/JournalEntry.js'

class DbContext {
  Values = mongoose.model('Value', ValueSchema);
  Account = mongoose.model('Account', AccountSchema);
  Providers = mongoose.model('Provider', ProviderSchema);
  Patients = mongoose.model('Patient', PatientSchema);
  JournalEntries = mongoose.model('JournalEntry', JournalEntrySchema);
}

export const dbContext = new DbContext()
