import numpy as np, wave
sr=48000; bpm=120; beat=60/bpm; total=17.0
N=int(sr*total); out=np.zeros(N)
def n2f(n): return 440*2**((n-69)/12)
def add(sig,t,g=1.0):
    i=int(t*sr); j=min(N,i+len(sig))
    if i<N: out[i:j]+=g*sig[:j-i]
def glock(f,d=1.2):
    t=np.arange(int(sr*d))/sr
    return (np.sin(2*np.pi*f*t)+0.35*np.sin(2*np.pi*f*2.76*t)*np.exp(-t*9)+0.15*np.sin(2*np.pi*f*5.4*t)*np.exp(-t*18))*np.exp(-t*3.2)*np.minimum(1,t*400)
def pluck(f,d=0.9):
    L=int(sr/f); buf=np.random.uniform(-1,1,L); n=int(sr*d); y=np.zeros(n)
    for i in range(n):
        y[i]=buf[i%L]; buf[i%L]=0.5*(buf[i%L]+buf[(i+1)%L])*0.996
    return y*np.exp(-np.arange(n)/sr*2.5)
def bass(f,d=0.45):
    t=np.arange(int(sr*d))/sr
    return np.sin(2*np.pi*f*t)*np.exp(-t*5)*np.minimum(1,t*200)
def shaker(d=0.06):
    t=np.arange(int(sr*d))/sr
    return np.random.uniform(-1,1,len(t))*np.exp(-t*60)
np.random.seed(3)
# C F G C | Am F G C  (2 beats per chord -> each bar 4 beats has 2 chords)
chords=[[60,64,67],[65,69,72],[67,71,74],[60,64,67],[57,60,64],[65,69,72],[67,71,74],[60,64,67]]
roots=[48,53,55,48,45,53,55,48]
# melody motif (beat positions in 8th notes), repeats every 2 bars
mel=[(0,76),(1,79),(2,81),(3,79),(4,76),(6,72),(8,74),(9,76),(10,79),(11,76),(12,74),(14,72)]
mel2=[(0,76),(1,79),(2,81),(3,84),(4,81),(6,79),(8,76),(9,74),(10,72),(11,74),(12,72)]
bars=int(total/(4*beat))+1
for b in range(bars):
    t0=b*4*beat
    for h in range(2):
        ci=(b*2+h)%8; tc=t0+h*2*beat
        for k,s in enumerate([0,0.5,1.0,1.5]):  # strum pattern
            for m,nn in enumerate(chords[ci]): add(pluck(n2f(nn+12)),tc+s*beat+m*0.012,0.10 if k%2 else 0.16)
        add(bass(n2f(roots[ci])),tc,0.35); add(bass(n2f(roots[ci]+7)),tc+beat,0.25)
    m=mel if (b//2)%2==0 else mel2
    for pos,nn in m:
        if b%2==1: pos2=pos
        else: pos2=pos
        add(glock(n2f(nn)),t0+pos2*0.5*beat,0.22 if b%2==0 else 0.18)
    for e in range(8): add(shaker(),t0+e*0.5*beat,0.05 if e%2 else 0.08)
# fade in/out
fi=int(0.3*sr); out[:fi]*=np.linspace(0,1,fi)
fo=int(1.2*sr); out[-fo:]*=np.linspace(1,0,fo)
out/=np.abs(out).max()*1.1
st=np.stack([out,np.roll(out,int(0.012*sr))],1)
w=wave.open("bgm.wav","wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(sr); w.writeframes((st*32767).astype(np.int16).tobytes())
print("ok")
