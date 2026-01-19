/**
 * Seed Data Script
 *
 * Creates sample provider and patient data for testing.
 * Run with: node --env-file=.env ./src/jobs/SeedData.js
 */

import mongoose from 'mongoose'
import { DbConnection } from '../db/DbConfig.js'
import { dbContext } from '../db/DbContext.js'
import { ConsentStatus } from '../models/Patient.js'
import { logger } from '../utils/Logger.js'

async function seedData() {
  logger.info('[SEED] Starting data seed...')

  try {
    await DbConnection.connect()

    // Create a test provider
    const provider = await dbContext.Providers.findOneAndUpdate(
      { clinicName: 'Test Family Medicine' },
      {
        clinicName: 'Test Family Medicine',
        notificationEmail: 'doctor@example.com', // Change to your email for testing
        timezone: 'America/Los_Angeles'
      },
      { upsert: true, new: true }
    )
    logger.info(`[SEED] Provider created/updated: ${provider._id}`)

    // Create test patients
    const patients = [
      {
        phoneNumber: '+15551234567', // Change to your phone for testing
        firstName: 'John',
        lastName: 'Doe',
        providerId: provider._id,
        consentStatus: ConsentStatus.GRANTED
      },
      {
        phoneNumber: '+15559876543',
        firstName: 'Jane',
        lastName: 'Smith',
        providerId: provider._id,
        consentStatus: ConsentStatus.PENDING
      }
    ]

    for (const patientData of patients) {
      const patient = await dbContext.Patients.findOneAndUpdate(
        { phoneNumber: patientData.phoneNumber },
        patientData,
        { upsert: true, new: true }
      )
      logger.info(`[SEED] Patient created/updated: ${patient.firstName} ${patient.lastName} (${patient.phoneNumber})`)
    }

    logger.info('[SEED] Seed completed successfully!')

  } catch (error) {
    logger.error('[SEED] Error:', error)
    process.exit(1)
  } finally {
    await mongoose.disconnect()
  }
}

seedData()
  .then(() => process.exit(0))
  .catch(error => {
    logger.error('[SEED] Uncaught error:', error)
    process.exit(1)
  })
