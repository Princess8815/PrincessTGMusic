#!/usr/bin/env python3
"""Owner-only offline AudioSeal feasibility pilot; never deploys or approves a track."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import tempfile

CODE = 0x5054  # detector namespace: PrincessTG; not a unique track fingerprint
SAMPLE_RATE = 16000
DURATION_LIMIT = 600
VERSION = "princesstg-signal-v1"

def ffmpeg(*args):
    subprocess.run(["ffmpeg", "-nostdin", "-hide_banner", "-loglevel", "error", "-y", *map(str, args)], check=True)

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path, help="A rights-cleared local track (never overwritten).")
    parser.add_argument("narration", type=Path, help="A representative, rights-cleared local voiceover.")
    parser.add_argument("output", type=Path, help="New .mp3 file path.")
    args = parser.parse_args()
    if args.output.suffix.lower() != ".mp3" or args.output.exists() or args.output.resolve() in [args.source.resolve(), args.narration.resolve()]:
        parser.error("Choose a new .mp3 output separate from all source files.")
    # AudioSeal 0.2.1 defaults to compiling each different clip length.
    # CPU pilots need predictable runtime; eager inference uses identical weights.
    os.environ.setdefault("NO_TORCH_COMPILE", "1")
    os.environ.setdefault("TORCHDYNAMO_DISABLE", "1")
    os.environ.setdefault("OMP_NUM_THREADS", "2")
    os.environ.setdefault("MKL_NUM_THREADS", "2")
    import numpy as np
    import torch
    import torchaudio as ta
    from audioseal import AudioSeal

    def media(path, dest, channels, rate):
        ffmpeg("-i", path, "-t", DURATION_LIMIT + 1, "-vn", "-ac", channels, "-ar", rate, "-f", "f32le", dest)
        return torch.from_numpy(np.fromfile(dest, dtype="<f4").reshape(-1, channels).T.copy())

    gen = AudioSeal.load_generator("audioseal_wm_16bits").eval()
    detector = AudioSeal.load_detector("audioseal_detector_16bits").eval()
    message = torch.tensor([[(CODE >> i) & 1 for i in range(15, -1, -1)]],dtype=torch.int64)
    with tempfile.TemporaryDirectory(prefix="princesstg-wm-") as folder, torch.inference_mode():
        work = Path(folder)
        source = media(args.source,work/"original.pcm",2,44100)
        length = source.shape[-1]
        if not 8*44100 <= length <= DURATION_LIMIT*44100:
            parser.error("Pilot requires music between eight seconds and ten minutes.")
        mono = ta.functional.resample(source.mean(dim=0),44100,SAMPLE_RATE)
        payload = []
        for chunk in mono.split(10*SAMPLE_RATE):
            # Guard the final partial chunk against model padding constraints.
            padded = torch.nn.functional.pad(chunk, (0, max(0, SAMPLE_RATE - chunk.numel())))
            signal = gen.get_watermark(padded.reshape(1,1,-1),message=message).reshape(-1)[:chunk.numel()]
            # Suppress added signal on digital silence; fade pilot chunk boundaries.
            activity = torch.nn.functional.avg_pool1d(chunk.square().view(1,1,-1),321,1,160).sqrt().reshape(-1)
            window = torch.linspace(0,1,min(160,signal.numel()//2))
            if window.numel():
                signal[:window.numel()] *= window
                signal[-window.numel():] *= window.flip(0)
            payload.append(signal * (activity*25).clamp(max=1))
        mark = ta.functional.resample(torch.cat(payload),SAMPLE_RATE,44100)[:length]
        marked = source + mark
        if marked.abs().max()>=1:
            marked /= marked.abs().max() * 1.001
        rms = lambda values: float(values.square().mean().sqrt())
        signal_rms, delta_rms = rms(source), rms(marked - source)
        import math
        snr = 20 * math.log10(max(signal_rms, 1e-12) / max(delta_rms, 1e-12))
        quality = {"preEncodeSignalToDifferenceDb":round(snr,2),
                   "preEncodeOutputPeak":round(float(marked.abs().max()),6),
                   "channels":2,"sampleRate":44100}
        raw = work/"marked.pcm"
        marked.T.contiguous().numpy().astype("<f4").tofile(raw)
        candidate = work/"candidate.mp3"
        ffmpeg("-f","f32le","-ar",44100,"-ac",2,"-i",raw,"-codec:a","libmp3lame","-b:a","192k", candidate)
        mix = work/"narration.mp4"
        ffmpeg("-i",candidate,"-stream_loop",-1,"-i",args.narration,"-filter_complex","[0:a]volume=0.50[m];[1:a][m]amix=inputs=2:duration=shortest:normalize=1[out]","-map","[out]","-c:a","aac","-b:a","128k",mix)
        reencoded = work/"reencoded.mp3"
        ffmpeg("-i",candidate,"-codec:a","libmp3lame","-b:a","128k",reencoded)

        def scan(path):
            signal = media(path,work/"verify.pcm",1,SAMPLE_RATE)[0]
            probabilities = []
            for chunk in signal.split(8*SAMPLE_RATE):
                if chunk.numel()<SAMPLE_RATE or chunk.square().mean().sqrt()<0.002:
                    continue
                probability, decoded = detector.detect_watermark(chunk.reshape(1,1,-1))
                match = bool((decoded.reshape(1,16).int()==message.int()).all())
                probabilities.append({"confidence":round(float(probability[0]),4),"payloadMatch":match})
            passed = sum(p["confidence"]>=0.75 and p["payloadMatch"] for p in probabilities)
            return {"windows":len(probabilities),"matchingWindows":passed}

        scores = {"unmarkedControl":scan(args.source),"markedMp3":scan(candidate),
                  "reencodedMp3":scan(reencoded),"narratedAacMp4":scan(mix)}
        passed = (snr >= 32 and scores["unmarkedControl"]["windows"]>0 and
                  scores["unmarkedControl"]["matchingWindows"]==0 and all(
            row["windows"]>0 and row["matchingWindows"]/row["windows"]>=0.8
            for name,row in scores.items() if name!="unmarkedControl"))
        digest = hashlib.sha256(candidate.read_bytes()).hexdigest()
        if passed:
            with args.output.open("xb") as stream:
                stream.write(candidate.read_bytes())
        print(json.dumps({"signalTestPassed":passed,"requiresHumanListening":True,
                          "watermarkVersion":VERSION,"sha256":digest,"samples":scores,"quality":quality},indent=2))
        if not passed:
            raise SystemExit("Watermark was not reliable on this track. No approved copy was written.")

if __name__=="__main__":
    main()
