import nodemailer from 'nodemailer'
import { logger } from '../utils/Logger.js'

class EmailService {
  constructor() {
    this.transporter = null
  }

  /**
   * Initialize the mail transporter lazily
   */
  getTransporter() {
    if (!this.transporter) {
      const host = process.env.SMTP_HOST
      const port = process.env.SMTP_PORT || 587
      const user = process.env.SMTP_USER
      const pass = process.env.SMTP_PASS

      if (!host || !user || !pass) {
        throw new Error('Email not configured. Set SMTP_HOST, SMTP_USER, and SMTP_PASS.')
      }

      this.transporter = nodemailer.createTransport({
        host,
        port: parseInt(port),
        secure: port === '465', // true for 465, false for other ports
        auth: { user, pass }
      })
    }
    return this.transporter
  }

  /**
   * Send an email with a PDF attachment
   * @param {object} options
   * @param {string} options.to - Recipient email
   * @param {string} options.subject - Email subject
   * @param {string} options.text - Plain text body
   * @param {string} options.html - HTML body (optional)
   * @param {Buffer} options.pdfBuffer - PDF file as buffer
   * @param {string} options.pdfFilename - Filename for the attachment
   */
  async sendReportEmail({ to, subject, text, html, pdfBuffer, pdfFilename }) {
    const transporter = this.getTransporter()
    const from = process.env.SMTP_FROM || process.env.SMTP_USER

    const mailOptions = {
      from,
      to,
      subject,
      text,
      html,
      attachments: [
        {
          filename: pdfFilename,
          content: pdfBuffer,
          contentType: 'application/pdf'
        }
      ]
    }

    try {
      const info = await transporter.sendMail(mailOptions)
      logger.info(`[EMAIL] Sent to ${to} | MessageId: ${info.messageId}`)
      return info
    } catch (error) {
      logger.error(`[EMAIL ERROR] Failed to send to ${to}:`, error.message)
      throw error
    }
  }

  /**
   * Generate email content for a patient report
   * @param {object} patient
   * @param {object} provider
   * @param {number} entryCount
   */
  generateReportEmailContent(patient, provider, entryCount) {
    const subject = `Patient Journal Report: ${patient.firstName} ${patient.lastName}`

    const text = `
Patient Journal Report

A new journal report is available for your patient.

Patient: ${patient.firstName} ${patient.lastName}
Phone: ${patient.phoneNumber}
Entries: ${entryCount} new journal entries

Please find the detailed report attached as a PDF.

---
This is an automated message from the Patient Notes system.
    `.trim()

    const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .header { background: #2563eb; color: white; padding: 20px; text-align: center; }
    .content { padding: 20px; }
    .info-box { background: #f3f4f6; padding: 15px; border-radius: 8px; margin: 15px 0; }
    .footer { font-size: 12px; color: #666; margin-top: 30px; padding-top: 15px; border-top: 1px solid #ddd; }
  </style>
</head>
<body>
  <div class="header">
    <h1>Patient Journal Report</h1>
  </div>
  <div class="content">
    <p>A new journal report is available for your patient.</p>

    <div class="info-box">
      <p><strong>Patient:</strong> ${patient.firstName} ${patient.lastName}</p>
      <p><strong>Phone:</strong> ${patient.phoneNumber}</p>
      <p><strong>New Entries:</strong> ${entryCount}</p>
    </div>

    <p>Please find the detailed report attached as a PDF.</p>

    <div class="footer">
      <p>This is an automated message from the Patient Notes system.</p>
    </div>
  </div>
</body>
</html>
    `.trim()

    return { subject, text, html }
  }
}

export const emailService = new EmailService()
