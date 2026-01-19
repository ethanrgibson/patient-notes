import { dbContext } from '../db/DbContext.js'
import { ConsentStatus } from '../models/Patient.js'
import { ReportStatus } from '../models/JournalEntry.js'
import { logger } from '../utils/Logger.js'

class PatientService {
  /**
   * Find a patient by their phone number
   * @param {string} phoneNumber - E.164 formatted phone number
   */
  async findByPhoneNumber(phoneNumber) {
    return dbContext.Patients.findOne({ phoneNumber })
  }

  /**
   * Update patient consent status
   * @param {string} patientId
   * @param {string} status - ConsentStatus enum value
   */
  async updateConsentStatus(patientId, status) {
    if (!Object.values(ConsentStatus).includes(status)) {
      throw new Error(`Invalid consent status: ${status}`)
    }
    return dbContext.Patients.findByIdAndUpdate(
      patientId,
      { consentStatus: status },
      { new: true }
    )
  }

  /**
   * Create a new journal entry for a patient
   * @param {string} patientId
   * @param {string} messageBody
   */
  async createJournalEntry(patientId, messageBody) {
    const entry = await dbContext.JournalEntries.create({
      patientId,
      rawMessageBody: messageBody,
      receivedAt: new Date(),
      reportStatus: ReportStatus.UNREPORTED
    })
    logger.info(`[JOURNAL] Created entry ${entry._id} for patient ${patientId}`)
    return entry
  }

  /**
   * Get all unreported journal entries grouped by patient
   * @returns {Promise<Map<string, { patient: object, provider: object, entries: object[] }>>}
   */
  async getUnreportedEntriesGroupedByPatient() {
    const entries = await dbContext.JournalEntries
      .find({ reportStatus: ReportStatus.UNREPORTED })
      .populate({
        path: 'patientId',
        populate: { path: 'providerId' }
      })
      .sort({ receivedAt: 1 })

    // Group by patient
    const grouped = new Map()

    for (const entry of entries) {
      const patient = entry.patientId
      if (!patient) continue

      const patientIdStr = patient._id.toString()

      if (!grouped.has(patientIdStr)) {
        grouped.set(patientIdStr, {
          patient: patient.toJSON(),
          provider: patient.providerId?.toJSON() || null,
          entries: []
        })
      }

      grouped.get(patientIdStr).entries.push(entry.toJSON())
    }

    return grouped
  }

  /**
   * Mark journal entries as reported
   * @param {string[]} entryIds - Array of entry IDs to mark as reported
   */
  async markEntriesAsReported(entryIds) {
    const result = await dbContext.JournalEntries.updateMany(
      { _id: { $in: entryIds } },
      { reportStatus: ReportStatus.REPORTED }
    )
    logger.info(`[JOURNAL] Marked ${result.modifiedCount} entries as REPORTED`)
    return result
  }

  /**
   * Create a new patient (for seeding/admin purposes)
   */
  async createPatient(data) {
    return dbContext.Patients.create(data)
  }

  /**
   * Create a new provider (for seeding/admin purposes)
   */
  async createProvider(data) {
    return dbContext.Providers.create(data)
  }
}

export const patientService = new PatientService()
