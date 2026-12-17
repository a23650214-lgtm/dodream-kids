import numpy as np, subprocess, sys, math, wave, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy import signal
W,H,FPS=1920,1080,30
FONT=os.environ.get("FONT",os.path.join(os.path.dirname(os.path.abspath(__file__)),"fonts","BebasNeue-Regular.ttf"))
OUT=sys.argv[1]; SR=48000
rng=np.random.default_rng(7)

# =================== timeline ===================
events=[]   # (time, year) 한 칸씩 넘어가는 순간
t_in=0.15; events.append((t_in,2026))
t=0.85
for y,d in [(2025,0.70),(2024,0.70)]:
    events.append((t,y)); t+=d
tB0=t; tB1=tB0+3.2; yB0,yB1=2023,10
def ease(u): return 4*u**3 if u<.5 else 1-(-2*u+2)**3/2
def yearB(tt):
    u=min(max((tt-tB0)/(tB1-tB0),0),1); return yB0+(yB1-yB0)*ease(u)
t=tB1
for y,d in zip(range(9,1,-1),[0.08,0.09,0.10,0.11,0.12,0.14,0.16,0.20]):
    events.append((t,y)); t+=d
t_one=t; events.append((t_one,1))
t_hit=t_one+0.5    # 땅
T_END=10.0
N=int(T_END*FPS)
STEP_T=[et for et,_ in events]

def year_at(tt):
    if tB0<=tt<tB1: return int(round(yearB(tt)))
    y=None
    for et,ey in events:
        if et<=tt: y=ey
    return y
def speed_at(tt):
    if tB0<=tt<tB1:
        h=1e-3; return abs(yearB(tt+h)-yearB(tt))/h
    return 0.0
VMAX=1.5*(yB0-yB1)/(tB1-tB0)
def last_step(tt):
    p=[et for et in STEP_T if et<=tt]; return p[-1] if p else None

# =================== audio (stereo) ===================
L=int((T_END+0.5)*SR)
A=np.zeros((2,L),np.float64)
def add(sig,at,gain=1.0):
    if sig.ndim==1: sig=np.stack([sig,sig])
    i=max(int(at*SR),0); j=min(L,i+sig.shape[1])
    if j>i: A[:,i:j]+=gain*sig[:,:j-i]
def filt(x,kind,fc,order=2):
    sos=signal.butter(order,fc,kind,fs=SR,output='sos'); return signal.sosfilt(sos,x)
def noise(n): return rng.normal(0,1,n)
def env_exp(n,rate): return np.exp(-np.arange(n)/SR*rate)
def reverb(x,secs=3.0,decay=2.0,wet=0.5,tone=5000):
    n=int(secs*SR); e=np.exp(-np.arange(n)/SR*decay)
    out=[]
    for ch in range(2):
        ir=filt(noise(n),'lowpass',tone)*e; ir/=np.sqrt((ir**2).sum())
        w=np.pad(signal.fftconvolve(x,ir),(0,1))[:len(x)+n]
        dry=np.pad(x,(0,n))
        out.append(dry*(1-wet*0.5)+w*wet*3)
    return np.array(out)

def impact(strength=1.0,sub_hz=40,ring=73):
    n=int(2.5*SR); x=np.arange(n)/SR
    f=sub_hz+110*np.exp(-x*22); ph=2*np.pi*np.cumsum(f)/SR
    sub=np.sin(ph)*np.exp(-x*2.2)
    body=filt(noise(n),'lowpass',350)*np.exp(-x*12)*2.5
    crack=filt(noise(n),'highpass',2500)*np.exp(-x*45)*0.35
    metal=sum(a*np.sin(2*np.pi*ring*k*x+rng.random()*6)*np.exp(-x*dc) for k,a,dc in
              [(1,0.35,2.0),(2.76,0.22,2.8),(5.40,0.14,3.6),(8.93,0.08,5.0),(13.3,0.04,7.0)])
    s=(sub*0.9+body*0.5+crack+metal*0.6)*strength
    return reverb(s,3.5,1.6,0.55,3500)

def braam(dur=3.0,f0=41.2):
    # 영화 예고편 스타일 금관 "브아암"
    n=int(dur*SR); x=np.arange(n)/SR
    s=np.zeros(n)
    for f in [f0,f0*1.005,f0*2,f0*2*0.997,f0*3.0]:
        s+=signal.sawtooth(2*np.pi*f*x+rng.random()*6)
    cut=200+2200*np.exp(-x*2.5)
    # time-varying lowpass by blocks
    out=np.zeros(n); blk=2048
    zi=None
    for i in range(0,n,blk):
        b,a=signal.butter(2,cut[i],'lowpass',fs=SR)
        seg,zi_=signal.lfilter(b,a,s[i:i+blk],zi=zi if zi is not None else signal.lfilter_zi(b,a)*s[i])
        zi=zi_; out[i:i+blk]=seg
    e=np.minimum(1,x/0.03)*np.exp(-x*1.1)
    return reverb(out*e*0.16,3.0,1.4,0.5,4000)

def tick(heavy=0.0,amp=1.0):
    # 기계식 시계 '틱' + 묵직한 '톡'
    n=int(0.25*SR); x=np.arange(n)/SR
    clk=filt(noise(n),'bandpass',[2200,6000])*np.exp(-x*220)
    res=(np.sin(2*np.pi*3150*x)*0.4+np.sin(2*np.pi*4730*x)*0.25)*np.exp(-x*90)
    tok=np.sin(2*np.pi*(95+60*np.exp(-x*40))*x)*np.exp(-x*25)*heavy*1.4
    return (clk*0.8+res+tok)*amp

def clock(tock=False,amp=1.0):
    # 벽시계 '똑'/'딱' : 나무 몸통 울림 + 짧은 금속 접점
    n=int(0.18*SR); x=np.arange(n)/SR
    f1,f2=(1650,3900) if not tock else (1250,3100)
    s=(np.sin(2*np.pi*f1*x)*np.exp(-x*140)*0.6+np.sin(2*np.pi*f2*x)*np.exp(-x*260)*0.3
       +np.sin(2*np.pi*(f1*0.48)*x)*np.exp(-x*70)*0.35
       +filt(noise(n),'bandpass',[1500,7000])*np.exp(-x*600)*0.5)
    return reverb(s*amp,0.8,5.0,0.25,7000)
def film_click(n_ms=30):
    n=int(n_ms/1000*SR); x=np.arange(n)/SR
    c=filt(noise(n),'bandpass',[800,5000])*np.exp(-x*300)
    c+=filt(noise(n),'bandpass',[150,600])*np.exp(-x*150)*0.6
    return c
def suck(dur):
    # 역재생 리버브 (빨려 들어가는 소리)
    n=int(dur*SR); src=np.zeros(int(0.05*SR)); src+=noise(len(src))*np.exp(-np.arange(len(src))/SR*60)
    r=reverb(src,dur+0.3,2.5,1.0,6000)[:, :n]
    r=r[:,::-1]*np.linspace(0,1,n)**2
    return r/np.abs(r).max()

def shepard(dur,up=True,base=55,oct_per_s=0.9):
    n=int(dur*SR); x=np.arange(n)/SR; s=np.zeros(n)
    for k in range(7):
        oc=(k+ (oct_per_s*x if up else -oct_per_s*x))%7
        f=base*2**oc
        amp=np.exp(-((oc-3.5)/1.4)**2)
        s+=amp*np.sin(2*np.pi*np.cumsum(f)/SR)
    return s

tt_a=np.arange(L)/SR
spd=np.array([speed_at(x) for x in np.arange(0,T_END+0.5,1/200)])
spd_a=np.interp(tt_a,np.arange(len(spd))/200,spd)/VMAX       # 0..1

def thump(amp=1.0,click=1.0):
    n=int(0.6*SR); x=np.arange(n)/SR
    f=62+70*np.exp(-x*35)
    body=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-x*7)*np.minimum(1,x*800)
    clk=filt(noise(n),'bandpass',[2500,6000])*np.exp(-x*160)*0.35*click
    knock=filt(noise(n),'lowpass',900)*np.exp(-x*40)*0.5
    return (body+clk+knock)*amp
def heartbeat(at,amp=1.0,gap=0.2):
    add(reverb(thump(amp),2.8,1.6,0.45,2500),at); add(reverb(thump(amp*0.75,0.5),2.8,1.6,0.45,2500),at+gap)

# 1) 70Hz 베이스 펄스: 처음부터 깔리고 점점 커짐, 0001 직후 뚝 끊김
n=int(t_hit*SR); x=np.arange(n)/SR
dr=signal.sawtooth(2*np.pi*36.7*x)+signal.sawtooth(2*np.pi*73.4*x)*0.8+signal.sawtooth(2*np.pi*73.9*x)*0.6
dr=filt(dr,'lowpass',220,4)
build=np.clip(x/0.4,0,1)*(0.45+0.55*np.clip((x-tB0)/(tB1-tB0),0,1))
duck=np.clip((t_one+0.12-x)/0.1,0,1)          # 0001 뒤엔 정적 → 땅
dr[:int(tB0*SR)]*=np.clip((np.arange(int(tB0*SR))/SR-(tB0-0.3))/0.3,0,1)   # 처음엔 둥둥만
add(dr*build*duck*0.18,0)

# 2) 2026 / 2025 / 2024: 둥-둥 + 시계 틱
for et,ey in events[:3]:
    heartbeat(et,1.0)

# 2.5) 긴장감: 시한폭탄 같은 틱 + 점점 올라가는 불협화음 현악 트레몰로
# 영사기 필름 소리: 2026에서 넘어가는 순간부터 돌기 시작 → 빨라짐 → 0001에서 멈춤
fs=tB0; tc=fs   # 숫자가 빨리 넘어가기 시작할 때부터
while tc<t_one+0.05:
    if tc<tB0: r=18+4*(tc-fs)/(tB0-fs)
    elif tc<tB1: r=20+42*min(speed_at(tc)/VMAX,1)**0.7
    else: r=max(20-(tc-tB1)*20,9)
    lvl=min((tc-fs)/0.15,1)*(0.55+0.35*min(speed_at(tc)/VMAX,1))
    add(film_click()*lvl*(0.8+0.4*rng.random()),tc+rng.normal(0,0.002))
    tc+=1/r
n=int((t_one+0.1-fs)*SR); x=np.arange(n)/SR
spf=np.interp(x+fs,tt_a[:len(spd_a)],spd_a)
motor=filt(signal.sawtooth(2*np.pi*np.cumsum(55+70*spf)/SR),'lowpass',400)*(0.10+0.10*spf)*np.minimum(1,x/0.15)
reel=filt(noise(n),'bandpass',[2000,7000])*(0.05+0.08*spf)*(0.7+0.3*np.sin(2*np.pi*7*x))
# 필름이 릴에서 펄럭이는 소리
flap=filt(noise(n),'bandpass',[300,2500])*(0.5+0.5*np.sign(np.sin(2*np.pi*np.cumsum(3+5*spf)/SR)))*(0.03+0.05*spf)
reel=reel+flap
add(motor+reel,fs)
n=int((t_one+0.25-t_in)*SR); x=np.arange(n)/SR; T=x[-1]
pr=np.clip((x+t_in-t_in)/(t_one-t_in),0,1)
bend=2**(pr**2*7/12)          # 끝으로 갈수록 반음 7개만큼 상승
strs=np.zeros(n)
for f0,a in [(220,1),(233.1,0.8),(329.6,0.6),(440,0.5),(466.2,0.45),(659.3,0.3)]:
    for det in (0.997,1.003):
        strs+=a*signal.sawtooth(2*np.pi*np.cumsum(f0*det*bend)/SR+rng.random()*6)
strs=filt(strs,'lowpass',3500,2)
trem=0.55+0.45*np.sin(2*np.pi*np.cumsum(9+9*pr)/SR)
strs*=trem*(0.06+0.94*pr**2.2)*0.05
# (현악 트레몰로 제거: 사이렌처럼 들림)

# 3) 시간 역행 구간: 시계 톱니가 점점 빨라져 굉음으로
dur=tB1-tB0+0.3
sh=shepard(dur,True,55,1.1)*np.sin(np.linspace(0,np.pi,int(dur*SR)))**0.7
# (상승음 제거: 사이렌처럼 들림)
hb=tB0
while hb<tB1:
    p=min(speed_at(hb)/VMAX,1)
    iv=0.42-0.28*p
    heartbeat(hb,0.55+0.25*p,gap=iv*0.42); hb+=iv
wn=noise(L)
wl=filt(wn,'lowpass',300); wh=filt(wn,'bandpass',[700,5000])
whoosh=(wl*(1-spd_a)+wh*spd_a)*spd_a**1.3
add(np.stack([whoosh*0.5,np.roll(whoosh,300)*0.5]),0)
# 휘몰아치는 바람 소리에 스테레오 흔들림
# 4) 0009..0002 감속: 무거운 톱니
for et,ey in events:
    if 2<=ey<=9:
        add(reverb(thump(0.8),1.0,4.0,0.25),et)
# 5) 0001 도착: 마지막 큰 심장박동 '쿵' → 모든 소리 뚝 (정적)
add(reverb(thump(1.4),0.6,6.0,0.15),t_one)
n=int((t_one+0.3-t_in)*SR); x=np.arange(n)/SR
pr=np.clip(x/(t_one-t_in),0,1)
pad=np.zeros(n)
for f0,a in [(73.42,1.0),(110.0,0.8),(146.83,0.7),(174.61,0.55),(220.0,0.45),(293.66,0.3)]:   # D minor
    for det in (0.996,1.0,1.004):
        pad+=a*signal.sawtooth(2*np.pi*f0*det*x+rng.random()*6)
out=np.zeros(n); blk=2048; zi=None
for i in range(0,n,blk):
    fc=350+1800*pr[i]**1.6
    b_,a_=signal.butter(2,fc,'lowpass',fs=SR)
    if zi is None: zi=signal.lfilter_zi(b_,a_)*0
    out[i:i+blk],zi=signal.lfilter(b_,a_,pad[i:i+blk],zi=zi)
pad=out*(0.08+0.92*pr**1.8)*0.05
add(reverb(pad,3.0,1.2,0.5,3000),t_in)
g0=t_one+0.20; g1=t_one+0.26
gate=np.clip((g1-tt_a)/(g1-g0),0,1)
A*=gate[None,:]*0.42   # 빌드업은 한 단계 낮춰서 팍!이 확 튀게
pre=0.16
add(suck(pre)*0.45,t_hit-pre)

# 6) 팍! — 날카로운 타격 + 묵직한 킥 + 짧은 금관 히트 + 넓은 잔향
n=int(4*SR); x=np.arange(n)/SR
crack=filt(noise(n),'highpass',1500)*np.exp(-x*28)*1.3
clap=sum(filt(noise(n),'bandpass',[900,4000])*np.exp(-np.maximum(x-d,0)*60)*(x>=d) for d in (0,0.008,0.017))*0.6
kick=np.tanh(3*np.sin(2*np.pi*np.cumsum(45+260*np.exp(-x*38))/SR)*np.exp(-x*4.5))*0.9
sub=np.sin(2*np.pi*np.cumsum(30+25*np.exp(-x*8))/SR)*np.exp(-x*1.3)*0.7
hitp=crack+clap+kick
hitL=reverb(hitp,2.6,2.4,0.35,9000)
add(hitL,t_hit,1.0); add(sub,t_hit)
n2=int(3.5*SR); x2=np.arange(n2)/SR
stab=np.zeros(n2)
for f0,a in [(36.71,0.9),(73.42,1.0),(110.0,0.8),(146.83,0.7),(174.61,0.6),(220.0,0.5),(293.66,0.4),(349.23,0.3),(440.0,0.25)]:
    for det in (0.995,1.0,1.005):
        stab+=a*signal.sawtooth(2*np.pi*f0*det*x2+rng.random()*6)
stab=filt(stab,'lowpass',2600,2)*np.minimum(1,x2/0.006)*(0.55*np.exp(-x2*5)+0.45*np.exp(-x2*0.9))*0.06
add(reverb(stab,4.0,1.1,0.5,5000),t_hit)

br=braam(2.8,36.7); add(br*np.exp(-np.arange(br.shape[1])/SR*0.8)[None,:]*2.2,t_hit)
# 꼬리: 낮은 여운이 홀드를 받쳐 줌
tail=filt(noise(n),'lowpass',120)*np.minimum(1,x/0.4)*np.exp(-x*0.9)*0.25
add(tail,t_hit)

# master: soft clip + normalize
A=A[:,:int(T_END*SR)]
A=A/np.abs(A).max()*1.6
A=np.tanh(A)/np.tanh(1.6)*0.93
with wave.open(OUT+".wav","wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(A.T,-1,1)*32767).astype(np.int16).tobytes())

# =================== video ===================
CF=ImageFont.truetype(FONT,300)
dw=max(CF.getbbox(str(d))[2]-CF.getbbox(str(d))[0] for d in range(10))
CELL=dw+18; TOP=40
bb0=CF.getbbox("0"); asc=bb0[1]; CAPH=bb0[3]-bb0[1]
NYC=TOP+CAPH//2           # 숫자 세로 중심
BH=TOP+CAPH+170           # 카운트다운이 쓰는 위쪽 띠 높이
def digits_band(s,dy=0):
    im=Image.new("L",(W,BH),0); d=ImageDraw.Draw(im)
    x0=(W-CELL*4)//2
    for i,c in enumerate(s):
        bb=CF.getbbox(c); w=bb[2]-bb[0]
        d.text((x0+i*CELL+(CELL-w)//2-bb[0], TOP-asc+dy), c, font=CF, fill=255)
    return im
def digits_layer(s,dy=0):
    im=Image.new("L",(W,H),0); d=ImageDraw.Draw(im)
    x0=(W-CELL*4)//2
    for i,c in enumerate(s):
        bb=CF.getbbox(c); w=bb[2]-bb[0]
        d.text((x0+i*CELL+(CELL-w)//2-bb[0], TOP-asc+dy), c, font=CF, fill=255)
    return np.asarray(im,dtype=np.float32)/255
def to_f(im): return np.asarray(im,dtype=np.float32)/255
def zoom_band(im,s):
    if abs(s-1)<1e-3: return im
    w,h=int(W*s),int(BH*s); im2=im.resize((w,h),Image.BICUBIC)
    cy=int(NYC*s); l=(w-W)//2; tp=cy-NYC
    return im2.crop((l,tp,l+W,tp+BH))

by=np.arange(BH)[:,None]-NYC; bx=np.arange(W)[None,:]-W/2
BFLARE=(np.exp(-(by/4.0)**2)*np.exp(-(bx/(W*0.42))**2)+0.3*np.exp(-(by/30.0)**2)*np.exp(-(bx/(W*0.25))**2)).astype(np.float32)

# final (한 줄, 지난번 그대로)
FY=int(H*0.45)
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
FINAL_A=to_f(FINAL)
GLOW=to_f(FINAL.filter(ImageFilter.GaussianBlur(28)))
GLOW2=to_f(FINAL.filter(ImageFilter.GaussianBlur(90)))
yy=np.arange(H)[:,None]-FY; xx=np.arange(W)[None,:]-W/2
FLARE=(np.exp(-(yy/5.0)**2)*np.exp(-(xx/(W*0.45))**2)+0.35*np.exp(-(yy/40.0)**2)*np.exp(-(xx/(W*0.3))**2)).astype(np.float32)
def scale_about_center(a,s):
    if abs(s-1)<1e-3: return a
    im=Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8))
    w,h=int(W*s),int(H*s); im=im.resize((w,h),Image.BICUBIC)
    l=(w-W)//2; tp=(h-H)//2
    return np.asarray(im.crop((l,tp,l+W,tp+H)),dtype=np.float32)/255
def grain(a,amt):
    h,w=a.shape
    n=rng.normal(0,1,(h//2+1,w//2)).astype(np.float32)
    n=np.repeat(np.repeat(n,2,0),2,1)[:h,:w]
    return a*(1+amt*n)

ff=subprocess.Popen(["ffmpeg","-y","-loglevel","error","-f","rawvideo","-pix_fmt","gray","-s",f"{W}x{H}","-r",str(FPS),"-i","-",
                     "-i",OUT+".wav","-c:v","libx264","-preset","slow","-crf","16","-pix_fmt","yuv420p","-c:a","aac","-b:a","256k",
                     "-shortest","-movflags","+faststart",OUT],stdin=subprocess.PIPE)
SUB=8
streaks=[]   # 시간 역행 중 지나가는 가로 빛줄기
for fi in range(N):
    tt=fi/FPS
    frame=np.zeros((H,W),np.float32)
    if tt<t_hit:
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
    else:
        u=tt-t_hit
        if u<1/FPS*0.9:
            frame[:]=1.0
        else:
            s=1+0.32*math.exp(-u*16)+0.035*min(u/2.7,1)   # 쾅 박히고 → 천천히 밀고 들어감
            lay=scale_about_center(FINAL_A,s)
            g=scale_about_center(GLOW,s)
            shake=int(34*math.exp(-u*8)*math.sin(u*70))
            lay=np.roll(lay,shake,axis=1); g=np.roll(g,shake,axis=1)
            glow_amt=0.25+2.0*math.exp(-u*4)+0.06*math.sin(u*2.2)
            sweep=np.zeros((1,W),np.float32)
            v=(u-1.2)%3.0
            if u>1.2 and v<1.0:
                cx=-300+(W+600)*(v/1.0)
                xs=np.arange(W)[None,:]
                sweep=0.9*np.exp(-((xs-cx)/90.0)**2)
            frame=lay*(1+sweep)*0.92+g*glow_amt*(1+sweep)+GLOW2*0.35*math.exp(-u*2)
            frame=frame+FLARE*(1-np.clip(lay,0,1))*(1.8*math.exp(-u*2.2)+0.0)
            frame=frame+0.55*math.exp(-u*10)   # 화면 전체 잔광
            frame=grain(frame,0.08)
    out=(np.clip(frame,0,1)*255).astype(np.uint8)
    ff.stdin.write(out.tobytes())
ff.stdin.close(); ff.wait()
os.remove(OUT+".wav")
print("T_END",T_END,"t_one",t_one,"t_hit",t_hit)
