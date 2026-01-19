import twilio from 'twilio'
import { logger } from '../utils/Logger.js'

class SmsService {
  constructor() {
    this.client = null
  }

  /**
   * Initialize Twilio client lazily to allow env vars to load
   */
  getClient() {
    if (!this.client) {
      const accountSid = process.env.TWILIO_ACCOUNT_SID
      const authToken = process.env.TWILIO_AUTH_TOKEN

      if (!accountSid || !authToken) {
        throw new Error('Twilio credentials not configured. Set TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN.')
      }

      this.client = twilio(accountSid, authToken)
    }
    return this.client
  }

  /**
   * Send an SMS reply to a phone number
   * @param {string} to - E.164 formatted phone number
   * @param {string} body - Message content
   */
  async sendSms(to, body) {
    const client = this.getClient()
    const from = process.env.TWILIO_PHONE_NUMBER

    if (!from) {
      throw new Error('TWILIO_PHONE_NUMBER not configured')
    }

    try {
      const message = await client.messages.create({
        body,
        from,
        to
      })
      logger.info(`[SMS SENT] SID: ${message.sid} To: ${to}`)
      return message
    } catch (error) {
      logger.error(`[SMS ERROR] Failed to send to ${to}:`, error.message)
      throw error
    }
  }

  /**
   * Generate TwiML response for webhook
   * @param {string} message - Reply message
   * @returns {string} TwiML XML string
   */
  generateTwimlResponse(message) {
    const twiml = new twilio.twiml.MessagingResponse()
    if (message) {
      twiml.message(message)
    }
    return twiml.toString()
  }

  /**
   * Validate that an incoming request is from Twilio
   * @param {string} signature - X-Twilio-Signature header
   * @param {string} url - Full webhook URL
   * @param {object} params - Request body params
   * @returns {boolean}
   */
  validateRequest(signature, url, params) {
    const authToken = process.env.TWILIO_AUTH_TOKEN
    if (!authToken) {
      logger.warn('[SMS] Auth token not set, skipping validation')
      return true // In dev, allow unvalidated requests
    }
    return twilio.validateRequest(authToken, signature, url, params)
  }
}

export const smsService = new SmsService()
