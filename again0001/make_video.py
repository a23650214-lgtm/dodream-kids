import numpy as np, subprocess, sys, math, wave
from PIL import Image, ImageDraw, ImageFont, ImageFilter
W,H,FPS=1920,1080,30
FONT="/tmp/claude-0/s/337613547373/scratchpad/fonts/BebasNeue-Regular.ttf"
OUT=sys.argv[1]; SR=48000
rng=np.random.default_rng(7)

# ---------- timeline ----------
events=[]   # (time, year) discrete changes
t=0.0
t_in=0.3; events.append((t_in,2026))
t=1.5
for y,d in [(2025,0.40),(2024,0.34)]:
    events.append((t,y)); t+=d
tB0=t; tB1=tB0+2.8; yB0,yB1=2023,10
def ease(u): return 4*u**3 if u<.5 else 1-(-2*u+2)**3/2
def yearB(tt):
    u=min(max((tt-tB0)/(tB1-tB0),0),1); return yB0+(yB1-yB0)*ease(u)
t=tB1
for y,d in zip(range(9,1,-1),[0.07,0.075,0.08,0.09,0.10,0.12,0.15,0.20]):
    events.append((t,y)); t+=d
t_one=t; events.append((t_one,1))
t_hit=t_one+0.5    # 땅
t_cut=t_hit
T_END=t_hit+7.0
N=int(T_END*FPS)

def year_at(tt):
    if tB0<=tt<tB1: return int(round(yearB(tt)))
    y=None
    for et,ey in events:
        if et<=tt: y=ey
    return y
def speed_at(tt):  # years per second
    if tB0<=tt<tB1:
        h=1e-3; return abs(yearB(tt+h)-yearB(tt))/h
    return 0.0

# ---------- countdown rendering ----------
CF=ImageFont.truetype(FONT,300)
dw=max(CF.getbbox(str(d))[2]-CF.getbbox(str(d))[0] for d in range(10))
CELL=dw+18; TOP=40
asc=CF.getbbox("0")[1]
def digits_layer(s,dy=0):
    im=Image.new("L",(W,H),0); d=ImageDraw.Draw(im)
    x0=(W-CELL*4)//2
    for i,c in enumerate(s):
        bb=CF.getbbox(c); w=bb[2]-bb[0]
        d.text((x0+i*CELL+(CELL-w)//2-bb[0], TOP-asc+dy), c, font=CF, fill=255)
    return np.asarray(im,dtype=np.float32)/255

# ---------- final rendering ----------
FY=int(H*0.45)   # 글자 세로 중심 (살짝 위쪽)
def final_layer():
    im=Image.new("L",(W,H),0); d=ImageDraw.Draw(im)
    sp=34; gap_ratio=0.55
    def total(f):
        ws=[f.getbbox(c)[2]-f.getbbox(c)[0] for c in "AGAIN0001"]
        return sum(ws)+sp*7+f.size*gap_ratio*0.5, ws
    size=100
    while total(ImageFont.truetype(FONT,size+5))[0]<W*0.92: size+=5
    f=ImageFont.truetype(FONT,size); tot,ws=total(f)
    bb=f.getbbox("AGAIN0001"); hh=bb[3]-bb[1]
    x=(W-tot)/2; y=FY-hh/2-bb[1]
    for i,c in enumerate("AGAIN0001"):
        b=f.getbbox(c); d.text((x-b[0],y),c,font=f,fill=255); x+=ws[i]+sp
        if i==4: x+=f.size*gap_ratio*0.5-sp
    return im
FINAL=final_layer()
FINAL_A=np.asarray(FINAL,dtype=np.float32)/255
GLOW=np.asarray(FINAL.filter(ImageFilter.GaussianBlur(28)),dtype=np.float32)/255
GLOW2=np.asarray(FINAL.filter(ImageFilter.GaussianBlur(90)),dtype=np.float32)/255
# 아나모픽 렌즈 플레어(가로로 길게 번지는 빛줄기)
yy=np.arange(H)[:,None]-FY; xx=np.arange(W)[None,:]-W/2
FLARE=(np.exp(-(yy/5.0)**2)*np.exp(-(xx/(W*0.45))**2)+0.35*np.exp(-(yy/40.0)**2)*np.exp(-(xx/(W*0.3))**2)).astype(np.float32)

def scale_about_center(a,s):
    if abs(s-1)<1e-3: return a
    im=Image.fromarray((a*255).astype(np.uint8))
    w,h=int(W*s),int(H*s); im=im.resize((w,h),Image.BICUBIC)
    l=(w-W)//2; tp=(h-H)//2
    return np.asarray(im.crop((l,tp,l+W,tp+H)),dtype=np.float32)/255

def grain(a,amt):
    n=rng.normal(0,1,(H//2,W//2)).astype(np.float32)
    n=np.repeat(np.repeat(n,2,0),2,1)
    return a*(1+amt*n)

# ---------- audio first (needs to exist for ffmpeg) ----------
A=np.zeros(int((T_END+1)*SR),np.float32)
def add(sig,at):
    i=int(at*SR); j=min(len(A),i+len(sig)); A[i:j]+=sig[:j-i]
def blip(freq,dur=0.05,amp=0.35):
    tt=np.arange(int(dur*SR))/SR
    env=np.exp(-tt*60)*np.minimum(1,tt*2000)
    return (amp*env*(np.sin(2*np.pi*freq*tt)+0.3*np.sin(2*np.pi*2*freq*tt))).astype(np.float32)
for et,ey in events:
    if ey==2026: add(blip(880,0.12,0.3),et)
    elif ey==1: add(blip(660,0.25,0.45),et)
    elif ey>=2023: add(blip(1100,0.07),et)
    else: add(blip(1100+ (10-ey)*-0, 0.06),et)
# fast phase: "띠리리리" blips per frame, pitch rises with speed
fr=tB0
while fr<tB1:
    sp=speed_at(fr); p=min(sp/900,1)
    add(blip(1100+1400*p,0.035,0.18+0.12*p),fr)
    fr+=1/FPS
# whoosh noise following speed
tt=np.arange(len(A))/SR
sp=np.array([speed_at(x) for x in np.arange(0,T_END+1,1/200)])
spi=np.interp(tt,np.arange(len(sp))/200,sp)/900
noise=rng.normal(0,1,len(A)).astype(np.float32)
# crude lowpass whose cutoff rises: blend of two smoothed versions
def smooth(x,k): 
    c=np.cumsum(np.insert(x,0,0)); return (c[k:]-c[:-k])/k
lo=np.pad(smooth(noise,40),(0,39)); hi=np.pad(smooth(noise,6),(0,5))
A+=(0.22*spi*(lo*(1-spi)+hi*spi)).astype(np.float32)
# riser before hit
d=t_hit-t_one; n=int(d*SR); r=np.linspace(0,1,n)
add((0.35*r**3*np.pad(smooth(rng.normal(0,1,n+8).astype(np.float32),8),(0,0))[:n]),t_one)
# 땅 hit
n=int(5*SR); x=np.arange(n)/SR
f=55+90*np.exp(-x*18); ph=2*np.pi*np.cumsum(f)/SR
boom=0.9*np.sin(ph)*np.exp(-x*1.6)
bell=sum(a*np.sin(2*np.pi*fq*x)*np.exp(-x*dc) for fq,a,dc in [(392,0.22,0.9),(784,0.12,1.3),(1180,0.08,1.8),(1568,0.06,2.4),(2350,0.04,3.5)])
crack=0.6*rng.normal(0,1,n)*np.exp(-x*30)
hit=(boom+bell+crack)
# simple reverb
ir_n=int(2.5*SR); ir=rng.normal(0,1,ir_n)*np.exp(-np.arange(ir_n)/SR*2.2)*0.02; ir[0]=1
rev=np.fft.irfft(np.fft.rfft(hit,n+ir_n)*np.fft.rfft(ir,n+ir_n))[:n]
add(rev.astype(np.float32),t_hit)
A=np.tanh(A*1.1)/np.tanh(1.1)*0.9
A=A[:int(T_END*SR)]
with wave.open(OUT+".wav","wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(A,-1,1)*32767).astype(np.int16).tobytes())
ff=subprocess.Popen(["ffmpeg","-y","-loglevel","error","-f","rawvideo","-pix_fmt","gray","-s",f"{W}x{H}","-r",str(FPS),"-i","-",
                     "-i",OUT+".wav","-c:v","libx264","-preset","slow","-crf","16","-pix_fmt","yuv420p","-c:a","aac","-b:a","192k",
                     "-shortest","-movflags","+faststart",OUT],stdin=subprocess.PIPE)


SUB=8
for fi in range(N):
    tt=fi/FPS
    frame=np.zeros((H,W),np.float32)
    if tt<t_cut:
        if tt<t_in: lay=None
        else:
            sp=speed_at(tt)
            if sp>40:  # motion blur: average sub-samples
                acc=np.zeros((H,W),np.float32)
                p=min(sp/900,1)
                for k in range(SUB):
                    ts=tt+k/(FPS*SUB)
                    acc+=digits_layer(f"{year_at(ts):04d}",dy=int(rng.normal(0,6*p)))
                lay=acc/SUB
                lay=np.clip(lay*(1+0.6*p),0,1)
                # glitch slices
                if rng.random()<0.35*p:
                    for _ in range(rng.integers(1,4)):
                        y0=rng.integers(TOP,TOP+240); h=rng.integers(6,30)
                        lay[y0:y0+h]=np.roll(lay[y0:y0+h],int(rng.normal(0,60*p)),axis=1)
            else:
                lay=digits_layer(f"{year_at(tt):04d}")
            # fade in 2026 with projector flicker
            k=min((tt-t_in)/0.5,1)
            fl=1.0 if tt>1.4 else (0.75+0.25*rng.random())
            # small punch on each step change in slow phases
            last=max([et for et,ey in events if et<=tt],default=0)
            pulse=1+0.25*math.exp(-(tt-last)*20) if not (tB0<=tt<tB1) else 1
            lay=lay*k*fl
            if pulse>1.01:
                lay=np.clip(lay*pulse,0,1)
            # 0001 holds then gently breathes
            if tt>=t_one:
                lay=lay*(0.92+0.08*math.cos((tt-t_one)*6))
            frame=lay
        frame=grain(frame,0.12)
    elif tt<t_hit:
        frame[:]=0
    else:
        u=tt-t_hit
        if u<1/FPS*1.5:
            frame[:]=0.85     # flash
        else:
            s=1+0.10*math.exp(-u*8)
            lay=scale_about_center(FINAL_A,s)
            g=scale_about_center(GLOW,s)
            shake=int(16*math.exp(-u*7)*math.sin(u*60))
            lay=np.roll(lay,shake,axis=1); g=np.roll(g,shake,axis=1)
            glow_amt=0.22+1.2*math.exp(-u*3)+0.05*math.sin(u*2.2)
            # 빛이 글자를 훑고 지나가는 스윕 (1.2초 후, 이후 3초마다)
            sweep=np.zeros((1,W),np.float32)
            v=(u-1.2)%3.0
            if u>1.2 and v<1.0:
                cx=-300+(W+600)*(v/1.0)
                xs=np.arange(W)[None,:]
                sweep=0.9*np.exp(-((xs-cx)/90.0)**2)
            frame=lay*(1+sweep)*0.92+g*glow_amt*(1+sweep)+GLOW2*0.35*math.exp(-u*2)
            frame=frame+FLARE*(1-np.clip(lay,0,1))*1.3*math.exp(-u*2.2)
            frame=grain(frame,0.08)
    out=(np.clip(frame,0,1)*255).astype(np.uint8)
    ff.stdin.write(out.tobytes())
ff.stdin.close(); ff.wait()
print("T_END",T_END,"t_one",t_one,"t_hit",t_hit)
