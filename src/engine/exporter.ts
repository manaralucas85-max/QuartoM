import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import type { AudioManager } from './audio';
import { sleep } from './math';
import { AnimationTimeline, RoomScene } from './scene';
import type { RoomProject } from './types';

export interface ExportOptions {
  W: number;
  H: number;
  fps: number;
  bitrate: number;
  audio: boolean;
}

export class ExportManager {
  audio: AudioManager;
  cancelled = false;
  busy = false;
  lastURL: string | null = null;

  constructor(audio: AudioManager) {
    this.audio = audio;
  }

  async pickAvc(W: number, H: number, fps: number, bitrate: number): Promise<VideoEncoderConfig | null> {
    const codecs = ['avc1.64002a', 'avc1.640033', 'avc1.4d002a', 'avc1.42e033'];
    for (const codec of codecs) {
      try {
        const cfg: VideoEncoderConfig = {
          codec,
          width: W,
          height: H,
          bitrate,
          framerate: fps,
          avc: { format: 'avc' },
          latencyMode: 'quality',
        };
        const s = await VideoEncoder.isConfigSupported(cfg);
        if (s.supported) return cfg;
      } catch {
        // continue checking codecs
      }
    }
    return null;
  }

  async export(
    p: RoomProject,
    opts: ExportOptions,
    onProg: (progress: number, label: string) => void
  ): Promise<{ blob: Blob; fname: string }> {
    this.cancelled = false;
    this.busy = true;
    const proj: RoomProject = JSON.parse(JSON.stringify(p));
    const tl = new AnimationTimeline(proj);
    const scene = new RoomScene();
    const W = opts.W;
    const H = opts.H;
    const fps = opts.fps;
    const N = Math.max(1, Math.round(proj.duration * fps));

    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const cx = cv.getContext('2d')!;
    const renderFrame = (f: number) => {
      scene.render(cx, proj, f / fps, { W, H, tl, edit: false, vign: proj.vign });
    };

    try {
      let blob: Blob | null = null;
      let fname = 'quarto-dos-sonhos-' + (proj.name || 'projeto').toLowerCase();
      const useWC = typeof VideoEncoder !== 'undefined';

      let audioBuf: AudioBuffer | null = null;
      if (opts.audio && proj.duration <= 300) {
        onProg(0, 'Compondo trilha sonora e efeitos…');
        try {
          audioBuf = await this.audio.renderOffline(proj, tl);
        } catch {
          audioBuf = null;
        }
      }

      let audioOK = false;
      let aacCfg: AudioEncoderConfig | null = null;
      if (audioBuf && useWC && typeof AudioEncoder !== 'undefined') {
        try {
          aacCfg = { codec: 'mp4a.40.2', sampleRate: 44100, numberOfChannels: 2, bitrate: 128000 };
          audioOK = Boolean((await AudioEncoder.isConfigSupported(aacCfg)).supported);
        } catch {
          audioOK = false;
        }
      }

      if (useWC) {
        const cfg = await this.pickAvc(W, H, fps, opts.bitrate);
        if (cfg) {
          onProg(0, 'Codificando MP4 (H.264) quadro a quadro…');
          const muxer = new Muxer({
            target: new ArrayBufferTarget(),
            video: { codec: 'avc', width: W, height: H },
            ...(audioOK ? { audio: { codec: 'aac', numberOfChannels: 2, sampleRate: 44100 } } : {}),
            fastStart: 'in-memory',
            firstTimestampBehavior: 'offset',
          });
          let encErr: unknown = null;
          const enc = new VideoEncoder({
            output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
            error: (e) => {
              encErr = e;
            },
          });
          enc.configure(cfg);

          for (let f = 0; f < N; f++) {
            if (this.cancelled) throw { cancelled: true };
            if (encErr) throw encErr;
            renderFrame(f);
            const vf = new VideoFrame(cv, {
              timestamp: Math.round((f * 1e6) / fps),
              duration: Math.round(1e6 / fps),
            });
            enc.encode(vf, { keyFrame: f % (fps * 2) === 0 });
            vf.close();
            while (enc.encodeQueueSize > 8) {
              await sleep(4);
              if (this.cancelled) throw { cancelled: true };
            }
            if (f % 3 === 0) {
              onProg((f / N) * 0.9, `Renderizando quadro ${f + 1} de ${N}…`);
              await sleep(0);
            }
          }
          await enc.flush();
          enc.close();

          if (audioOK && audioBuf && aacCfg) {
            onProg(0.92, 'Codificando áudio AAC…');
            const aenc = new AudioEncoder({
              output: (ch, meta) => muxer.addAudioChunk(ch, meta),
              error: (e) => {
                encErr = e;
              },
            });
            aenc.configure(aacCfg);
            const sr = audioBuf.sampleRate;
            const total = audioBuf.length;
            const ch0 = audioBuf.getChannelData(0);
            const ch1 = audioBuf.numberOfChannels > 1 ? audioBuf.getChannelData(1) : ch0;
            const block = sr;
            for (let off = 0; off < total; off += block) {
              if (this.cancelled) throw { cancelled: true };
              const n = Math.min(block, total - off);
              const data = new Float32Array(n * 2);
              data.set(ch0.subarray(off, off + n), 0);
              data.set(ch1.subarray(off, off + n), n);
              const ad = new AudioData({
                format: 'f32-planar',
                sampleRate: sr,
                numberOfFrames: n,
                numberOfChannels: 2,
                timestamp: Math.round((off / sr) * 1e6),
                data,
              });
              aenc.encode(ad);
              ad.close();
              while (aenc.encodeQueueSize > 8) await sleep(4);
            }
            await aenc.flush();
            aenc.close();
          }
          onProg(0.96, 'Finalizando arquivo MP4…');
          muxer.finalize();
          blob = new Blob([muxer.target.buffer], { type: 'video/mp4' });
          fname += '.mp4';
        }
      }

      if (!blob) {
        onProg(0, 'Usando MediaRecorder do navegador…');
        const res = await this.recorderFallback(cv, renderFrame, N, fps, opts, onProg, audioBuf);
        blob = res.blob;
        fname += res.mime.includes('webm') ? '.webm' : '.mp4';
      }

      onProg(1, 'Concluído!');
      this.busy = false;
      return { blob, fname };
    } catch (e) {
      this.busy = false;
      throw e;
    }
  }

  async recorderFallback(
    cv: HTMLCanvasElement,
    renderFrame: (f: number) => void,
    N: number,
    fps: number,
    opts: ExportOptions,
    onProg: (p: number, l: string) => void,
    audioBuf: AudioBuffer | null
  ): Promise<{ blob: Blob; mime: string }> {
    const stream = cv.captureStream(0);
    const track = stream.getVideoTracks()[0] as MediaStreamTrack & { requestFrame?: () => void };
    const mimes = ['video/mp4;codecs=avc1.64002a', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'];
    const mime = mimes.find((m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m));
    if (!mime) throw new Error('Nenhum codificador de vídeo suportado neste navegador.');

    if (audioBuf && this.audio.ensure() && this.audio.ctx && 'createMediaStreamDestination' in this.audio.ctx) {
      try {
        const ac = this.audio.ctx as AudioContext;
        const src = ac.createBufferSource();
        src.buffer = audioBuf;
        const dst = ac.createMediaStreamDestination();
        src.connect(dst);
        dst.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr));
        src.start();
      } catch {
        // ignore audio mux fallback error
      }
    }

    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: opts.bitrate });
    const chunks: BlobPart[] = [];
    rec.ondataavailable = (e) => {
      if (e.data.size) chunks.push(e.data);
    };
    const done = new Promise<void>((r) => {
      rec.onstop = () => r();
    });

    renderFrame(0);
    rec.start(250);
    const t0 = performance.now();
    for (let f = 0; f < N; f++) {
      if (this.cancelled) {
        rec.stop();
        await done;
        throw { cancelled: true };
      }
      renderFrame(f);
      if (track.requestFrame) track.requestFrame();
      if (f % 5 === 0) onProg((f / N) * 0.9, `Gravando quadro ${f + 1} de ${N}…`);
      const target = t0 + ((f + 1) * 1000) / fps;
      await sleep(Math.max(0, target - performance.now()));
    }
    rec.stop();
    await done;
    stream.getTracks().forEach((tr) => tr.stop());
    return { blob: new Blob(chunks, { type: mime.split(';')[0] }), mime };
  }
}
