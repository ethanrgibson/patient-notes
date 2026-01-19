import PDFDocument from 'pdfkit'
import { logger } from '../utils/Logger.js'

class PdfService {
  /**
   * Generate a clinical journal PDF report for a patient
   * @param {object} patient - Patient object with firstName, lastName, phoneNumber
   * @param {object} provider - Provider object with clinicName
   * @param {object[]} entries - Array of journal entries with rawMessageBody, receivedAt
   * @returns {Promise<Buffer>} PDF as a buffer
   */
  async generatePatientReport(patient, provider, entries) {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: 'LETTER',
          margins: { top: 50, bottom: 50, left: 50, right: 50 }
        })

        const chunks = []
        doc.on('data', chunk => chunks.push(chunk))
        doc.on('end', () => resolve(Buffer.concat(chunks)))
        doc.on('error', reject)

        // Header
        doc
          .fontSize(20)
          .font('Helvetica-Bold')
          .text('Patient Journal Report', { align: 'center' })

        doc.moveDown(0.5)

        // Clinic info
        doc
          .fontSize(12)
          .font('Helvetica')
          .text(provider?.clinicName || 'Unknown Clinic', { align: 'center' })

        doc.moveDown(1)

        // Patient info box
        doc
          .fontSize(11)
          .font('Helvetica-Bold')
          .text('Patient Information')

        doc
          .fontSize(10)
          .font('Helvetica')
          .text(`Name: ${patient.firstName} ${patient.lastName}`)
          .text(`Phone: ${patient.phoneNumber}`)
          .text(`Report Generated: ${new Date().toLocaleString()}`)

        doc.moveDown(1)

        // Divider
        doc
          .strokeColor('#cccccc')
          .lineWidth(1)
          .moveTo(50, doc.y)
          .lineTo(562, doc.y)
          .stroke()

        doc.moveDown(1)

        // Journal Entries Header
        doc
          .fontSize(14)
          .font('Helvetica-Bold')
          .text('Journal Entries', { underline: true })

        doc.moveDown(0.5)

        // Sort entries by date
        const sortedEntries = [...entries].sort(
          (a, b) => new Date(a.receivedAt) - new Date(b.receivedAt)
        )

        // List each entry
        for (const entry of sortedEntries) {
          const timestamp = new Date(entry.receivedAt).toLocaleString('en-US', {
            weekday: 'short',
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            timeZoneName: 'short'
          })

          // Timestamp
          doc
            .fontSize(9)
            .font('Helvetica-Bold')
            .fillColor('#666666')
            .text(timestamp)

          // Message body
          doc
            .fontSize(10)
            .font('Helvetica')
            .fillColor('#000000')
            .text(entry.rawMessageBody, {
              indent: 10,
              lineGap: 2
            })

          doc.moveDown(0.8)

          // Check if we need a new page
          if (doc.y > 700) {
            doc.addPage()
          }
        }

        // Footer
        doc.moveDown(2)
        doc
          .fontSize(8)
          .font('Helvetica')
          .fillColor('#999999')
          .text(
            'This report contains patient-reported symptoms and is intended for clinical review. ' +
            'Content has not been verified or interpreted by medical professionals.',
            { align: 'center' }
          )

        doc.end()

        logger.info(`[PDF] Generated report for patient ${patient._id} with ${entries.length} entries`)

      } catch (error) {
        logger.error('[PDF ERROR]', error)
        reject(error)
      }
    })
  }

  /**
   * Generate a filename for the report
   * @param {object} patient
   * @param {Date} date
   */
  generateFilename(patient, date = new Date()) {
    const dateStr = date.toISOString().split('T')[0]
    const safeName = `${patient.lastName}_${patient.firstName}`.replace(/[^a-zA-Z0-9]/g, '_')
    return `journal_report_${safeName}_${dateStr}.pdf`
  }
}

export const pdfService = new PdfService()
