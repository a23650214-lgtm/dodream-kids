#!/usr/bin/env python3
"""붕어빵 쇼츠 조립.

컷마다 clips/0N.mp4 가 있으면 그 영상을, 없으면 frames/0N_*.webp 정지 이미지를
천천히 줌하는 장면으로 대신 쓴다. 5번 → 6번은 크로스페이드로 이어서
빨간 볼과 머리 위 김이 스르르 사라지게 보이게 한다.

소리: song.mp3 가 있으면 노래 + 영상 소리(작게), 없으면 영상 자체 소리만 쓴다.
sigh.mp3 가 있으면 마지막 컷 시작 0.5초 뒤에 넣는다.

사용: python3 assemble.py            (NO_CAPTIONS=1 이면 자막 없이)
"""
import glob, os, re, subprocess, sys

os.chdir(os.path.dirname(os.path.abspath(__file__)))

DUR = [2.0, 2.0, 2.5, 3.0, 2.5, 3.0]       # 컷별 길이(초). Flow 영상은 3초라 최대 3초
CAPS = ["Ta-da!", "Fish bread!", "Hot! Fuu, fuu~", "HOT HOT!", "Gulp gulp", "Phew~"]
XFADE = 0.6                                 # 5번 → 6번 크로스페이드 길이
W, H, FPS = 1080, 1920, 30
OUT = os.environ.get("OUT", "fishbread.mp4")
SONG, SIGH = "song.mp3", "sigh.mp3"


def font():
    try:
        return subprocess.run(["fc-match", "-f", "%{file}", "sans:bold"],
                              capture_output=True, text=True).stdout.strip()
    except FileNotFoundError:
        return ""


def has_audio(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a",
                        "-show_entries", "stream=index", "-of", "csv=p=0", path],
                       capture_output=True, text=True)
    return bool(r.stdout.strip())


FONT = "" if os.environ.get("NO_CAPTIONS") else font()
args, filt, n_in = [], [], 0
dur = DUR[:]
dur[5] += XFADE                              # 크로스페이드로 줄어드는 만큼 6번을 늘림
total = sum(DUR)

for i, d in enumerate(dur):
    num = f"{i+1:02d}"
    clip = f"clips/{num}.mp4"
    cap = ""
    if os.path.exists(clip):
        args += ["-i", clip]
        filt.append(f"[{n_in}:v]scale={W}:{H}:force_original_aspect_ratio=increase,"
                    f"crop={W}:{H},fps={FPS},setsar=1,trim=0:{d},setpts=PTS-STARTPTS,settb=1/{FPS}{cap}[v{i}]")
        if has_audio(clip):
            filt.append(f"[{n_in}:a]atrim=0:{d},asetpts=PTS-STARTPTS,aresample=44100,"
                        f"aformat=channel_layouts=stereo[a{i}]")
        else:
            filt.append(f"anullsrc=r=44100:cl=stereo,atrim=0:{d}[a{i}]")
        print(f"{num}: 영상 {clip} ({d}초)")
    else:
        stills = sorted(glob.glob(f"frames/{num}_*.webp"))
        if not stills:
            sys.exit(f"없음: {clip} 도, frames/{num}_*.webp 도 없어요")
        frames = int(round(d * FPS))
        # 6번은 천천히 뒤로 빠지고(줌 아웃), 나머지는 천천히 다가간다(줌 인)
        z = (f"1.08-0.08*on/{frames}" if i == 5 else f"1+0.06*on/{frames}")
        args += ["-loop", "1", "-framerate", str(FPS), "-t", str(d), "-i", stills[0]]
        filt.append(f"[{n_in}:v]scale={W*2}:{H*2}:force_original_aspect_ratio=increase,"
                    f"crop={W*2}:{H*2},zoompan=z='{z}':x='iw/2-(iw/zoom/2)':"
                    f"y='ih/2-(ih/zoom/2)':d=1:s={W}x{H}:fps={FPS},setsar=1,"
                    f"trim=0:{d},setpts=PTS-STARTPTS,settb=1/{FPS}{cap}[v{i}]")
        filt.append(f"anullsrc=r=44100:cl=stereo,atrim=0:{d}[a{i}]")
        print(f"{num}: 정지 이미지 {stills[0]} ({d}초, 줌)")
    n_in += 1

# 영상: 1~5 이어 붙이고, 5 → 6 크로스페이드
filt.append("".join(f"[v{i}]" for i in range(5)) + f"concat=n=5:v=1:a=0,settb=1/{FPS}[v05]")
off = sum(dur[:5]) - XFADE
filt.append(f"[v05][v5]xfade=transition=fade:duration={XFADE}:offset={off}[vx]")
# 자막은 이어 붙인 뒤에 시간대별로 넣는다 (크로스페이드 때 두 자막이 겹치지 않게)
starts = [sum(DUR[:k]) for k in range(6)] + [total]
draw = []
if FONT:
    for k, c in enumerate(CAPS):
        t = c.replace("'", "").replace(":", r"\:")
        draw.append(f"drawtext=fontfile='{FONT}':text='{t}':fontsize=110:fontcolor=white:"
                    f"borderw=10:bordercolor=0x5a3a1a:x=(w-tw)/2:y=h*0.13:"
                    f"enable='between(t,{starts[k]},{starts[k+1]})'")
filt.append("[vx]" + (",".join(draw) if draw else "null") + "[v]")
# 영상 소리: 1~5 이어 붙이고, 6은 크로스페이드
filt.append("".join(f"[a{i}]" for i in range(5)) + "concat=n=5:v=0:a=1[a05]")
filt.append(f"[a05][a5]acrossfade=d={XFADE}[clipa]")

last = total - DUR[5]                        # 마지막 컷 시작 시각
mix = ["[clipa]"]
if os.path.exists(SONG):
    args += ["-i", SONG]
    filt.append(f"[{n_in}:a]atrim=0:{total},afade=t=in:d=0.1,"
                f"volume='if(lt(t,{last}),1,max(0.3,1-0.7*(t-{last})/0.8))':eval=frame,"
                f"afade=t=out:st={total-0.4}:d=0.4,aresample=44100[song]")
    filt.append("[clipa]volume=0.4[clipq]")   # 노래가 있으면 영상 소리는 작게
    mix = ["[clipq]", "[song]"]
    n_in += 1
if os.path.exists(SIGH):
    args += ["-i", SIGH]
    ms = int((last + 0.5) * 1000)
    filt.append(f"[{n_in}:a]adelay={ms}|{ms},aresample=44100[sigh]")
    mix.append("[sigh]")
    n_in += 1
if len(mix) > 1:
    filt.append("".join(mix) + f"amix=inputs={len(mix)}:duration=first:normalize=0[a]")
else:
    filt.append("[clipa]anull[a]")

cmd = (["ffmpeg", "-y", "-hide_banner", "-loglevel", "error"] + args +
       ["-filter_complex", ";".join(filt), "-map", "[v]", "-map", "[a]",
        "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", "-t", str(total), OUT])
subprocess.run(cmd, check=True)
print(f"완성: {OUT} ({total}초)")
