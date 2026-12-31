"use strict";
const pdfMime = "application/pdf";
const a4 = [595.28, 841.89];

async function copyPdfPages(output, source, indexes) {
 for (const page of await output.copyPages(source, indexes)) {
  page.node.delete(PDFLib.PDFName.of("AA"));
  page.node.delete(PDFLib.PDFName.of("Annots"));
  output.addPage(page);
 }
}

async function fitPdfPage(output, source) {
 const [w,h]=a4;
 const destination=output.addPage(a4);
 if(!source.node.Contents())return;
 const box=source.getCropBox();
 const turn=((source.getRotation().angle%360)+360)%360;
 const sw=turn===90||turn===270?box.height:box.width;
 const sh=turn===90||turn===270?box.width:box.height;
 const scale=Math.min(w/sw,h/sh);
 const x=(w-sw*scale)/2,y=(h-sh*scale)/2;
 const embedded=await output.embedPage(source,{left:box.x,bottom:box.y,right:box.x+box.width,top:box.y+box.height});
 const offsets={0:[0,0],90:[0,sh],180:[sw,sh],270:[sw,0]};
 const [dx,dy]=offsets[turn]||offsets[0];
 destination.drawPage(embedded,{x:x+dx*scale,y:y+dy*scale,xScale:scale,yScale:scale,rotate:PDFLib.degrees(-turn)});
}

async function appendImage(output,image,fixed) {
 const canvas=document.createElement("canvas");
 const [width,height]=decodedImageDimensions(image);
 canvas.width=width;canvas.height=height;
 try{
  canvas.getContext("2d").drawImage(image,0,0);
  const picture=await output.embedPng(await (await encode(canvas,"image/png")).arrayBuffer());
  const nativeScale=Math.min(.75,14400/Math.max(picture.width,picture.height));
  const [w,h]=fixed?a4:[picture.width*nativeScale,picture.height*nativeScale];
  const fit=picture.scale(Math.min(w/picture.width,h/picture.height));
  output.addPage([w,h]).drawImage(picture,{x:(w-fit.width)/2,y:(h-fit.height)/2,...fit});
 }finally{canvas.width=canvas.height=0;}
}

async function combineFiles(items,fixed) {
 const sections=items.map(item=>({
  item,
  indexes:item.doc?pageIndexes(item.mergeFrom+"-"+item.mergeTo,item.doc.getPageCount()).filter(i=>!item.skipFirst||i!==0):[]
 }));
 const pages=sections.reduce((total,{item,indexes})=>total+(item.image?1:indexes.length),0);
 if(pages>300)throw Error("pageLimit");
 if(!pages)throw Error("range");
 const output=await PDFLib.PDFDocument.create();
 for(const {item,indexes} of sections){
  if(item.image){await appendImage(output,item.image,fixed);continue;}
  if(fixed){for(const i of indexes)await fitPdfPage(output,item.doc.getPage(i));}
  else if(indexes.length)await copyPdfPages(output,item.doc,indexes);
 }
 return new Blob([await output.save()],{type:pdfMime});
}

async function pdfPart(doc,start,end) {
 const output=await PDFLib.PDFDocument.create();
 await copyPdfPages(output,doc,Array.from({length:end-start},(_,i)=>start+i));
 return new Blob([await output.save()],{type:pdfMime});
}

async function splitPdf(doc,mode,limit) {
 const parts=[], count=doc.getPageCount();
 for(let start=0;start<count;){
  if(parts.length>=60)throw Error("outputLimit");
  if(mode==="pages"){
   const end=Math.min(count,start+limit);
   parts.push(await pdfPart(doc,start,end));start=end;continue;
  }
  let best=await pdfPart(doc,start,start+1);
  if(best.size>=limit){const e=Error("pageTooBig");e.page=start+1;throw e;}
  let end=start+1,low=end+1,high=count;
  while(low<=high){
   const middle=Math.floor((low+high)/2);
   const candidate=await pdfPart(doc,start,middle);
   if(candidate.size<limit){best=candidate;end=middle;low=middle+1;}
   else high=middle-1;
  }
  parts.push(best);start=end;
 }
 return parts;
}

async function rasterPdf(item,indexes,format) {
 const engine=await (pdfRenderer ??= import("./pdf-preview.mjs"));
 engine.GlobalWorkerOptions.workerSrc=new URL("./pdf-preview.worker.mjs",location.href).href;
 const loading=engine.getDocument({data:await item.file.arrayBuffer(),isEvalSupported:false,useSystemFonts:true,useWasm:false,maxImageSize:16000000,stopAtErrors:true});
 const images=[];
 let totalBytes=0;
 try{
  const pdf=await loading.promise;
  for(const index of indexes){
   const page=await pdf.getPage(index+1), base=page.getViewport({scale:1});
   const viewport=page.getViewport({scale:Math.min(2,2400/Math.max(base.width,base.height))});
   const canvas=document.createElement("canvas");
   canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
   try{
    await page.render({canvasContext:canvas.getContext("2d"),viewport}).promise;
    const image=await encode(canvas,mimes[format]);
    totalBytes+=image.size;
    if(totalBytes>96*MB)throw Error("memory");
    images.push(image);
   }finally{canvas.width=canvas.height=0;page.cleanup();}
  }
  return images;
 }finally{await loading.destroy();}
}
