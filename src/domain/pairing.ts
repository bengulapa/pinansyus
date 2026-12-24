// Pairing codes carry a WebRTC session description between two phones by copy and paste, so no
// signalling server is needed. They are gzip-compressed and base64url-encoded to stay short.

const PREFIX = 'PIN1.'

async function pipe(data: Uint8Array<ArrayBuffer>, stream: CompressionStream | DecompressionStream) {
  const out = new Response(new Blob([data]).stream().pipeThrough(stream))
  return new Uint8Array(await out.arrayBuffer())
}

export async function encodeCode(description: RTCSessionDescriptionInit): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify({ t: description.type, s: description.sdp }))
  const zipped = await pipe(json, new CompressionStream('gzip'))
  let bin = ''
  for (const b of zipped) bin += String.fromCharCode(b)
  return PREFIX + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export async function decodeCode(code: string): Promise<RTCSessionDescriptionInit> {
  const text = code.trim().replace(/\s+/g, '')
  if (!text.startsWith(PREFIX)) throw new Error('That is not a pairing code.')
  try {
    const bin = atob(text.slice(PREFIX.length).replace(/-/g, '+').replace(/_/g, '/'))
    const zipped = Uint8Array.from(bin, (c) => c.charCodeAt(0))
    const { t, s } = JSON.parse(new TextDecoder().decode(await pipe(zipped, new DecompressionStream('gzip'))))
    if ((t !== 'offer' && t !== 'answer') || typeof s !== 'string') throw new Error()
    return { type: t, sdp: s }
  } catch {
    throw new Error('That is not a valid pairing code.')
  }
}

// A data channel message is limited in size, so a backup travels as a header plus fixed-size chunks.
const CHUNK = 16_000

export function toMessages(text: string): string[] {
  const parts: string[] = []
  for (let i = 0; i < text.length; i += CHUNK) parts.push(text.slice(i, i + CHUNK))
  return [`PINSYNC:${parts.length}`, ...parts]
}

export class MessageAssembler {
  private expected = -1
  private parts: string[] = []

  /** Returns the whole text once the last chunk arrives, otherwise null. */
  push(message: string): string | null {
    if (this.expected < 0) {
      const n = message.startsWith('PINSYNC:') ? Number(message.slice(8)) : NaN
      if (!Number.isInteger(n) || n < 0) throw new Error('Unexpected data from the other device.')
      this.expected = n
      this.parts = []
    } else {
      this.parts.push(message)
    }
    if (this.parts.length < this.expected) return null
    this.expected = -1
    return this.parts.join('')
  }
}
