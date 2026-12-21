import json, subprocess, sys, os, re, tempfile
APP = sys.argv[1]; MODEL = sys.argv[2]
data = json.loads(subprocess.check_output(["node","-e",
  "global.window={};require(process.argv[1]);console.log(JSON.stringify(window.KIOKU.dictees))", os.path.join(APP,"data/dictees.js")]))
def speak_punct(s):
    s = s.strip()
    rep = [(r"\s*:\s*", " deux-points, "), (r"\s*;\s*", " point-virgule, "), (r",", " virgule, "),
           (r"\s*\?\s*$", " point d'interrogation."), (r"\s*!\s*$", " point d'exclamation."), (r"\.\s*$", " point.")]
    for a,b in rep: s = re.sub(a,b,s)
    return s
def tts(text, out, ls, sil=0.5):
    with tempfile.NamedTemporaryFile(suffix=".wav") as w:
        subprocess.run(["piper","-m",MODEL,"-f",w.name,"--length-scale",str(ls),"--sentence-silence",str(sil)],
                       input=text.encode(), check=True, capture_output=True)
        subprocess.run(["ffmpeg","-y","-loglevel","error","-i",w.name,"-af","apad=pad_dur=0.3","-ac","1","-b:a","64k",out], check=True)
for d in data:
    segs = [x.strip() for x in d["text"].split("/")]
    tts(" ".join(segs), f"{APP}/audio/{d['i']}-full.mp3", 1.1, 0.7)
    for n,s in enumerate(segs):
        tts(speak_punct(s), f"{APP}/audio/{d['i']}-{n+1:02d}.mp3", 1.3, 0.3)
    print(d["i"], len(segs))
