import { decodeCode, encodeCode, MessageAssembler, toMessages } from '../domain/pairing'

// No STUN or TURN servers: the phones connect directly over the same Wi-Fi and nothing leaves the
// local network. Each side gathers its candidates fully so one pasted code is enough per direction.
const CONFIG: RTCConfiguration = { iceServers: [] }

export type SyncStatus = 'connecting' | 'syncing' | 'done' | 'failed'

export interface SyncCallbacks {
  /** Text of this device's backup. */
  snapshot: () => Promise<string>
  /** Merge the other device's backup text into this one. */
  merge: (json: string) => Promise<{ added: number; updated: number }>
  onStatus: (status: SyncStatus, detail?: string) => void
}

export interface Pairing {
  /** The code to hand to the other device. */
  code: string
  /** Host only: accepts the other device's reply code. */
  accept?: (answerCode: string) => Promise<void>
  close: () => void
}

function gathered(pc: RTCPeerConnection): Promise<void> {
  if (pc.iceGatheringState === 'complete') return Promise.resolve()
  return new Promise((resolve) => {
    const done = () => {
      if (pc.iceGatheringState === 'complete') {
        pc.removeEventListener('icegatheringstatechange', done)
        resolve()
      }
    }
    pc.addEventListener('icegatheringstatechange', done)
    setTimeout(resolve, 4000)
  })
}

function run(pc: RTCPeerConnection, channel: RTCDataChannel, cb: SyncCallbacks) {
  const assembler = new MessageAssembler()
  let sent = false
  let merged: string | null = null
  const finish = () => {
    if (sent && merged !== null) {
      cb.onStatus('done', merged)
      setTimeout(() => pc.close(), 1000)
    }
  }
  const fail = (e: unknown) => cb.onStatus('failed', e instanceof Error ? e.message : 'Connection lost.')

  let started = false
  const start = () => {
    if (started) return
    started = true
    cb.onStatus('syncing')
    void (async () => {
      try {
        for (const message of toMessages(await cb.snapshot())) {
          while (channel.bufferedAmount > 1_000_000) await new Promise((r) => setTimeout(r, 50))
          channel.send(message)
        }
        sent = true
        finish()
      } catch (e) {
        fail(e)
      }
    })()
  }
  channel.onopen = start
  if (channel.readyState === 'open') start()
  channel.onmessage = (event) => {
    void (async () => {
      try {
        const json = assembler.push(String(event.data))
        if (json === null) return
        const result = await cb.merge(json)
        merged = `${result.added} new, ${result.updated} updated`
        finish()
      } catch (e) {
        fail(e)
      }
    })()
  }
  channel.onerror = () => fail(new Error('Connection lost.'))
  pc.onconnectionstatechange = () => {
    if (pc.connectionState === 'failed') fail(new Error('Could not connect. Are both phones on the same Wi-Fi?'))
  }
}

export async function startPairing(cb: SyncCallbacks): Promise<Pairing> {
  const pc = new RTCPeerConnection(CONFIG)
  const channel = pc.createDataChannel('pinansyus')
  run(pc, channel, cb)
  await pc.setLocalDescription(await pc.createOffer())
  await gathered(pc)
  return {
    code: await encodeCode(pc.localDescription!),
    accept: async (answerCode) => {
      const answer = await decodeCode(answerCode)
      if (answer.type !== 'answer') throw new Error('Paste the reply code from the other phone.')
      cb.onStatus('connecting')
      await pc.setRemoteDescription(answer)
    },
    close: () => pc.close(),
  }
}

export async function joinPairing(offerCode: string, cb: SyncCallbacks): Promise<Pairing> {
  const offer = await decodeCode(offerCode)
  if (offer.type !== 'offer') throw new Error('Paste the code from the first phone.')
  const pc = new RTCPeerConnection(CONFIG)
  pc.ondatachannel = (e) => run(pc, e.channel, cb)
  await pc.setRemoteDescription(offer)
  await pc.setLocalDescription(await pc.createAnswer())
  await gathered(pc)
  cb.onStatus('connecting')
  return { code: await encodeCode(pc.localDescription!), close: () => pc.close() }
}
