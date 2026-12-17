"use client";

// Browser-side audio prep: decode any format the browser supports, downmix to
// mono, resample to 16 kHz (what Whisper uses internally), and cut into
// ~110 s WAV chunks (~3.5 MB each) so every upload stays under serverless
// body limits. Nothing is stored; chunks are sent once for transcription.

const RATE = 16000;
const CHUNK_SECONDS = 110;

export async function audioToChunks(file: Blob): Promise<{ blob: Blob; offset: number }[]> {
  const buf = await file.arrayBuffer();
  const ctx = new AudioContext();
  let decoded: AudioBuffer;
  try {
    decoded = await ctx.decodeAudioData(buf);
  } finally {
    ctx.close();
  }
  const frames = Math.ceil(decoded.duration * RATE);
  const off = new OfflineAudioContext(1, frames, RATE);
  const src = off.createBufferSource();
  src.buffer = decoded;
  src.connect(off.destination);
  src.start();
  const mono = (await off.startRendering()).getChannelData(0);

  const per = CHUNK_SECONDS * RATE;
  const chunks: { blob: Blob; offset: number }[] = [];
  for (let i = 0; i < mono.length; i += per) {
    chunks.push({ blob: encodeWav(mono.subarray(i, Math.min(i + per, mono.length))), offset: i / RATE });
  }
  return chunks;
}

function encodeWav(samples: Float32Array): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buffer);
  const str = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, "RIFF");
  v.setUint32(4, 36 + samples.length * 2, true);
  str(8, "WAVE");
  str(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, RATE, true);
  v.setUint32(28, RATE * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  str(36, "data");
  v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }
  return new Blob([buffer], { type: "audio/wav" });
}
