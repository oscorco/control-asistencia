/**
 * Plantillas HTML de los correos de check-in. Funciones puras: reciben datos,
 * devuelven asunto + html + texto plano (fallback para clientes sin HTML).
 */

const BRAND = '#0284C7'
const esc = (s: string): string =>
  String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string))

function shell(title: string, bodyHtml: string): string {
  return `<!doctype html><html lang="es"><body style="margin:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#0f172a">
  <div style="max-width:520px;margin:0 auto;padding:24px">
    <div style="background:${BRAND};color:#fff;padding:16px 20px;border-radius:12px 12px 0 0;font-size:18px;font-weight:bold">VisitApp</div>
    <div style="background:#fff;padding:24px 20px;border-radius:0 0 12px 12px;border:1px solid #e2e8f0;border-top:none">
      <h2 style="margin:0 0 12px;font-size:18px">${esc(title)}</h2>
      ${bodyHtml}
    </div>
    <p style="color:#94a3b8;font-size:12px;text-align:center;margin:16px 0 0">Mensaje automático de VisitApp. No responda a este correo.</p>
  </div></body></html>`
}

export type HostArrivalData = {
  hostName: string
  visitorName: string
  company?: string | null
  purpose: string
  siteName: string
  badgeNumber?: string | null
  checkInTime: string
}

export function hostArrivalEmail(d: HostArrivalData): { subject: string; html: string; text: string } {
  const companyLine = d.company ? ` de <strong>${esc(d.company)}</strong>` : ''
  const body = `
    <p style="margin:0 0 12px">Hola <strong>${esc(d.hostName)}</strong>,</p>
    <p style="margin:0 0 12px">Tu visitante <strong>${esc(d.visitorName)}</strong>${companyLine} acaba de registrar su ingreso en <strong>${esc(d.siteName)}</strong>.</p>
    <table style="width:100%;border-collapse:collapse;font-size:14px;margin:4px 0 8px">
      <tr><td style="padding:6px 0;color:#64748b">Motivo</td><td style="padding:6px 0;text-align:right">${esc(d.purpose)}</td></tr>
      <tr><td style="padding:6px 0;color:#64748b">Hora</td><td style="padding:6px 0;text-align:right">${esc(d.checkInTime)}</td></tr>
      ${d.badgeNumber ? `<tr><td style="padding:6px 0;color:#64748b">Credencial</td><td style="padding:6px 0;text-align:right">${esc(d.badgeNumber)}</td></tr>` : ''}
    </table>
    <p style="margin:12px 0 0;color:#475569">Puede acercarse a recepción para recibirlo.</p>`
  return {
    subject: `${d.visitorName} ha llegado a recepción`,
    html: shell('Tu visitante ha llegado', body),
    text: `Hola ${d.hostName}, tu visitante ${d.visitorName}${d.company ? ` de ${d.company}` : ''} registró su ingreso en ${d.siteName}. Motivo: ${d.purpose}. Hora: ${d.checkInTime}.`,
  }
}

export type VisitorQrData = {
  visitorName: string
  siteName: string
  qrCode: string
  qrCid: string
}

export function visitorQrEmail(d: VisitorQrData): { subject: string; html: string; text: string } {
  const body = `
    <p style="margin:0 0 12px">Hola <strong>${esc(d.visitorName)}</strong>,</p>
    <p style="margin:0 0 16px">Bienvenido a <strong>${esc(d.siteName)}</strong>. Conserve este código QR: <strong>preséntelo en el kiosco al salir</strong> para registrar su salida de forma rápida.</p>
    <div style="text-align:center;margin:8px 0 16px">
      <img src="cid:${esc(d.qrCid)}" width="220" height="220" alt="Código QR de salida" style="border:1px solid #e2e8f0;border-radius:12px;padding:8px;background:#fff" />
      <p style="margin:8px 0 0;font-family:monospace;font-size:13px;color:#64748b">${esc(d.qrCode)}</p>
    </div>
    <p style="margin:0;color:#475569;font-size:14px">Si no puede escanear el código, escriba el texto de arriba en el kiosco de salida.</p>`
  return {
    subject: `Su código QR de salida — ${d.siteName}`,
    html: shell('Su código de salida', body),
    text: `Hola ${d.visitorName}, bienvenido a ${d.siteName}. Para registrar su salida presente este código en el kiosco: ${d.qrCode}`,
  }
}
