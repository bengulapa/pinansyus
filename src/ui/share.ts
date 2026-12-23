// Browsers only share a short list of file types and JSON is not on it, so the backup travels as plain text.
export const textFile = (name: string, text: string) => new File([text], `${name}.txt`, { type: 'text/plain' })

type Sharer = Partial<Pick<Navigator, 'share' | 'canShare'>>

export const canShareFiles = (nav: Sharer) => !!nav.share && !!nav.canShare?.({ files: [textFile('probe', '')] })

export async function shareFile(nav: Sharer, file: File): Promise<'shared' | 'cancelled' | 'unavailable'> {
  try {
    await nav.share!({ files: [file] })
    return 'shared'
  } catch (e) {
    return (e as Error).name === 'AbortError' ? 'cancelled' : 'unavailable'
  }
}
