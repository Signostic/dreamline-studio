import { drawFilm, filmLength, type Shot } from './animate'
import { FPS } from './motion'

type Sample = { data: Uint8Array; key: boolean; at: number }

const u8 = (...n: number[]) => new Uint8Array(n)
const u16 = (n: number) => u8((n >> 8) & 255, n & 255)
const u32 = (n: number) => u8((n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255)
const ascii = (text: string) => Uint8Array.from(text, (c) => c.charCodeAt(0))
function join(parts: Uint8Array[]): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0))
  let at = 0
  for (const part of parts) {
    out.set(part, at)
    at += part.length
  }
  return out
}
const box = (name: string, ...parts: Uint8Array[]) => {
  const body = join(parts)
  return join([u32(body.length + 8), ascii(name), body])
}
const list = (numbers: number[]) => join(numbers.map(u32))
const MATRIX = list([0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000])
const PRIMARIES: Record<string, number> = { bt709: 1, bt470bg: 5, smpte170m: 6 }
const TRANSFER: Record<string, number> = { bt709: 1, smpte170m: 6, 'iec61966-2-1': 13 }
const SPACE: Record<string, number> = { rgb: 0, bt709: 1, bt470bg: 5, smpte170m: 6 }

/** Wraps encoded frames as an MP4 that starts playing before it has fully loaded. */
function mp4(samples: Sample[], width: number, height: number, avcc: Uint8Array, colour?: VideoColorSpaceInit): Blob {
  const scale = FPS * 512
  const length = samples.length * 512
  const visual = join([
    u8(0, 0, 0, 0, 0, 0), u16(1), new Uint8Array(16), u16(width), u16(height), u32(0x480000), u32(0x480000), u32(0), u16(1), new Uint8Array(32), u16(24), u16(0xffff),
    box('avcC', avcc),
    ...(colour ? [box('colr', ascii('nclx'), u16(PRIMARIES[colour.primaries ?? ''] ?? 1), u16(TRANSFER[colour.transfer ?? ''] ?? 1), u16(SPACE[colour.matrix ?? ''] ?? 1), u8(colour.fullRange ? 128 : 0))] : []),
  ])
  const keys = samples.flatMap((sample, i) => (sample.key ? [i + 1] : []))
  // Frames are normally stored in the order they are shown. Where an encoder reorders them, each says when it shows.
  const shift = Math.max(0, ...samples.map((sample, i) => i - sample.at))
  const reordered = samples.some((sample, i) => sample.at !== i)
  const moov = (offset: number) => box('moov',
    box('mvhd', u32(0), u32(0), u32(0), u32(scale), u32(length), u32(0x10000), u16(0x100), new Uint8Array(10), MATRIX, new Uint8Array(24), u32(2)),
    box('trak',
      box('tkhd', u32(3), u32(0), u32(0), u32(1), u32(0), u32(length), new Uint8Array(8), u16(0), u16(0), u16(0), u16(0), MATRIX, u32(width * 65536), u32(height * 65536)),
      ...(shift ? [box('edts', box('elst', u32(0), u32(1), u32(length), u32(shift * 512), u32(0x10000)))] : []),
      box('mdia',
        box('mdhd', u32(0), u32(0), u32(0), u32(scale), u32(length), u16(0x55c4), u16(0)),
        box('hdlr', u32(0), u32(0), ascii('vide'), new Uint8Array(12), ascii('Video\0')),
        box('minf',
          box('vmhd', u32(1), new Uint8Array(8)),
          box('dinf', box('dref', u32(0), u32(1), box('url ', u32(1)))),
          box('stbl',
            box('stsd', u32(0), u32(1), box('avc1', visual)),
            box('stts', u32(0), u32(1), u32(samples.length), u32(512)),
            ...(reordered ? [box('ctts', u32(0), u32(samples.length), list(samples.flatMap((sample, i) => [1, (sample.at - i + shift) * 512])))] : []),
            box('stss', u32(0), u32(keys.length), list(keys)),
            box('stsc', u32(0), u32(1), u32(1), u32(samples.length), u32(1)),
            box('stsz', u32(0), u32(0), u32(samples.length), list(samples.map((sample) => sample.data.length))),
            box('stco', u32(0), u32(1), u32(offset)),
          ),
        ),
      ),
    ),
  )
  const head = box('ftyp', ascii('isom'), u32(0x200), ascii('isomiso2avc1mp41'))
  const media = join(samples.map((sample) => sample.data))
  const start = head.length + moov(0).length + 8
  return new Blob([join([head, moov(start), u32(media.length + 8), ascii('mdat'), media])], { type: 'video/mp4' })
}

const even = (n: number) => Math.round(n / 2) * 2

export type Video = { blob: Blob; type: 'mp4' | 'webm' }

/** Draws every frame and saves the film. The sizes match what social apps ask for. */
export async function makeVideo(shots: Shot[], onProgress: (share: number) => void, stopped: () => boolean): Promise<Video> {
  const { width: w, height: h } = shots[0].scene
  // Printed pages are measured in millimetres, so they are drawn at a size that is sharp on a screen.
  const grow = Math.min(1920 / Math.max(w, h), Math.max(1, 1080 / Math.min(w, h)))
  const [width, height] = [even(w * grow), even(h * grow)]
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) throw new Error('This browser could not draw the video.')
  const frames = Math.round(filmLength(shots) * FPS)
  const scale = Math.max(width / w, height / h)
  const halt = () => { if (stopped()) throw new Error('Video stopped.') }

  if (typeof VideoEncoder !== 'undefined') {
    for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.42e028', 'avc1.640032', 'avc1.640033']) {
      const config: VideoEncoderConfig = { codec, width, height, bitrate: Math.round(width * height * 5.5), framerate: FPS, avc: { format: 'avc' }, latencyMode: 'quality' }
      const known = await VideoEncoder.isConfigSupported(config).catch(() => null)
      if (!known?.supported) continue
      const samples: Sample[] = []
      let avcc: Uint8Array | undefined
      let colour: VideoColorSpaceInit | undefined
      let failed: Error | undefined
      const encoder = new VideoEncoder({
        output: (chunk, meta) => {
          const data = new Uint8Array(chunk.byteLength)
          chunk.copyTo(data)
          samples.push({ data, key: chunk.type === 'key', at: Math.round((chunk.timestamp * FPS) / 1e6) })
          const about = meta?.decoderConfig
          if (about?.description && !avcc) {
            const from = about.description
            avcc = ArrayBuffer.isView(from) ? new Uint8Array(from.buffer, from.byteOffset, from.byteLength).slice() : new Uint8Array(from as ArrayBuffer).slice()
            colour = about.colorSpace
          }
        },
        error: (error) => { failed = error },
      })
      try {
        encoder.configure(config)
        for (let i = 0; i < frames; i += 1) {
          halt()
          if (failed) throw failed
          drawFilm(ctx, shots, i / FPS, scale)
          const frame = new VideoFrame(canvas, { timestamp: Math.round((i * 1e6) / FPS), duration: Math.round(1e6 / FPS) })
          encoder.encode(frame, { keyFrame: i % (FPS * 2) === 0 })
          frame.close()
          // Lets the encoder keep up, and the page stay responsive.
          while (encoder.encodeQueueSize > 4) await new Promise((resolve) => window.setTimeout(resolve, 4))
          if (i % 6 === 0) {
            onProgress(i / frames)
            await new Promise((resolve) => window.setTimeout(resolve, 0))
          }
        }
        await encoder.flush()
        if (failed) throw failed
      } finally {
        if (encoder.state !== 'closed') encoder.close()
      }
      if (!avcc || samples.length !== frames) throw new Error('The video did not finish. Try again with fewer pages.')
      return { blob: mp4(samples, width, height, avcc, colour), type: 'mp4' }
    }
  }

  // Older browsers record the animation as it plays.
  if (typeof MediaRecorder === 'undefined') throw new Error('This browser cannot save video. Open the studio in Chrome or Edge.')
  const type = ['video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find((item) => MediaRecorder.isTypeSupported(item))
  if (!type) throw new Error('This browser cannot save video. Open the studio in Chrome or Edge.')
  drawFilm(ctx, shots, 0, scale)
  const recorder = new MediaRecorder(canvas.captureStream(FPS), { mimeType: type, videoBitsPerSecond: width * height * 6 })
  const chunks: Blob[] = []
  recorder.ondataavailable = (event) => chunks.push(event.data)
  const ended = new Promise((resolve) => { recorder.onstop = resolve })
  recorder.start()
  const began = performance.now()
  try {
    for (;;) {
      halt()
      const t = (performance.now() - began) / 1000
      if (t >= frames / FPS) break
      drawFilm(ctx, shots, t, scale)
      onProgress(t / (frames / FPS))
      await new Promise((resolve) => window.requestAnimationFrame(resolve))
    }
  } finally {
    recorder.stop()
  }
  await ended
  return { blob: new Blob(chunks, { type }), type: type.startsWith('video/mp4') ? 'mp4' : 'webm' }
}
