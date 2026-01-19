/**
 * Reporting Job
 *
 * This script queries all unreported journal entries, generates PDF reports
 * grouped by patient, emails them to the associated providers, and marks
 * entries as reported.
 *
 * Run manually: npm run report
 * Or schedule via cron: 0 6 * * * cd /path/to/server && npm run report
 */

import mongoose from 'mongoose'
import { DbConnection } from '../db/DbConfig.js'
import { dbContext } from '../db/DbContext.js'
import { patientService } from '../services/PatientService.js'
import { pdfService } from '../services/PdfService.js'
import { emailService } from '../services/EmailService.js'
import { logger } from '../utils/Logger.js'

async function runReportingJob() {
  logger.info('[REPORT JOB] Starting reporting job...')

  try {
    // Connect to database
    await DbConnection.connect()

    // Get all unreported entries grouped by patient
    const groupedEntries = await patientService.getUnreportedEntriesGroupedByPatient()

    if (groupedEntries.size === 0) {
      logger.info('[REPORT JOB] No unreported entries found. Exiting.')
      return
    }

    logger.info(`[REPORT JOB] Found entries for ${groupedEntries.size} patients`)

    let successCount = 0
    let errorCount = 0

    // Process each patient's entries
    for (const [patientId, data] of groupedEntries) {
      const { patient, provider, entries } = data

      try {
        // Validate we have a provider with email
        if (!provider || !provider.notificationEmail) {
          logger.warn(`[REPORT JOB] No provider email for patient ${patientId}, skipping`)
          continue
        }

        logger.info(`[REPORT JOB] Processing ${entries.length} entries for patient: ${patient.firstName} ${patient.lastName}`)

        // Generate PDF
        const pdfBuffer = await pdfService.generatePatientReport(patient, provider, entries)
        const filename = pdfService.generateFilename(patient)

        // Generate email content
        const { subject, text, html } = emailService.generateReportEmailContent(
          patient,
          provider,
          entries.length
        )

        // Send email
        await emailService.sendReportEmail({
          to: provider.notificationEmail,
          subject,
          text,
          html,
          pdfBuffer,
          pdfFilename: filename
        })

        // Mark entries as reported
        const entryIds = entries.map(e => e._id)
        await patientService.markEntriesAsReported(entryIds)

        successCount++
        logger.info(`[REPORT JOB] Successfully sent report for patient ${patientId}`)

      } catch (error) {
        errorCount++
        logger.error(`[REPORT JOB] Failed to process patient ${patientId}:`, error.message)
        // Continue processing other patients
      }
    }

    logger.info(`[REPORT JOB] Completed. Success: ${successCount}, Errors: ${errorCount}`)

  } catch (error) {
    logger.error('[REPORT JOB] Fatal error:', error)
    process.exit(1)
  } finally {
    // Disconnect from database
    await mongoose.disconnect()
    logger.info('[REPORT JOB] Disconnected from database')
  }
}

// Run the job
runReportingJob()
  .then(() => {
    logger.info('[REPORT JOB] Job finished')
    process.exit(0)
  })
  .catch(error => {
    logger.error('[REPORT JOB] Uncaught error:', error)
    process.exit(1)
  })
