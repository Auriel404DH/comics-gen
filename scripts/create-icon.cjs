const fs=require('node:fs');
const n=32,pixels=Buffer.alloc(n*n*4),mask=Buffer.alloc(n*4);
for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=((n-1-y)*n+x)*4;const inside=x>1&&x<30&&y>1&&y<30;const c=x>=9&&x<=23&&y>=8&&y<=24&&((x<=13)||(y<=12)||(y>=20))&&!(x>=21&&y>=13&&y<=19);const rgb=c?[25,36,19]:inside?[191,233,138]:[24,26,32];pixels[i]=rgb[2];pixels[i+1]=rgb[1];pixels[i+2]=rgb[0];pixels[i+3]=255;}
const dib=Buffer.alloc(40);dib.writeUInt32LE(40,0);dib.writeInt32LE(n,4);dib.writeInt32LE(n*2,8);dib.writeUInt16LE(1,12);dib.writeUInt16LE(32,14);dib.writeUInt32LE(pixels.length,20);
const head=Buffer.alloc(22);head.writeUInt16LE(1,2);head.writeUInt16LE(1,4);head[6]=n;head[7]=n;head.writeUInt16LE(1,10);head.writeUInt16LE(32,12);head.writeUInt32LE(dib.length+pixels.length+mask.length,14);head.writeUInt32LE(22,18);
fs.mkdirSync('resources',{recursive:true});fs.writeFileSync('resources/app.ico',Buffer.concat([head,dib,pixels,mask]));
