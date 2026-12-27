// One static layer of ink loss, paper fibres and scuffs. The logo file stays original.
function printWear(){
 const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d');
 const scale=Math.min(2,devicePixelRatio,1900/innerWidth);
 const w=canvas.width=innerWidth*scale,h=canvas.height=innerHeight*scale;
 const img=ctx.createImageData(w,h),pixels=img.data;
 let seed=6729;
 const rand=()=> (seed=seed*16807%2147483647)/2147483647;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=4*(y*w+x),edge=Math.max(Math.abs(2*x/w-1),Math.abs(2*y/h-1))**10;
  const light=rand()<.48;
  pixels[i]=light?246:10;pixels[i+1]=light?213:8;pixels[i+2]=light?155:4;
  pixels[i+3]=rand()**3*(light?19+edge*42:65);
 }
 ctx.putImageData(img,0,0);
 for(let i=0;i<w*h/190;i++){
  const x=rand()*w,y=rand()*h,r=scale*(.25+rand()**6*1.4);
  const edge=Math.min(x,w-x,y,h-y)/Math.min(w,h);
  ctx.fillStyle=rand()<.64?'#100a04':'#f6deb3';
  for(let j=0;j<7;j++){
   ctx.globalAlpha=rand()*(edge<.035?.75:.43);
   ctx.fillRect(x+rand()*r*4,y+rand()*r*2,r*rand(),r*rand());
  }
 }
 for(let i=0;i<230;i++){
  const x=rand()*w,y=rand()*h;
  ctx.strokeStyle='#e7c89a';ctx.globalAlpha=.04+rand()*.16;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(rand()-.5)*95*scale,y+rand()**5*74*scale);ctx.stroke()
 }
 canvas.toBlob(blob=>{if(!blob)return;const url=URL.createObjectURL(blob); document.documentElement.style.setProperty('--wear','url('+url+')'); if(previous)URL.revokeObjectURL(previous);previous=url})
}
let previous;printWear();
let resizeTimer;
window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(printWear,250)})
