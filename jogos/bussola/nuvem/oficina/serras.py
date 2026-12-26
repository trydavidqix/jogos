"""Serras com erosao da chuva na placa de video. uso: python serras.py saida [lado] [gotas] """
import sys,time,torch,numpy as np
from pathlib import Path
S=Path(sys.argv[1]); S.mkdir(parents=True,exist_ok=True); N=int(sys.argv[2]) if len(sys.argv)>2 else 2048; VOLTAS=int(sys.argv[3]) if len(sys.argv)>3 else 60
dv='cuda' if torch.cuda.is_available() else 'cpu'; g=torch.Generator(dv)
def ruido(oit,f,ridge):
    h=torch.zeros(N,N,device=dv); a=1.; peso=torch.ones(N,N,device=dv)
    for _ in range(oit):
        k=max(2,int(f)); r=torch.rand(1,1,k+3,k+3,device=dv,generator=g)*2-1
        n=torch.nn.functional.interpolate(r,size=(int(N*(k+3)/k),)*2,mode='bicubic',align_corners=False)[0,0,:N,:N]
        if ridge: n=(1-n.abs())**2*peso; peso=(n*1.6).clamp(0,1)
        h+=n*a; a*=.47; f*=2.03
    return h
def lap(h):
    p=torch.nn.functional.pad(h[None,None],(1,1,1,1),mode='replicate')[0,0]; return p
for s in range(4):
    g.manual_seed(100+s); t=time.time(); h=ruido(8,4,True); h=(h-h.min())/(h.max()-h.min()); h=h**1.35*N*.20
    yy,xx=torch.meshgrid(torch.arange(N,device=dv,dtype=torch.float),torch.arange(N,device=dv,dtype=torch.float),indexing='ij')
    M=max(20000,N*N//14)
    for v in range(VOLTAS):
        x=torch.rand(M,device=dv,generator=g)*(N-3)+1; y=torch.rand(M,device=dv,generator=g)*(N-3)+1; dx=torch.zeros(M,device=dv); dy=dx.clone(); vel=torch.ones(M,device=dv); agua=vel.clone(); sed=dx.clone()
        for _ in range(48):
            i=x.long().clamp(0,N-2); j=y.long().clamp(0,N-2); u=x-i; w=y-j; H=h.view(-1); k=j*N+i
            a,b,c,d=H[k],H[k+1],H[k+N],H[k+N+1]
            gx=(b-a)*(1-w)+(d-c)*w; gy=(c-a)*(1-u)+(d-b)*u; z=a*(1-u)*(1-w)+b*u*(1-w)+c*(1-u)*w+d*u*w
            dx=dx*.08-gx*.92; dy=dy*.08-gy*.92; l=(dx*dx+dy*dy).sqrt().clamp_min(1e-6); dx/=l; dy/=l
            nx=(x+dx).clamp(1,N-3); ny=(y+dy).clamp(1,N-3); i2=nx.long(); j2=ny.long(); u2=nx-i2; w2=ny-j2; k2=j2*N+i2
            z2=H[k2]*(1-u2)*(1-w2)+H[k2+1]*u2*(1-w2)+H[k2+N]*(1-u2)*w2+H[k2+N+1]*u2*w2; dh=z2-z
            cap=(-dh).clamp_min(.01)*vel*agua*5.; pos=dh>0
            dep=torch.where(pos,torch.minimum(dh,sed),torch.where(sed>cap,(sed-cap)*.1,-torch.minimum((cap-sed)*.22,-dh)))*.35
            sed=(sed-dep).clamp_min(0)
            for kk,p in ((k,(1-u)*(1-w)),(k+1,u*(1-w)),(k+N,(1-u)*w),(k+N+1,u*w)): H.index_add_(0,kk,dep*p)
            vel=(vel*vel-dh*.6).clamp(0,36).sqrt(); agua=agua*.975; x,y=nx,ny
        if v%4==3:  # a encosta solta escorrega
            p=lap(h); m=(p[:-2,1:-1]+p[2:,1:-1]+p[1:-1,:-2]+p[1:-1,2:])/4; h=torch.lerp(h,m,((h-m).abs()>.35).float()*.5+.04)
    q=torch.nn.functional.avg_pool2d(h[None,None],N//512 if N>=512 else 1)[0,0]; q=(q-q.min())/(q.max()-q.min())
    np.save(S/f'serra_{s}.npy',(q*65535).cpu().numpy().astype(np.uint16)); print('SERRA',s,dv,round(time.time()-t,1),'s',flush=True)
