// Proba: svjetlo prazne pravougaone sobe računa se u JS-u (radiosity), pa se poredi sa Blenderom.
import fs from 'fs'
const U='C:/Users/Vladan/Desktop/projekti/kuhinje-po-mjeri/specs/001-sajt/dizajn/prototip/web/uzivo/'
const S={x0:-1.3,x1:4.22,z1:7.2,h:2.62}, W={z0:.55,z1:4.95,y0:.055,y1:2.425,deb:.3}
const RHO={zid:[.735,.715,.68],plafon:[.8,.79,.77],pod:(process.argv[2]||'.42,.31,.21').split(',').map(Number)}
const sun={d:[1,-.46,-.52],E:[6.4,6.4*.86,6.4*.70]}; {const l=Math.hypot(...sun.d); sun.d=sun.d.map(v=>v/l)}
const sipka=z=>{const w=(W.z1-W.z0)/3; for(let i=0;i<4;i++){const c=W.z0+i*w; if(Math.abs(z-c)<(i%3?.04:.055))return true} return false}
// nebo: tri osnovna dijela, linearno
const nebo=[(x,y,z)=>y>0?1:0,(x,y,z)=>y>0?y:0,(x,y,z)=>y<=0?1:0]
const NZ=26,NY=14,pro=[]; for(let i=0;i<NZ;i++)for(let j=0;j<NY;j++){const z=W.z0+(i+.5)/NZ*(W.z1-W.z0),y=W.y0+(j+.5)/NY*(W.y1-W.y0); pro.push([z,y,sipka(z)?0:1])}
const dA=(W.z1-W.z0)*(W.y1-W.y0)/pro.length, STAKLO=.92
function saNeba(p,n,izl){ izl.fill(0); for(const [z,y,v] of pro){ if(!v)continue; const dx=S.x0-p[0],dy=y-p[1],dz=z-p[2],r2=dx*dx+dy*dy+dz*dz,r=Math.sqrt(r2),c=(dx*n[0]+dy*n[1]+dz*n[2])/r; if(c<=0||dx>=0)continue
  const k=W.deb/-dx, yo=y+dy*k, zo=z+dz*k; if(yo<0||yo>2.48||zo<W.z0||zo>W.z1)continue
  const g=c*(-dx/r)*dA/r2*STAKLO; for(let q=0;q<3;q++)izl[q]+=g*nebo[q](dx/r,dy/r,dz/r) } }
const osun=(p,sun)=>{const t=(p[0]-S.x0)/sun.d[0]; if(t<=0)return 0; const y=p[1]-sun.d[1]*t,z=p[2]-sun.d[2]*t; const t2=t+.17/sun.d[0],z2=p[2]-sun.d[2]*t2,y2=p[1]-sun.d[1]*t2; return y>0&&y<2.48&&z>W.z0&&z<W.z1&&y2>W.y0&&y2<W.y1&&z2>W.z0&&!sipka(z2)?1:0}
const osuncano=p=>osun(p,sun)
// polja
const t0=performance.now(), P=[]
function lice(o,a,b,na,nb,n,rho,rupa){ const A=Math.hypot(...a)*Math.hypot(...b)/na/nb; for(let i=0;i<na;i++)for(let j=0;j<nb;j++){ let s=0,h=0; for(let k=0;k<16;k++){const u=(i+((k%4)+.5)/4)/na,v=(j+((k>>2)+.5)/4)/nb,p=[0,1,2].map(q=>o[q]+a[q]*u+b[q]*v); if(rupa&&p[2]>W.z0&&p[2]<W.z1&&p[1]<2.48)h++; else s+=osuncano(p)} const c=[0,1,2].map(q=>o[q]+a[q]*(i+.5)/na+b[q]*(j+.5)/nb); P.push({c,n,A,rho:rho.map(v=>v*(1-h/16)),s:s/16*Math.max(0,-(sun.d[0]*n[0]+sun.d[1]*n[1]+sun.d[2]*n[2]))}) } }
const w=S.x1-S.x0,{h,z1}=S,Z=RHO.zid
lice([S.x0,0,0],[w,0,0],[0,0,z1],12,16,[0,1,0],RHO.pod); lice([S.x0,h,0],[w,0,0],[0,0,z1],12,16,[0,-1,0],RHO.plafon)
lice([S.x0,0,0],[w,0,0],[0,h,0],12,7,[0,0,1],Z); lice([S.x0,0,z1],[w,0,0],[0,h,0],12,7,[0,0,-1],Z); lice([S.x1,0,0],[0,0,z1],[0,h,0],16,7,[-1,0,0],Z); lice([S.x0,0,0],[0,0,z1],[0,h,0],16,7,[1,0,0],Z,true)
const N=P.length,F=new Float32Array(N*N)
for(let i=0;i<N;i++)for(let j=0;j<i;j++){const a=P[i],b=P[j],d=[b.c[0]-a.c[0],b.c[1]-a.c[1],b.c[2]-a.c[2]],r2=d[0]**2+d[1]**2+d[2]**2,ca=d[0]*a.n[0]+d[1]*a.n[1]+d[2]*a.n[2],cb=-(d[0]*b.n[0]+d[1]*b.n[1]+d[2]*b.n[2]); if(ca<=0||cb<=0)continue; const g=ca*cb/r2/(Math.PI*r2+Math.min(a.A,b.A)); F[i*N+j]=g*b.A;F[j*N+i]=g*a.A}
for(let i=0;i<N;i++){let s=0;for(let j=0;j<N;j++)s+=F[i*N+j]; if(s>0)for(let j=0;j<N;j++)F[i*N+j]/=s} // zatvorena soba: zbir je 1
// izvori: 3 dijela neba (bijelo) i sunce; svaki kroz RGB odbijanja
const E0=[0,1,2,3].map(()=>new Float32Array(N)),iz=[0,0,0]; P.forEach((p,i)=>{saNeba(p.c,p.n,iz); for(let q=0;q<3;q++)E0[q][i]=iz[q]; E0[3][i]=p.s})
const B=[]; for(let q=0;q<4;q++)for(let c=0;c<3;c++){let b=new Float32Array(N); for(let k=0;k<7;k++){const m=new Float32Array(N); for(let i=0;i<N;i++){let s=E0[q][i]; const o=i*N; for(let j=0;j<N;j++)s+=F[o+j]*b[j]; m[i]=s*P[i].rho[c]} b=m} B.push(b)}
const t1=performance.now()
function primi(p,n){ const o=new Float64Array(12); saNeba(p,n,iz); for(let q=0;q<3;q++)for(let c=0;c<3;c++)o[q*3+c]=iz[q]; for(let j=0;j<N;j++){const b=P[j],dx=b.c[0]-p[0],dy=b.c[1]-p[1],dz=b.c[2]-p[2],r2=dx*dx+dy*dy+dz*dz,ca=dx*n[0]+dy*n[1]+dz*n[2],cb=-(dx*b.n[0]+dy*b.n[1]+dz*b.n[2]); if(ca<=0||cb<=0)continue; const g=ca*cb/r2/(Math.PI*r2+b.A)*b.A; for(let k=0;k<12;k++)o[k]+=g*B[k][j]} return o }
const RAV={front:[86,50,(u,v)=>[-.05+4.3*u,2.5*v,.6],[0,0,1]],gore:[86,50,(u,v)=>[-.05+4.3*u,2.5*v,.375],[0,0,1]],zid:[86,50,(u,v)=>[-.05+4.3*u,2.5*v,.013],[0,0,1]],ploca:[86,56,(u,v)=>[-.05+4.3*u,.92,2.8*(1-v)],[0,1,0]],pod:[86,112,(u,v)=>[-1.3+5.52*u,.003,7.2*(1-v)],[0,1,0]]}
const red=[]; let br=0
for(const [ime,[a,b,f,n]] of Object.entries(RAV)){ const d=new Float16Array(fs.readFileSync(U+`sv-${ime}.bin`).buffer.slice(0)); for(let j=3;j<b-2;j+=4)for(let i=3;i<a-2;i+=4){ const p=f((i+.5)/a,(j+.5)/b),k=(j*a+i)*3; red.push({ime,p,o:primi(p,n),m:[d[k],d[k+1],d[k+2]].map(v=>v*6.2832)}); br++ } }
const t2=performance.now()

// drugo, mekše sunce iz slike neba: traži se smjer
const meko=(p,n,d)=>{let s=0;for(const [a,b] of [[0,0],[.06,0],[-.06,0],[0,.06],[0,-.06]]){const v=[d[0],d[1]+a,d[2]+b],l=Math.hypot(...v),u=v.map(q=>q/l),c=-(u[0]*n[0]+u[1]*n[1]+u[2]*n[2]);if(c>0&&osun(p,{d:u}))s+=c/5}return s}
const NOR={front:[0,0,1],gore:[0,0,1],zid:[0,0,1],ploca:[0,1,0],pod:[0,1,0]}
function racun(d,puno){ const e0=new Float32Array(N); P.forEach((p,i)=>{let s=0;for(let k=0;k<4;k++){const u=((k&1)-.5)*.25,v=((k>>1)-.5)*.25;s+=meko([p.c[0]+u*(p.n[0]?0:1),p.c[1]+v*(p.n[1]?0:1),p.c[2]+(p.n[1]?v:u)*(p.n[2]?0:1)],p.n,d)/4}e0[i]=s})
  const G=[];for(let c=0;c<3;c++){let b=new Float32Array(N);for(let k=0;k<6;k++){const m=new Float32Array(N);for(let i=0;i<N;i++){let s=e0[i];const o=i*N;for(let j=0;j<N;j++)s+=F[o+j]*b[j];m[i]=s*P[i].rho[c]}b=m}G.push(b)}
  const R=red.filter((_,i)=>puno||i%5===0).map(r=>{const n=NOR[r.ime],o=[0,0,0].map(()=>meko(r.p,n,d));for(let j=0;j<N;j++){const b=P[j],dx=b.c[0]-r.p[0],dy=b.c[1]-r.p[1],dz=b.c[2]-r.p[2],r2=dx*dx+dy*dy+dz*dz,ca=dx*n[0]+dy*n[1]+dz*n[2],cb=-(dx*b.n[0]+dy*b.n[1]+dz*b.n[2]);if(ca<=0||cb<=0)continue;const g=ca*cb/r2/(Math.PI*r2+b.A)*b.A;for(let c=0;c<3;c++)o[c]+=g*G[c][j]}return{...r,s2:o}})
  const fit=[];let gr=0;for(let c=0;c<3;c++){const q=r=>[r.o[c],r.o[3+c],r.o[6+c],r.s2[c]],M=[0,1,2,3].map(()=>[0,0,0,0,0]);for(const r of R){const v=q(r),y=r.m[c]-r.o[9+c]*sun.E[c],t=1/Math.max(r.m[c],.05)**2;for(let i=0;i<4;i++){for(let j=0;j<4;j++)M[i][j]+=t*v[i]*v[j];M[i][4]+=t*v[i]*y}}for(let i=0;i<4;i++)M[i][i]*=1.0001;for(let i=0;i<4;i++){const d=M[i][i]||1;for(let j=i;j<5;j++)M[i][j]/=d;for(let k=0;k<4;k++)if(k!==i){const f=M[k][i];for(let j=i;j<5;j++)M[k][j]-=f*M[i][j]}}const f=M.map(r=>r[4]);fit.push(f);for(const r of R){const v=q(r),e=r.o[9+c]*sun.E[c]+v.reduce((s,x,i)=>s+x*f[i],0);r.e=r.e||[];r.e[c]=e;gr+=Math.min(1,Math.abs(e/r.m[c]-1))}}
  return{gr:gr/R.length/3,fit,R} }
let naj={gr:9};for(const b of [-.35,-.5,-.65,-.85])for(const c of [.6,.9,1.2,1.5,1.9]){const r=racun([1,b,c]);if(r.gr<naj.gr)naj={gr:r.gr,d:[1,b,c]}}
for(const b of [-.08,0,.08])for(const c of [-.15,0,.15]){const d=[1,naj.d[1]+b,naj.d[2]+c],r=racun(d);if(r.gr<naj.gr)naj={gr:r.gr,d}}
const K=racun(naj.d,true);console.log('polja',N,'| priprema',(t1-t0).toFixed(0)+' ms |',br,'tačaka',(t2-t1).toFixed(0)+' ms');console.log('smjer drugog sunca',naj.d,'jačine',K.fit.map(f=>f.map(v=>+v.toFixed(2))))
for(const ime of [...Object.keys(RAV),'sve']){const g=[],sv=[0,0];for(const r of K.R)if(ime==='sve'||r.ime===ime)for(let c=0;c<3;c++){g.push(Math.abs(r.e[c]/r.m[c]-1));sv[0]+=r.e[c];sv[1]+=r.m[c]}g.sort((a,b)=>a-b);console.log(ime.padEnd(6),'prosjek',(sv[0]/sv[1]).toFixed(3),'| srednje',(g[g.length>>1]*100).toFixed(1)+'%','| 90% do',(g[g.length*.9|0]*100).toFixed(1)+'%')}
