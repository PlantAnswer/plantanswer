// Orthographic software rasterizer. A shared depth buffer is used for skin,
// markings, and picking so the anatomy also works in WebViews without WebGL.
class Sculpture{
 constructor(canvas,buffer,tex){
  this.canvas=canvas;
  this.ctx=canvas.getContext('2d',{alpha:true});
  const [n,f]=new Uint32Array(buffer,0,2);
  this.n=n;
  this.coords=Float32Array.from(new Int16Array(buffer,8,n*3),q=>q/1600);
  this.normals=new Int8Array(buffer,8+6*n,n*4);
  this.faces=new Uint16Array(buffer,8+10*n,3*f);
  // The seam coordinates belong to triangle corners, not to shared vertices.
  this.tex=tex;
  this.uv=Float32Array.from(new Uint16Array(buffer,8+10*n+6*f,6*f),k=>k/16);
  this.proj=new Float32Array(6*n);
  this.palette=new Uint32Array(256*256*16);
  this.makePalette();
 }
 makePalette(){
  // Warm cast, cool reflected light, golden side light. A small diffuse
  // contribution from the back keeps the edge readable against the paper.
  const colors=[[57,57,48],[104,99,82],[160,144,117],[202,181,149],[226,207,177],[244,230,203],[255,250,232]];
  const clip=v=>Math.max(0,Math.min(1,v));
  for(let v=0;v<256;v++)for(let u=0;u<256;u++){
   const x=(u-127.5)/127.5,y=(v-127.5)/127.5,z=Math.sqrt(Math.max(0,1-x*x-y*y));
   const nl= -.54*x+.684*y+.483*z, reflected=(.88*x+.1*y-.05*z);
   const rim=Math.pow(1-z,2.8);
   const fill=Math.max(0,reflected)*(.56+y*.19);
   const gloss=Math.pow(Math.max(0,-.325*x+.458*y+.827*z),25);
   const value=.398+.462*nl+.14*Math.sqrt(Math.max(.01,nl+.05))+.19*fill+gloss*.099+rim*.31;
   for(let o=0;o<16;o++){
    const occ=o/15;
    const k=(Math.min(.99999,Math.max(0,value-.56*occ)))*6;
    const a=Math.floor(k),frac=k-a,L=colors[a],H=colors[a+1];
    const r=(L[0]+(H[0]-L[0])*frac-2*fill)|0;
    const g=(L[1]+(H[1]-L[1])*frac+3*fill)|0;
    const b=(L[2]+(H[2]-L[2])*frac+12*fill)|0;
    this.palette[(o<<16)+(v<<8)+u]=(255<<24)|(b<<16)|(g<<8)|r;
   }
  }
 }
 setSize(width,height,ratio){
  this.ratio=ratio;
  const w=this.w=Math.round(width*ratio),h=this.h=Math.round(height*ratio);
  this.canvas.width=w;this.canvas.height=h;
  this.depth=new Float32Array(w*h);
  this.im=this.ctx.createImageData(w,h);this.rgba=new Uint32Array(this.im.data.buffer);
 }
 pose(yaw,pitch,s,x,y,origin){
  const t=Math.PI/180, a=yaw*t,b=pitch*t;
  this.c=Math.cos(a);this.u=Math.sin(a);this.cb=Math.cos(b);this.sb=Math.sin(b);
  this.s=s;this.ox=x;this.oy=y;this.o=origin;
 }
 // Position and visibility of a landmark after the current rotation.
 at(p,side=1){
  const {o,c,u,cb,sb,s,ox,oy}=this;
  const x=side*p[0]-o[0],y=p[1]-o[1],z=p[2]-o[2],d=u*x+c*z;
  let qx=ox+s*(c*x-u*z),qy=oy-s*(cb*y-sb*d),qz=cb*d+sb*y;
  const face=p.length<6?1:(u*p[3]*side+c*p[5])*cb+sb*p[4];
  const ax=Math.floor(qx*this.ratio),ay=Math.floor(qy*this.ratio);
  const outer=ax<0||ax>=this.w||ay<0||ay>=this.h;
  const dd=outer?-99:this.depth[ay*this.w+ax];
  const front=face>-.23&&qz>dd-.025-1.35/this.s&&(!this.nearFoot||qz> -1.26);
  return {x:qx,y:qy,z:qz,on:front,face,side,outer};
 }
 render(){
  const {o,c,u,cb,sb,proj:V,coords:vertices,normals:A,faces:F,n,w,h,palette,rgba:pix,depth:D,ratio,tex,uv}=this;
  const s=ratio*this.s,ox=this.ox*ratio-.5,oy=this.oy*ratio-.5;
  D.fill(-60);pix.fill(0);
  let minx=w,miny=h,maxx=0,maxy=0;
  for(let i=0,ii=0,j=0,k=0;i<n;i++,ii+=6,j+=3,k+=4){
    const x=vertices[j]-o[0],y=vertices[j+1]-o[1],z=vertices[j+2]-o[2],d=u*x+c*z;
    const px=ox+s*(c*x-u*z),py=oy-s*(cb*y-sb*d);
    V[ii]=px;V[ii+1]=py;V[ii+2]=cb*d+sb*y;
    V[ii+3]=127.5+(c*A[k]-u*A[k+2]);
    V[ii+4]=127.5+(cb*A[k+1]-sb*(u*A[k]+c*A[k+2]));
    V[ii+5]=A[k+3]*.119+.48;
    if(px<minx)minx=px;if(px>maxx)maxx=px;if(py<miny)miny=py;if(py>maxy)maxy=py;
  }
  for(let i=0;i<F.length;i+=3){
    const a=F[i]*6,b=F[i+1]*6,c0=F[i+2]*6;
    const X=V[a],Y=V[a+1],x1=V[b],y1=V[b+1],x2=V[c0],y2=V[c0+1];
    const bx=x1-X,by=y1-Y,cx=x2-X,cy=y2-Y,den=bx*cy-by*cx;
    if(den>-.00001)continue;
    const l=Math.max(0,Math.ceil(Math.min(X,x1,x2))),r=Math.min(w-1,Math.floor(Math.max(X,x1,x2)));
    const t=Math.max(0,Math.ceil(Math.min(Y,y1,y2))),bt=Math.min(h-1,Math.floor(Math.max(Y,y1,y2)));
    if(l>r||t>bt)continue;
    const dx1=cy/den,dx2=-by/den,dy1=-cx/den,dy2=bx/den,z0=V[a+2],z1=V[b+2]-z0,z2=V[c0+2]-z0;
    const u0=V[a+3],u1=V[b+3]-u0,u2=V[c0+3]-u0,v0=V[a+4],v1=V[b+4]-v0,v2=V[c0+4]-v0,g0=V[a+5],g1=V[b+5]-g0,g2=V[c0+5]-g0;
    const iuv=i*2,tu=uv[iuv],tv=uv[iuv+1],du=uv[iuv+2]-tu,dv=uv[iuv+3]-tv,eu=uv[iuv+4]-tu,ev=uv[iuv+5]-tv;
    for(let yy=t;yy<=bt;yy++){
     let p=(l-X)*dx1+(yy-Y)*dy1,q=(l-X)*dx2+(yy-Y)*dy2,off=yy*w+l;
     for(let xx=l;xx<=r;xx++,off++,p+=dx1,q+=dx2){
      if(p<-.000012||q<-.000012||p+q>1.000012)continue;
      const z=z0+p*z1+q*z2;
      if(z<D[off])continue;
      D[off]=z;
      const g=(g0+g1*p+g2*q)|0;
      const light=palette[(g<<16)|(((v0+v1*p+v2*q)|0)<<8)|((u0+u1*p+u2*q)|0)]&255;
      const U=tu+du*p+eu*q,T=tv+dv*p+ev*q;
      const ix=U|0,iy=T|0,j=(iy<<11)+ix;
      // Preserve the character's pencil linework across UV seams when magnified.
      const c00=tex[j],c01=tex[j+1],c10=tex[j+2048],c11=tex[j+2049];
      const f=U-ix,k=T-iy;
      const tone=.64+.00165*light;
      const s00=(1-f)*(1-k)*tone,s01=f*(1-k)*tone,s10=(1-f)*k*tone,s11=f*k*tone;
      const R=Math.min(255,(c00&255)*s00+(c01&255)*s01+(c10&255)*s10+(c11&255)*s11+1);
      const G=Math.min(255,((c00>>>8)&255)*s00+((c01>>>8)&255)*s01+((c10>>>8)&255)*s10+((c11>>>8)&255)*s11+1);
      const B=Math.min(255,((c00>>>16)&255)*s00+((c01>>>16)&255)*s01+((c10>>>16)&255)*s10+((c11>>>16)&255)*s11+1);
      pix[off]=0xff000000|(B<<16)|(G<<8)|R;
     }
    }
  }
  // Thin contours at the outer edges of the cast and overlapping limbs.
  const left=Math.max(1,Math.floor(minx)),right=Math.min(w-2,Math.ceil(maxx));
  const first=Math.max(1,Math.floor(miny)),last=Math.min(h-2,Math.ceil(maxy));
  const gap=Math.max(.095,6/s);
  for(let y=first;y<=last;y++){
   for(let j=y*w+left,end=y*w+right;j<=end;j++){
    const z=D[j];if(z===-60)continue;
    if(this.nearFoot&&z< -1.2){pix[j]=(pix[j]&0xffffff)|(Math.floor(Math.max(0,2.25+z)*242)<<24);continue}
    if(z-D[j-1]>gap||z-D[j+1]>gap||z-D[j+w]>gap||z-D[j-w]>gap){
     let col=pix[j];pix[j]=0xff000000|(((col&0xfefefe)>>>1)+0x1e252d);
    }
   }
  }
  this.ctx.putImageData(this.im,0,0);
 }
}

