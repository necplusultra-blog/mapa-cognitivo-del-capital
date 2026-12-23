// Agrega el ráster AIS de 0,005° (72006×33998, teselas de 128, int32) a 8192×4096: posiciones por píxel.
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>
#include <math.h>
#include <sys/mman.h>
#include <fcntl.h>
#include <sys/stat.h>
#define NX 72006
#define NY 33998
#define W 8192
#define H 4096
int main(int c,char**v){ int f=open(v[1],O_RDONLY); struct stat s; fstat(f,&s); uint8_t*m=mmap(0,s.st_size,PROT_READ,MAP_PRIVATE,f,0); madvise(m,s.st_size,MADV_SEQUENTIAL);
 uint64_t*off=(uint64_t*)(m+9816937794ULL); double*O=calloc((size_t)W*H,8); int tx=(NX+127)/128,ty=(NY+127)/128; double kx=W/360.,ky=H/180.; double tot=0; long neg=0;
 for(int j=0;j<ty;j++) for(int i=0;i<tx;i++){ uint64_t o; memcpy(&o,&off[j*tx+i],8); if(!o) continue; int32_t*p=(int32_t*)(m+o);
  for(int y=0;y<128;y++){ int Y=j*128+y; if(Y>=NY) break; double la0=85.0001479370+.0025-Y*.005,v0=(90-la0)*ky,v1=v0+.005*ky; int b=(int)v0; double fy=(int)v1>b?(b+1-v0)/(v1-v0):1;
   for(int x=0;x<128;x++){ int X=i*128+x; if(X>=NX) break; int32_t q; memcpy(&q,&p[y*128+x],4); if(q<=0){ if(q<0) neg++; continue; } double lo0=-180.0128112750-.0025+X*.005,u0=(lo0+180)*kx,u1=u0+.005*kx; int a=(int)floor(u0); double fx=(int)floor(u1)>a?(a+1-u0)/(u1-u0):1; tot+=q;
    int a0=(a+W)%W,a1=(a+1+W)%W; O[(size_t)b*W+a0]+=q*fx*fy; if(fx<1) O[(size_t)b*W+a1]+=q*(1-fx)*fy; if(fy<1&&b<H-1){ O[(size_t)(b+1)*W+a0]+=q*fx*(1-fy); if(fx<1) O[(size_t)(b+1)*W+a1]+=q*(1-fx)*(1-fy);} } } }
 float*F=malloc((size_t)W*H*4); for(size_t i=0;i<(size_t)W*H;i++) F[i]=O[i]; FILE*g=fopen(v[2],"wb"); fwrite(F,4,(size_t)W*H,g); fclose(g); printf("total %.4g negativos %ld\n",tot,neg); }
