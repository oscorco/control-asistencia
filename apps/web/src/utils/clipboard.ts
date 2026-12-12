/**
 * Copia texto al portapapeles de forma robusta.
 *
 * La Clipboard API (`navigator.clipboard`) solo existe en contextos seguros
 * (HTTPS o localhost). En la app servida por HTTP en la LAN es `undefined`,
 * por lo que usamos un respaldo con un <textarea> temporal y execCommand.
 *
 * Devuelve true si la copia tuvo éxito.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Cae al respaldo.
  }

  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.top = '-9999px'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.focus()
    textarea.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(textarea)
    return ok
  } catch {
    return false
  }
}
