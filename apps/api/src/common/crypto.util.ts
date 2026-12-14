import { createCipheriv, createDecipheriv, randomBytes, createHash } from 'crypto'

/**
 * Cifrado simétrico para secretos en reposo (p. ej. la contraseña SMTP).
 * AES-256-GCM con clave derivada de un secreto del entorno. Formato del
 * texto cifrado: "iv:tag:data" en base64. Si el secreto cambia, el descifrado
 * devuelve null (se trata como "no configurado"), nunca lanza.
 */
function keyFrom(secret: string): Buffer {
  return createHash('sha256').update(secret).digest()
}

export function encryptSecret(plain: string, secret: string): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', keyFrom(secret), iv)
  const enc = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return [iv, tag, enc].map(b => b.toString('base64')).join(':')
}

export function decryptSecret(payload: string | null | undefined, secret: string): string | null {
  if (!payload) return null
  try {
    const [ivB64, tagB64, dataB64] = payload.split(':')
    if (!ivB64 || !tagB64 || !dataB64) return null
    const decipher = createDecipheriv('aes-256-gcm', keyFrom(secret), Buffer.from(ivB64, 'base64'))
    decipher.setAuthTag(Buffer.from(tagB64, 'base64'))
    const dec = Buffer.concat([decipher.update(Buffer.from(dataB64, 'base64')), decipher.final()])
    return dec.toString('utf8')
  } catch {
    return null
  }
}
