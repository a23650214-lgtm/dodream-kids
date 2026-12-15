# 합성 음성 만들기: python3 tts.py 목소리 "문장" 저장파일.mp3 [빠르기] [높낮이]
import sys, asyncio, os
try:
    import certifi
    if os.path.exists('/root/.ccr/ca-bundle.crt'):
        certifi.where = lambda: '/root/.ccr/ca-bundle.crt'
except ImportError:
    pass
import edge_tts

async def main(voice, text, out, rate='+0%', pitch='+0Hz'):
    await edge_tts.Communicate(text, voice, rate=rate, pitch=pitch).save(out)

asyncio.run(main(*sys.argv[1:6]))
