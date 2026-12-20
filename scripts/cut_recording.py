"""Cut a continuous recording into per-line clips using word timestamps from faster-whisper.
python3 cut_recording.py <asr.json> <wav> <lines.json> <outdir>
lines.json = [{"key":"dubi_001","text":"..."}, ...] in reading order (header lines are skipped automatically)."""
import sys, json, re, difflib, subprocess, os
asr, wav, lines, out = sys.argv[1:5]
def norm(w): return re.sub(r"[^\u05d0-\u05ea0-9a-z]", "", w.lower().replace("\u05f3","").replace("'",""))
W = [(norm(w["w"]), w["s"], w["e"]) for seg in json.load(open(asr)) for w in seg["words"]]
W = [w for w in W if w[0]]
L = json.load(open(lines))
def sim(a, b): return difflib.SequenceMatcher(None, a, b).ratio()
res = []; pos = 0
for ln in L:
    ws = [norm(x) for x in ln["text"].split() if norm(x)]
    n = len(ws); target = "".join(ws); best = (0, None, None)
    for i in range(pos, min(len(W), pos + 160)):
        for k in range(max(1, n - 2), n + 3):
            if i + k > len(W): break
            s = sim(target, "".join(x[0] for x in W[i:i + k]))
            if s > best[0]: best = (s, i, i + k)
    s, i, j = best
    if i is None or s < 0.6: res.append({"key": ln["key"], "ok": False, "score": round(s, 2)}); continue
    res.append({"key": ln["key"], "ok": True, "score": round(s, 2), "a": W[i][1], "b": W[j - 1][2], "i": i, "j": j}); pos = j
os.makedirs(out, exist_ok=True)
dur = float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",wav]))
good = [r for r in res if r["ok"]]
for n, r in enumerate(good):
    prev_end = good[n-1]["b"] if n else 0.0; next_start = good[n+1]["a"] if n+1 < len(good) else dur
    r["cut_a"] = max(r["a"] - 0.12, (prev_end + r["a"]) / 2 if n else max(0, r["a"] - 0.12))
    r["cut_b"] = min(r["b"] + 0.25, (r["b"] + next_start) / 2 if n+1 < len(good) else min(dur, r["b"] + 0.25))
    tmp = out + "/_tmp.wav"   # cut first (output-side seek: these wavs seek wrongly with input-side -ss), then fade+encode
    subprocess.run(["ffmpeg","-v","error","-y","-i",wav,"-ss",f"{r['cut_a']:.3f}","-to",f"{r['cut_b']:.3f}","-ac","1","-ar","24000",tmp], check=True)
    subprocess.run(["ffmpeg","-v","error","-y","-i",tmp,"-af","afade=t=in:d=0.02,afade=t=out:st=%.3f:d=0.05" % max(0, r["cut_b"]-r["cut_a"]-0.05),
        "-c:a","libmp3lame","-b:a","64k",f"{out}/{r['key']}.mp3"], check=True)
json.dump(res, open(out + "/report.json", "w"), ensure_ascii=False, indent=1)
print(sum(r["ok"] for r in res), "of", len(res), "cut; weak:", [(r["key"], r["score"]) for r in res if not r["ok"] or r["score"] < 0.85])
