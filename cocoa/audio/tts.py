import certifi; certifi.where=lambda: "/root/.ccr/ca-bundle.crt"
import edge_tts, asyncio, subprocess, json
lines={"start":"Let's start!","snowman":"Snowman!","melty":"Melty, melty!","wow_snowman":"Wow, snowman!",
"heart":"Heart!","boing":"Boing!","aww":"Aww, a heart!","star":"Star!","twinkle":"Twinkle!",
"end":"Snowman, heart, star! Yummy!"}
async def go():
    for k,t in lines.items():
        await edge_tts.Communicate(t,"en-US-AnaNeural",pitch="+25Hz",rate="+5%").save(f"{k}.mp3")
asyncio.run(go())
for k in lines:
    subprocess.run(["ffmpeg","-v","error","-y","-i",f"{k}.mp3","-af","silenceremove=start_periods=1:start_threshold=-55dB,areverse,silenceremove=start_periods=1:start_threshold=-55dB,areverse","-ar","48000","-ac","2",f"{k}.wav"])
    d=subprocess.run(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",f"{k}.wav"],capture_output=True,text=True).stdout.strip()
    print(k,d)
