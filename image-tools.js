"use strict";

const imageActions = ["resize","compress","crop","orient"];
const imageCanvasLimit = 16777216;
const imageSettings = {
 resize:{mode:"pixels",width:1200,height:900,ratio:true,axis:"width",enlarge:false,fit:"contain",matte:"#f4f2ee"},
 compress:{mode:"quality",quality:75,kb:250,shrink:false,format:"original",matte:"#f4f2ee"},
 crop:{},orient:{angle:90,horizontal:false,vertical:false},
 jpg:{quality:85,matte:"#f4f2ee"},png:{},webp:{quality:85}
};

function imageSignature(bytes,text){
 const has=(signature,offset=0)=>signature.every((value,index)=>bytes[offset+index]===value);
 if(has([255,216,255]))return "jpg";
 if(has([137,80,78,71,13,10,26,10]))return "png";
 if(text.startsWith("RIFF")&&has([87,69,66,80],8))return "webp";
 if(text.startsWith("GIF87a")||text.startsWith("GIF89a"))return "gif";
 if(text.startsWith("BM"))return "bmp";
 if(has([73,73,42,0])||has([77,77,0,42]))return "tiff";
 if(bytes.length<16||String.fromCharCode(...bytes.slice(4,8))!=="ftyp")return "";
 const size=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength).getUint32(0);
 const brands=[String.fromCharCode(...bytes.slice(8,12))];
 for(let offset=16;offset+4<=Math.min(size,bytes.length);offset+=4){
  brands.push(String.fromCharCode(...bytes.slice(offset,offset+4)));
 }
 if(brands[0]==="avis")throw Error("animatedImage");
 if(brands.includes("avif"))return "avif";
 if(brands.some(brand=>["heic","heix","hevc","hevx","mif1","msf1"].includes(brand)))return "heic";
 return "";
}

async function decodeQueueImage(file,type){
 const extraTypes={gif:"image/gif",bmp:"image/bmp",avif:"image/avif",heic:"image/heic",tiff:"image/tiff"};
 const blob=new Blob([file],{type:mimes[type]||extraTypes[type]});
 if(type==="gif"){
  try{return await createImageBitmap(blob);}
  catch{throw Error("imageDecode");}
 }
 const url=URL.createObjectURL(blob);
 try{
  const image=new Image();
  image.src=url;
  await image.decode();
  return image;
 }catch{throw Error("imageDecode");}
 finally{URL.revokeObjectURL(url);}
}

async function inspectAnimation(file,type){
 if(type!=="png"&&type!=="webp")return;
 const view=new DataView(await file.arrayBuffer());
 const png=type==="png";
 for(let offset=png?8:12;offset+8<=view.byteLength;){
  const length=view.getUint32(offset+(png?0:4),!png);
  const tag=view.getUint32(offset+(png?4:0));
  const end=offset+length+(png?12:8+(length%2));
  if(end>view.byteLength)throw Error("broken");
  const animated=png?tag===0x6163544c:tag===0x414e494d||tag===0x414e4d46||
    (tag===0x56503858&&length>0&&(view.getUint8(offset+8)&2));
  if(animated)throw Error("animatedImage");
  offset=end;
 }
}

function decodedImageDimensions(image){return [image.naturalWidth??image.width,image.naturalHeight??image.height];}
function imageDimensions(item){return decodedImageDimensions(item.image);}
function dimensionsText([width,height]){return number(width)+" × "+number(height)+" "+t("pixels");}
function imageBound(value,min,max){return Math.max(min,Math.min(max,Math.round(value)));}
function imageInteger(value,min,max){
 const n=Number(value);
 if(!Number.isInteger(n)||n<min||n>max)throw Error("imageInput");
 return n;
}
function cropRect(item){
 const [width,height]=imageDimensions(item);
 return item.crop ??= {x:0,y:0,width,height,ratio:"free"};
}
function resizePlan(width,height,options){
 let scale;
 if(options.mode==="percent")scale=imageInteger(options.percent??75,1,400)/100;
 if(options.mode==="edge")scale=imageInteger(options.edge??1200,1,8192)/Math.max(width,height);
 if(options.mode==="pixels"){
  if(options.ratio)scale=imageInteger(options[options.axis],1,8192)/(options.axis==="width"?width:height);
  else{
   const targetWidth=imageInteger(options.width,1,8192),targetHeight=imageInteger(options.height,1,8192);
   return {width:targetWidth,height:targetHeight};
  }
 }
 if(!options.enlarge)scale=Math.min(scale,1);
 return {width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(height*scale))};
}
function imagePlan(action,item){
 const [width,height]=imageDimensions(item);
 const options=imageSettings[action];
 if(action==="resize")return resizePlan(width,height,options);
 if(action==="crop")return cropRect(item);
 if(action==="orient"&&Number(options.angle)%180!==0)return {width:height,height:width};
 return {width,height};
}
function imageFormat(action,item){
 if(mimes[action])return action;
 if(action==="compress"&&imageSettings.compress.format!=="original")return imageSettings.compress.format;
 return supported.has(item.type)?item.type:"png";
}
function drawPhoto(action,item,format,plan,scale=1){
 const [sourceWidth,sourceHeight]=imageDimensions(item);
 const options=imageSettings[action];
 const width=Math.max(1,Math.round(plan.width*scale)),height=Math.max(1,Math.round(plan.height*scale));
 if(width>8192||height>8192||width*height>imageCanvasLimit)throw Error("imageLimit");
 const canvas=document.createElement("canvas");
 canvas.width=width;canvas.height=height;
 const ctx=canvas.getContext("2d");
 const frame=action==="resize"&&options.mode==="pixels"&&!options.ratio;
 if(format==="jpg"||(frame&&(options.fit==="contain"||!options.enlarge))){
  ctx.fillStyle=options.matte||"#f4f2ee";ctx.fillRect(0,0,width,height);
 }
 ctx.imageSmoothingQuality="high";
 if(action==="crop")ctx.drawImage(item.image,plan.x,plan.y,plan.width,plan.height,0,0,width,height);
 else if(action==="orient"){
  ctx.translate(width/2,height/2);
  ctx.scale(options.horizontal?-1:1,options.vertical?-1:1);
  ctx.rotate(Number(options.angle)*Math.PI/180);
  const sideways=Number(options.angle)%180!==0;
  const drawWidth=sideways?height:width,drawHeight=sideways?width:height;
  ctx.drawImage(item.image,-drawWidth/2,-drawHeight/2,drawWidth,drawHeight);
 }else{
  const fit=frame&&options.fit==="cover"?Math.max:Math.min;
  const ideal=fit(width/sourceWidth,height/sourceHeight);
  const factor=frame&&!options.enlarge?Math.min(ideal,1):ideal;
  const dw=sourceWidth*factor,dh=sourceHeight*factor;
  ctx.drawImage(item.image,(width-dw)/2,(height-dh)/2,dw,dh);
 }
 return canvas;
}

async function encodeBelow(canvas,format,target){
 if(format==="png"){
  const blob=await encode(canvas,mimes[format]);
  return {best:blob.size<=target?blob:null,smallest:blob.size};
 }
 let low=1,high=100, best=null,smallest=Infinity;
 for(let attempt=0;low<=high&&attempt<8;attempt++){
  const quality=attempt===0?100:attempt===1?1:Math.floor((low+high)/2);
  const blob=await encode(canvas,mimes[format],quality/100);
  smallest=Math.min(smallest,blob.size);
  if(blob.size<=target){
   best=blob;low=quality+1;
  }else{
   high=quality-1;
  }
 }
 return {best,smallest};
}

async function buildPhoto(action,item){
 const options=imageSettings[action], format=imageFormat(action,item), plan=imagePlan(action,item);
 const target=action==="compress"&&options.mode==="size"?imageInteger(options.kb,1,24000)*1000:0;
 let scale=1;
 for(let attempt=0;attempt<10;attempt++){
  const canvas=drawPhoto(action,item,format,plan,scale);
  try{
   const size=[canvas.width,canvas.height];
   if(!target){
    const quality=format==="png"?undefined:imageInteger(options.quality??85,1,100)/100;
    return {blob:await encode(canvas,mimes[format],quality),size,format};
   }
   const {best,smallest}=await encodeBelow(canvas,format,target);
   if(best)return {blob:best,size,format};
   if(!options.shrink||Math.max(...size)===1)break;
   scale*=Math.max(.1,Math.min(.8,.92*Math.sqrt(target/smallest)));
  }finally{canvas.width=canvas.height=0;}
 }
 throw Error("imageTargetMiss");
}

const imageCopy = {
 fa:{
  images:"ابزارهای تصویر",imageDesc:"تبدیل، تغییر اندازه، فشرده‌سازی و برش",
  resize:"تغییر اندازه",compress:"فشرده‌سازی",crop:"برش تصویر",orient:"چرخش و قرینه",
  pixels:"پیکسل",percent:"درصد",edge:"ضلع بلندتر",width:"عرض",height:"ارتفاع",sizeMode:"روش اندازه‌گذاری",axis:"ضلع مبنا",
  ratio:"حفظ نسبت تصویر",enlarge:"اجازهٔ بزرگ‌کردن تصویر",fit:"جانمایی در قاب",contain:"حاشیه در قاب",
  cover:"پر کردن قاب با برش",frameHint:"اگر قاب بزرگ‌تر از عکس باشد، با غیرفعال بودن بزرگ‌نمایی، فضای خالی با رنگ زمینه پر می‌شود.",matte:"رنگ زمینه",quality:"کیفیت (درصد)",bySize:"سقف حجم",
  byQuality:"کیفیت",compressMode:"روش فشرده‌سازی",targetKB:"حداکثر حجم (کیلوبایت)",
  shrink:"در صورت نیاز ابعاد را کوچک کن",original:"فرمت اصلی در صورت پشتیبانی",
  pngLossless:"PNG بدون افتِ کیفیت رمزگذاری می‌شود. برای رسیدن به حجم کمتر می‌توانی ابعاد را کاهش بدهی یا JPEG/WebP انتخاب کنی.",
  angle:"زاویهٔ چرخش",horizontal:"قرینهٔ افقی",vertical:"قرینهٔ عمودی",cropImage:"تصویر برای برش",
  cropRatio:"نسبت برش",free:"آزاد",cropX:"فاصله از چپ",cropY:"فاصله از بالا",resetCrop:"بازنشانی برش",
  moveCrop:"برای جابه‌جایی، کادر را بکش. برای اندازهٔ دقیق از فیلدهای زیر استفاده کن.",
  tryPreview:"پیش‌نمایش نمونه",beforeImage:"قبل",afterImage:"بعد",animatedImage:"تصویر متحرک در این نسخه پشتیبانی نمی‌شود.",
  imageInput:"مقدارها را در بازهٔ مجاز وارد کن.",imageLimit:"ابعاد خروجی زیاد است. اندازه را کوچک‌تر انتخاب کن.",
  imageTargetMiss:"حجم خروجی از سقف تعیین‌شده بیشتر است. سقف را بالا ببر، کاهش ابعاد را فعال کن یا فرمت خروجی را تغییر بده."
 },
 en:{
  images:"Image tools",imageDesc:"Convert, resize, compress and crop",
  resize:"Resize",compress:"Compress",crop:"Crop",orient:"Rotate and flip",
  pixels:"px",percent:"Percent",edge:"Longest edge",width:"Width",height:"Height",sizeMode:"Resize by",axis:"Reference edge",
  ratio:"Keep aspect ratio",enlarge:"Allow enlargement",fit:"Frame fit",contain:"Fit with margins",
  cover:"Fill and crop",frameHint:"When enlargement is off, extra frame space is filled with the background color.",matte:"Background color",quality:"Quality (%)",bySize:"File size limit",
  byQuality:"Quality",compressMode:"Compress by",targetKB:"Maximum size (KB)",
  shrink:"Reduce dimensions if needed",original:"Original format when supported",
  pngLossless:"PNG is encoded losslessly. For a smaller file, reduce dimensions or choose JPEG/WebP.",
  angle:"Rotation",horizontal:"Flip horizontally",vertical:"Flip vertically",cropImage:"Image to crop",
  cropRatio:"Crop ratio",free:"Free",cropX:"From left",cropY:"From top",resetCrop:"Reset crop",
  moveCrop:"Drag to move the crop box. Use the fields below for exact dimensions.",
  tryPreview:"Preview example",beforeImage:"Before",afterImage:"After",animatedImage:"Animated images are currently unsupported.",
  imageInput:"Enter values within the permitted range.",imageLimit:"Choose smaller dimensions for the output.",
  imageTargetMiss:"Could not meet the size limit. Raise the limit, allow smaller dimensions, or change the output format."
 }
};

function imageNote(key){
 const note=document.createElement("small");
 note.className="photo-note";note.textContent=t(key);return note;
}
function cropEditor(panel,items){
 if(!items.length)return;
 const item=items.find(photo=>photo===activeCrop)||items[0];
 const choose=dropdown("cropImage",items.map((photo,i)=>[String(i),photo.name]),String(items.indexOf(item)),index=>{
  activeCrop=items[index];render();
 });
 const editor=document.createElement("div");
 editor.className="crop-editor";
 const [width,height]=imageDimensions(item), rect=cropRect(item);
 const ratios={square:1,print:4/3,wide:16/9};
 const stage=document.createElement("div"),box=document.createElement("div");
 const sample=drawPhoto("png",item,"png",{width,height},Math.min(1,460/Math.max(width,height)));
 stage.className="crop-stage";box.className="crop-selection";
 stage.append(sample,box);
 const fields={};
 function update(syncFields){
  Object.assign(box.style,{left:rect.x/width*100+"%",top:rect.y/height*100+"%",
   width:rect.width/width*100+"%",height:rect.height/height*100+"%"});
  for(const key of Object.keys(fields)){
   const input=fields[key];
   input.max=key==="x"?width-rect.width:key==="y"?height-rect.height:key==="width"?width-rect.x:height-rect.y;
   if(syncFields||document.activeElement!==input)input.value=rect[key];
  }
 }
 function setSize(key,value){
  const ratio=ratios[rect.ratio];
  const maxWidth=width-rect.x,maxHeight=height-rect.y;
  if(ratio){
   rect.width=imageBound(key==="height"?value*ratio:value,1,Math.max(1,Math.floor(Math.min(maxWidth,maxHeight*ratio))));
   rect.height=imageBound(rect.width/ratio,1,maxHeight);
  }else rect[key]=imageBound(value,1,key==="width"?maxWidth:maxHeight);
 }
 const ratio=dropdown("cropRatio",[["free","free"],["square","1:1"],["print","4:3"],["wide","16:9"]],rect.ratio,value=>{
  const centerX=rect.x+rect.width/2,centerY=rect.y+rect.height/2;
  rect.ratio=value;
  if(ratios[value]){
   rect.x=rect.y=0;
   setSize("width",width);
   rect.x=imageBound(centerX-rect.width/2,0,width-rect.width);
   rect.y=imageBound(centerY-rect.height/2,0,height-rect.height);
  }
  update(true);
 });
 const reset=button("resetCrop",()=>{
  delete item.crop;render();
 });
 const controls=document.createElement("div");
 controls.className="crop-fields";
 for(const [key,label] of [["x","cropX"],["y","cropY"],["width","width"],["height","height"]]){
  fields[key]=numeric(key==="x"||key==="y"?0:1,Math.max(width,height),rect[key],value=>{
   if(value==="")return;
   if(key==="x")rect.x=imageBound(Number(value),0,width-rect.width);
   else if(key==="y")rect.y=imageBound(Number(value),0,height-rect.height);
   else setSize(key,Number(value));
   update(false);
  });
  fields[key].addEventListener("blur",()=>update(true));
  controls.append(labelControl(label,fields[key]));
 }
 let drag;
 box.addEventListener("pointerdown",event=>{
  if(busy||event.button!==0||drag)return;
  drag={id:event.pointerId,x:event.clientX,y:event.clientY,left:rect.x,top:rect.y};
  box.setPointerCapture(event.pointerId);
 });
 box.addEventListener("pointermove",event=>{
  if(drag?.id!==event.pointerId)return;
  rect.x=imageBound(drag.left+(event.clientX-drag.x)*width/stage.clientWidth,0,width-rect.width);
  rect.y=imageBound(drag.top+(event.clientY-drag.y)*height/stage.clientHeight,0,height-rect.height);
  update(true);
  panel.dispatchEvent(new Event("input"));
 });
 box.addEventListener("lostpointercapture",()=>{drag=null;});
 update(true);
 editor.append(choose,ratio,stage,imageNote("moveCrop"),controls,reset);panel.append(editor);
}

let activeCrop;
function photoControls(panel,action){
 const options=imageSettings[action];
 const items=eligible(action);
 const option=(label,key,values)=>dropdown(label,values,options[key],value=>{options[key]=value;render();});
 const toggle=(label,key,refresh=false)=>check(label,options[key],value=>{options[key]=value;if(refresh)render();});
 const field=(label,key,min,max,fallback)=>labelControl(label,numeric(min,max,options[key]??fallback,value=>options[key]=value));
 const matte=()=>{
  const input=document.createElement("input");input.type="color";input.value=options.matte;input.disabled=busy;
  input.oninput=()=>options.matte=input.value;
  return labelControl("matte",input);
 };
 if(action==="resize"){
  panel.append(option("sizeMode","mode",[["pixels","pixels"],["percent","percent"],["edge","edge"]]));
  if(options.mode==="pixels"){
   panel.append(toggle("ratio","ratio",true));
   if(options.ratio)panel.append(option("axis","axis",[["width","width"],["height","height"]]),
    field(options.axis,options.axis,1,8192));
   else panel.append(field("width","width",1,8192),field("height","height",1,8192),
    option("fit","fit",[["contain","contain"],["cover","cover"]]),imageNote("frameHint"));
  }else if(options.mode==="percent")panel.append(field("percent","percent",1,400,75));
  else panel.append(field("edge","edge",1,8192,1200));
  panel.append(toggle("enlarge","enlarge"),matte());
 }
 if(action==="compress"){
  panel.append(option("formatLabel","format",[["original","original"],...[...supported].map(key=>[key,formatName(key)])]),
   option("compressMode","mode",[["quality","byQuality"],["size","bySize"]]));
  if(options.mode==="size")panel.append(field("targetKB","kb",1,24000),toggle("shrink","shrink"));
  if(options.format==="png"||(options.format==="original"&&items.some(item=>imageFormat(action,item)==="png")))panel.append(imageNote("pngLossless"));
  if(options.format==="jpg"||(options.format==="original"&&items.some(item=>item.type==="jpg")))panel.append(matte());
 }
 const qualityAvailable=action==="jpg"||action==="webp"||(action==="compress"&&options.mode==="quality"&&
  (["jpg","webp"].includes(options.format)||items.some(item=>imageFormat(action,item)!=="png")));
 if(qualityAvailable){
  const input=numeric(1,100,options.quality,value=>{options.quality=value;slider.value=value;});
  const slider=numeric(1,100,options.quality,value=>{options.quality=value;input.value=value;},"range");
  panel.append(labelControl("quality",input),labelControl("quality",slider));
 }
 if(action==="jpg")panel.append(matte());
 if(action==="orient")panel.append(option("angle","angle",[["0","0°"],["90","90°"],["180","180°"],["270","270°"]]),
  toggle("horizontal","horizontal"),toggle("vertical","vertical"));
 if(action==="crop")cropEditor(panel,items);
 if(items.length)photoPreview(panel,action,action==="crop"&&items.includes(activeCrop)?activeCrop:items[0]);
}

function photoPreview(panel,action,item){
 const area=document.createElement("div"), facts=document.createElement("small"), figures=document.createElement("div");
 area.className="photo-preview";figures.className="photo-figures";figures.setAttribute("aria-live","polite");
 let revision=0;
 function update(){
  revision++;
  figures.replaceChildren();
  trigger.disabled=busy;
  try{
   const {width,height}=imagePlan(action,item);
   facts.textContent=dimensionsText(imageDimensions(item))+" → "+dimensionsText([width,height]);
  }catch{facts.textContent="";}
 }
 function figure(source,dims,bytes,label){
  const result=document.createElement("figure"),pic=document.createElement("img"),caption=document.createElement("figcaption");
  pic.src=source;pic.alt="";caption.textContent=t(label)+" · "+dimensionsText(dims)+" · "+fileSize(bytes);
  result.append(pic,caption);return [result,pic];
 }
 const trigger=button("tryPreview",async()=>{
  const current=++revision;
  trigger.disabled=true;figures.textContent=t("working");
  try{
   const {blob,size}=await buildPhoto(action,item);
   if(current!==revision||!figures.isConnected)return;
   const url=URL.createObjectURL(blob);
   const [after,pic]=figure(url,size,blob.size,"afterImage");
   const release=()=>URL.revokeObjectURL(url);
   pic.addEventListener("load",release,{once:true});pic.addEventListener("error",release,{once:true});
   const [before]=figure(imageThumbnail(item.image,460),imageDimensions(item),item.file.size,"beforeImage");
   figures.replaceChildren(before,after);
  }catch(error){
   if(current===revision)figures.textContent=t(error.message)||t("failed");
  }finally{if(current===revision)trigger.disabled=busy;}
 });
 panel.addEventListener("input",update);
 panel.addEventListener("change",update);
 update();
 area.append(facts,trigger,figures);panel.append(area);
}
