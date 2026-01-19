import BaseController from '../utils/BaseController.js'
import { smsService } from '../services/SmsService.js'
import { patientService } from '../services/PatientService.js'
import { ConsentStatus } from '../models/Patient.js'
import { logger } from '../utils/Logger.js'

const CONSENT_PROMPT = 'Reply YES to consent to unencrypted health texting.'
const CONSENT_CONFIRMED = 'Confirmed. You can now journal.'

export class SmsController extends BaseController {
  constructor() {
    super('api/sms')
    this.router
      .post('/inbound', this.handleInboundSms)
  }

  /**
   * POST /api/sms/inbound
   * Twilio webhook for inbound SMS messages
   *
   * Expected payload from Twilio:
   * - From: E.164 phone number (e.g., +15551234567)
   * - Body: Message text
   * - MessageSid: Unique message identifier
   */
  async handleInboundSms(req, res, next) {
    try {
      const { From: fromNumber, Body: messageBody, MessageSid: messageSid } = req.body

      logger.info(`[SMS INBOUND] From: ${fromNumber} | SID: ${messageSid}`)

      // Normalize the message body for comparison
      const normalizedBody = (messageBody || '').trim().toUpperCase()

      // Look up patient by phone number
      const patient = await patientService.findByPhoneNumber(fromNumber)

      let replyMessage = null

      if (!patient) {
        // Patient not found - log as orphan and don't reply
        logger.warn(`[SMS ORPHAN] No patient found for number: ${fromNumber}`)
        // Return empty TwiML (no reply)
        return res.type('text/xml').send(smsService.generateTwimlResponse(null))
      }

      // Patient exists - handle based on consent status
      switch (patient.consentStatus) {
        case ConsentStatus.GRANTED:
          // Patient has consented - save the journal entry
          await patientService.createJournalEntry(patient._id, messageBody)
          logger.info(`[SMS JOURNAL] Entry saved for patient: ${patient._id}`)
          // No reply needed when saving journal entry (zero friction)
          break

        case ConsentStatus.PENDING:
          // Check if this is a consent confirmation
          if (normalizedBody === 'YES') {
            await patientService.updateConsentStatus(patient._id, ConsentStatus.GRANTED)
            replyMessage = CONSENT_CONFIRMED
            logger.info(`[SMS CONSENT] Granted for patient: ${patient._id}`)
          } else {
            // Prompt for consent
            replyMessage = CONSENT_PROMPT
            logger.info(`[SMS CONSENT] Prompted patient: ${patient._id}`)
          }
          break

        case ConsentStatus.REVOKED:
          // Patient revoked consent - don't process, maybe re-prompt?
          logger.info(`[SMS REVOKED] Message ignored for revoked patient: ${patient._id}`)
          // Optionally: Could re-prompt for consent here
          break

        default:
          logger.warn(`[SMS] Unknown consent status for patient: ${patient._id}`)
      }

      // Send TwiML response
      const twiml = smsService.generateTwimlResponse(replyMessage)
      res.type('text/xml').send(twiml)

    } catch (error) {
      logger.error('[SMS INBOUND ERROR]', error)
      // Still need to return valid TwiML even on error
      const twiml = smsService.generateTwimlResponse(null)
      res.type('text/xml').send(twiml)
    }
  }
}
