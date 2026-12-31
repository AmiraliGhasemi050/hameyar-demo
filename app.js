"use strict";
const $ = id => document.getElementById(id);
const dictionary = {
 fa:{drop:"فایل‌ها را اینجا رها کن",limits:"PDF، JPEG، PNG و WebP · حداکثر ۸ فایل و ۴۸ مِبی‌بایت",choose:"انتخاب فایل",privacy:"فایل‌ها روی همین دستگاه پردازش می‌شوند.",selected:"فایل‌های انتخاب‌شده",suggestions:"عملیات پیشنهادی",pages:"صفحات، مثلاً 1-3, 5",tools:"ابزارهای فایل",pdfTools:"ابزارهای PDF",pdfDesc:"ادغام و استخراج صفحات",images:"تبدیل تصویر",imageDesc:"JPEG، PNG، WebP و PDF",remove:"حذف",more:"فرمت‌ها و ابزارهای بیشتر",less:"نمایش کمتر",merge:"ادغام PDF",extract:"استخراج صفحات",jpg:"تبدیل به JPEG",png:"تبدیل به PNG",webp:"تبدیل به WebP",imagePdf:"تصویر به PDF",save:"ذخیرهٔ",reading:"در حال بررسی فایل‌ها…",working:"در حال پردازش…",ready:"خروجی آماده است.",tooMany:"حداکثر ۸ فایل با مجموع ۴۸ مِبی‌بایت انتخاب کن.",invalid:"نوع فایل پشتیبانی نمی‌شود یا فایل خالی است.",broken:"فایل خراب، رمزدار یا خارج از محدوده است.",failed:"ساخت خروجی ممکن نشد. فرمت و صفحات را بررسی کن.",range:"شمارهٔ صفحات را در محدودهٔ همهٔ PDFهای انتخابی وارد کن.",format:"این محیط خروجی این فرمت را نمی‌سازد.",theme:"تغییر تم",language:"زبان",pickPdf:"برای ابزارهای PDF یک فایل PDF انتخاب کن.",pickImage:"برای تبدیل تصویر فایل JPEG، PNG یا WebP انتخاب کن.",noOperations:"برای این ترکیب، عملیات مشترکی وجود ندارد. فایل‌های هم‌نوع را کنار هم انتخاب کن."},
 en:{drop:"Drop your files here",limits:"PDF, JPEG, PNG and WebP · Up to 8 files and 48 MiB",choose:"Choose files",privacy:"Files are processed on this device.",selected:"Selected files",suggestions:"Suggested actions",pages:"Pages, e.g. 1-3, 5",tools:"File tools",pdfTools:"PDF tools",pdfDesc:"Merge and extract pages",images:"Image converter",imageDesc:"JPEG, PNG, WebP and PDF",remove:"Remove",more:"More formats and tools",less:"Show less",merge:"Merge PDFs",extract:"Extract pages",jpg:"Convert to JPEG",png:"Convert to PNG",webp:"Convert to WebP",imagePdf:"Image to PDF",save:"Save",reading:"Checking files…",working:"Working…",ready:"Your files are ready.",tooMany:"Choose up to 8 files totaling 48 MiB.",invalid:"This file is empty or its format is unsupported.",broken:"The file is damaged, password-protected or exceeds the limits.",failed:"Could not create the output. Check the format and page range.",range:"Enter page numbers valid for every selected PDF.",format:"This environment cannot create that output format.",theme:"Switch theme",language:"Language",pickPdf:"Select a PDF to use these tools.",pickImage:"Select a JPEG, PNG or WebP image to convert.",noOperations:"These files have no common action. Select files of the same kind."}
};
function preference(key,value){
 try { if(value!==undefined) localStorage.setItem(key,value); else return localStorage.getItem(key); } catch { return null; }
}
let lang = preference("hameyar-language")==="en"?"en":"fa";
let theme = preference("hameyar-theme") || (matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");
let files = [], results = [], problems = [], currentStatus = "", category = "", more = false, busy = false;
let completedFiles=[];
const generatedFiles=new WeakSet();
let tool="", archiveUrl="", batch=0;
const settings={fixed:false,splitMode:"pages",pages:5,mb:5,pageMode:"range",format:"jpg"};
Object.assign(dictionary.fa,{completed:"تبدیل‌شده‌ها",selectFile:"انتخاب",restore:"تبدیل دوباره",split:"تقسیم PDF",raster:"PDF به تصویر",fixed:"اندازهٔ ثابت A4",from:"از صفحه",to:"تا صفحه",skip:"حذف صفحهٔ اول",total:"تعداد صفحه",up:"بالا",down:"پایین",splitMode:"روش تقسیم",count:"تعداد صفحات هر تکه",maxSize:"حداکثر حجم هر تکه (مگابایت)",rangeMode:"بازهٔ پیوسته",individual:"انتخاب تکی صفحات",selectMode:"روش انتخاب صفحه",formatLabel:"فرمت خروجی",run:"انجام عملیات",zip:"دانلود ZIP",pageTooBig:"یک صفحه به‌تنهایی به سقف حجم انتخابی می‌رسد یا از آن بیشتر است. سقف را افزایش بده.",outputLimit:"تعداد خروجی‌ها باید حداکثر ۶۰ باشد. بازه را کوچک‌تر یا اندازهٔ هر تکه را بزرگ‌تر کن.",pageLimit:"ادغام حداکثر ۳۰۰ صفحه را می‌پذیرد.",fileMode:"برای PDF به تصویر، صفحه را از نشانی آنلاین باز کن.",clearResults:"پاک کردن خروجی‌ها",memory:"حجم خروجی‌های این نشست به ۹۶ مگابایت می‌رسد. ابتدا خروجی‌های قبلی را ذخیره و پاک کن.",toolHint:"فایل‌ها را در باکس اصلی انتخاب کن."});
Object.assign(dictionary.en,{completed:"Converted files",selectFile:"Select",restore:"Convert again",split:"Split PDF",raster:"PDF to images",fixed:"Fixed A4 size",from:"From page",to:"To page",skip:"Exclude first page",total:"Page count",up:"Up",down:"Down",splitMode:"Split by",count:"Pages per part",maxSize:"Maximum part size (MB)",rangeMode:"Continuous range",individual:"Individual pages",selectMode:"Page selection",formatLabel:"Output format",run:"Run tool",zip:"Download ZIP",pageTooBig:"One page alone meets or exceeds the requested limit. Increase the limit.",outputLimit:"Up to 60 outputs are allowed. Shorten the page range or increase the part size.",pageLimit:"Up to 300 pages can be merged.",fileMode:"Open the hosted page to convert PDFs to images.",clearResults:"Clear outputs",memory:"The session output limit is 96 MB. Save and clear earlier outputs first.",toolHint:"Choose files using the main file picker."});
const t = key => dictionary[lang][key];
Object.assign(dictionary.fa,imageCopy.fa);
Object.assign(dictionary.en,imageCopy.en);
Object.assign(dictionary.fa,mediaCopy.fa);
Object.assign(dictionary.en,mediaCopy.en);
Object.assign(dictionary.fa,{rowActions:"عملیات",inQueue:"در صف تبدیل"});
Object.assign(dictionary.en,{rowActions:"Actions",inQueue:"In conversion queue"});
Object.assign(dictionary.fa,{
 cancel:"انصراف",removeTitle:"فایل از صف حذف شود؟",
 removeFromQueue:"حذف از صف",fileRemoved:"فایل از صف تبدیل حذف شد.",
 clearTitle:"همهٔ خروجی‌ها پاک شوند؟",clearDetail:"اگر هنوز خروجی‌های این نشست را ذخیره نکرده‌ای، اول آن‌ها را دانلود کن.",
 outputsCleared:"خروجی‌ها پاک شدند."
});
Object.assign(dictionary.en,{
 cancel:"Cancel",removeTitle:"Remove this file from the queue?",
 removeFromQueue:"Remove from queue",fileRemoved:"File removed from the conversion queue.",
 clearTitle:"Clear all outputs?",clearDetail:"Download any outputs from this session that you want to keep.",
 outputsCleared:"Outputs cleared."
});
Object.assign(dictionary.fa,{
 selected:"آمادهٔ تبدیل",completed:"تمام‌شده‌ها",conversionResults:"نتایج تبدیل",restore:"افزودن به صف",
 clearCompleted:"پاک‌کردن تمام‌شده‌ها",clearCompletedTitle:"فهرست تمام‌شده‌ها پاک شود؟",
 clearCompletedDetail:"برای استفادهٔ دوباره از فایل‌های ورودی این فهرست، آن‌ها را پیش از پاک‌کردن به صف اضافه کن.",
 completedCleared:"فهرست تمام‌شده‌ها پاک شد.",addedToQueue:"فایل به صف تبدیل اضافه شد.",
 reuseLarge:"برای افزودن این فایل بزرگ، ابتدا صف تبدیل را خالی کن.",
 rename:"تغییر نام",outputName:"نام فایل خروجی",defaultName:"نام پیش‌فرض در صورت خالی‌بودن فیلد",
 saveName:"ذخیرهٔ نام",invalidName:"نام فایل را بدون نویسه‌های غیرمجاز و نقطهٔ پایانی وارد کن.",
 nameSaved:"نام فایل ذخیره شد.",memory:"حجم فایل‌های ساخته‌شده به سقف ۹۶ مگابایت می‌رسد. خروجی‌ها را ذخیره کن و نتایج یا تمام‌شده‌ها را پاک کن."
});
Object.assign(dictionary.en,{
 selected:"Ready to convert",completed:"Completed inputs",conversionResults:"Conversion results",restore:"Add to queue",
 clearCompleted:"Clear completed inputs",clearCompletedTitle:"Clear completed inputs?",
 clearCompletedDetail:"Add any inputs you want to reuse to the queue before clearing this list.",
 completedCleared:"Completed inputs cleared.",addedToQueue:"File added to the conversion queue.",
 reuseLarge:"Clear the conversion queue before adding this large file.",
 rename:"Rename",outputName:"Output filename",defaultName:"Default if left blank",
 saveName:"Save name",invalidName:"Enter a valid filename without a trailing period.",
 nameSaved:"Filename saved.",memory:"Generated files would exceed 96 MB. Save your outputs and clear results or completed inputs."
});
const MB = 1000000;
const maxQueueFiles=16;
const maxQueueBytes=48*MB;
const maxQueueImagePixels=48000000;
const faQueueLimit=maxQueueFiles.toLocaleString("fa-IR");
const faQueueMB=(maxQueueBytes/MB).toLocaleString("fa-IR");
Object.assign(dictionary.fa,{
 number:"ردیف",preview:"پیش‌نمایش",fileName:"فایل",size:"حجم",skipToContent:"رفتن به محتوای اصلی",
 limits:"PDF، تصویر، صوت و ویدئو · حداکثر "+faQueueLimit+" فایل، مجموعاً "+faQueueMB+" مگابایت",
 tooMany:"حداکثر "+faQueueLimit+" فایل با مجموع "+faQueueMB+" مگابایت انتخاب کن.",
 createPdf:"ساخت PDF",pdfDesc:"ساخت، ادغام و تبدیل صفحات",
 createPdfHint:"PDF و عکس را با هم انتخاب کن. ترتیب فایل‌ها، ترتیب صفحات خروجی را مشخص می‌کند.",
 imageDecode:"این تصویر در مرورگر فعلی باز نشد. PNG یا JPEG را امتحان کن.",
 queueImageLimit:"مجموع ابعاد عکس‌های صف زیاد است. چند عکس را کوچک‌تر یا در نوبت بعد اضافه کن.",
 pageLimit:"PDF خروجی می‌تواند حداکثر ۳۰۰ صفحه داشته باشد."
});
Object.assign(dictionary.en,{
 number:"No.",preview:"Preview",fileName:"File",size:"Size",skipToContent:"Skip to main content",
 limits:"PDF, images, audio and video · Up to "+maxQueueFiles+" files totaling "+maxQueueBytes/MB+" MB",
 tooMany:"Choose up to "+maxQueueFiles+" files totaling "+maxQueueBytes/MB+" MB.",
 createPdf:"Create PDF",pdfDesc:"Create, merge and convert pages",
 createPdfHint:"Select PDFs and images together. The file order determines the page order.",
 imageDecode:"This browser could not open the image. Try PNG or JPEG.",
 queueImageLimit:"The images in the queue are too large together. Resize some or add them in another batch.",
 pageLimit:"The output PDF can contain up to 300 pages."
});
const number = value => new Intl.NumberFormat(lang==="fa"?"fa-IR":"en",{maximumFractionDigits:1}).format(value);
function sizeParts(bytes){
 const units=lang==="fa"?["بایت","کیلوبایت","مگابایت","گیگابایت"]:["B","KB","MB","GB"];
 const order=Math.min(3,Math.floor(Math.log10(Math.max(1,bytes))/3));
 return [number(bytes/1000**order),units[order]];
}
function fileSize(bytes){return sizeParts(bytes).join(" ");}
let pdfRenderer;
let pdfThumbnailQueue=Promise.resolve();
async function pdfThumbnail(file){
 if(location.protocol==="file:") return null;
 const engine=await (pdfRenderer ??= import("./pdf-preview.mjs"));
 engine.GlobalWorkerOptions.workerSrc=new URL("./pdf-preview.worker.mjs",location.href).href;
 const loading=engine.getDocument({data:await file.arrayBuffer(),isEvalSupported:false,useSystemFonts:true,useWasm:false,maxImageSize:8000000});
 try{
  const document=await loading.promise, page=await document.getPage(1);
  const base=page.getViewport({scale:1});
  const viewport=page.getViewport({scale:Math.min(96/base.width,96/base.height)});
  const canvas=window.document.createElement("canvas");
  canvas.width=Math.max(1,Math.ceil(viewport.width));canvas.height=Math.max(1,Math.ceil(viewport.height));
  await page.render({canvasContext:canvas.getContext("2d"),viewport}).promise;
  return canvas.toDataURL("image/png");
 }finally{await loading.destroy();}
}
function imageThumbnail(image,edge=96){
 const canvas=document.createElement("canvas");
 const [width,height]=decodedImageDimensions(image);
 const scale=Math.min(1,edge/Math.max(width,height));
 canvas.width=Math.max(1,Math.round(width*scale));
 canvas.height=Math.max(1,Math.round(height*scale));
 canvas.getContext("2d").drawImage(image,0,0,canvas.width,canvas.height);
 return canvas.toDataURL("image/png");
}
const mimes = {jpg:"image/jpeg",png:"image/png",webp:"image/webp"};
const encode = (canvas,mime,quality=.85) => new Promise((resolve,reject)=>{
 canvas.toBlob(blob => blob?.type===mime ? resolve(blob) : reject(new Error("format")),mime,quality);
});
const supported = new Set(["jpg","png"]);
const actionMarks={
 merge:["pdf","M2.5 5h3l4 3h4m-11 3h3l4-3m1 3 3-3-3-3"],
 createPdf:["pdf","M3 2.5h6l4 4v7H3zm6 0v4h4M5.5 9.5h5M8 7v5"],
 split:["pdf","M2.5 8h3m0 0 4-4h4m-8 4 4 4h4m-2-10 2 2-2 2m0 4 2 2-2 2"],
 raster:["pdf","M2.5 5h11v8h-11zm0 6 3-3 3 3 2-2 3 3m-3-5h.1"],
 imagePdf:["pdf","M3 3h6l4 4v6H3zm6 0v4h4M5 11h6"],
 resize:["image","M3 9V4h5m5 3v5H8m3-6 2-2m-5 5-3 3"],
 compress:["image","M3 4l4 4-4 4m10-8-4 4 4 4M3 8h4m2 0h4"],
 crop:["image","M5 3v8h8M3 5h8v8"],
 orient:["image","M5 5a5 5 0 1 1-1 6M3 3v4h4"],
 jpg:["jpeg","JPG"],png:["png","PNG"],webp:["webp","WEBP"],
 tryPreview:["utility","M2 8s2.5-4 6-4 6 4 6 4-2.5 4-6 4-6-4-6-4zm7.5 0a1.5 1.5 0 1 0-3 0 1.5 1.5 0 0 0 3 0z"],
 resetCrop:["utility","M3 3v4h4M3 7a5 5 0 1 1 1 5"],
 save:["utility","M8 3v7m-3-3 3 3 3-3M3 12h10"],
 zip:["utility","M6 3h2m0 2h2M6 7h2m0 2h2m0 2H6v2h4z"],
 restore:["utility","M3 7h8m-5-3L3 7l3 3m5-3a2.5 2.5 0 0 1 0 5H8"],
 rename:["utility","m4 10 7-7 2 2-7 7-3 1zm6-6 2 2"],
 audioConvert:["audio","M6 12V4l7-1v8M6 12c0 2-4 2-4 0s4-3 4 0m7-1c0 2-4 2-4 0s4-3 4 0"],
 extractAudio:["audio","M2 5h4l3-2v10l-3-2H2zm10 1q3 2 0 4"],
 videoConvert:["video","M2 4h12v8H2zm5 2 3 2-3 2z"],
 videoRemux:["video","M2 4h12v8H2zm3 4h6m-2-2 2 2-2 2"],
 inQueue:["utility","m4 8 2.5 2.5L12 5"]
};
function addActionMark(control,key){
 const mark=actionMarks[key];
 if(!mark)return;
 const [tone,art]=mark;
 const page=document.createElement("span");
 page.className="action-mark mark-tone-"+tone;
 page.setAttribute("aria-hidden","true");
 if(mimes[key]){
  page.dataset.stamp=art;
  if(key==="webp")page.classList.add("wide-stamp");
 }else{
  const svgNS="http://www.w3.org/2000/svg";
  const glyph=document.createElementNS(svgNS,"svg");
  glyph.setAttribute("viewBox","0 0 16 16");
  const outline=document.createElementNS(svgNS,"path");
  outline.setAttribute("d",art);
  glyph.append(outline);page.append(glyph);
 }
 control.classList.add("action-with-mark");
 control.prepend(page);
}
function button(label,action){
 const el=document.createElement("button");
 el.type="button"; el.textContent=t(label); el.disabled=busy; el.onclick=action;
 addActionMark(el,label);
 return el;
}
function rowAction(key,item,action){
 const paths={up:"m5 12 7-7 7 7 M12 5v14",down:"m5 12 7 7 7-7 M12 19V5",
  remove:"M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13 M10 10v7 M14 10v7"};
 const el=button(key,action);
 el.className="row-action action-"+key;
 el.title=t(key);el.setAttribute("aria-label",t(key)+" "+item.name);
 const ns="http://www.w3.org/2000/svg";
 const icon=document.createElementNS(ns,"svg"),path=document.createElementNS(ns,"path");
 icon.setAttribute("viewBox","0 0 24 24");
 icon.setAttribute("aria-hidden","true");
 path.setAttribute("d",paths[key]);icon.append(path);
 el.replaceChildren(icon);return el;
}
const reduceMotion=matchMedia("(prefers-reduced-motion: reduce)");
function invalidateArchive(){
 if(archiveUrl)URL.revokeObjectURL(archiveUrl.url);
 archiveUrl="";
}
function clearResults(){
 for(const result of results)URL.revokeObjectURL(result.url);
 results=[];invalidateArchive();
 currentStatus="outputsCleared";render();
 $("choose").focus();
}
function clearCompleted(){
 completedFiles=[];currentStatus="completedCleared";render();
 $("choose").focus();
}
function confirmRemoval(trigger,{title,detail="",label,name="",commit}){
 if(busy)return;
 const dialog=$("removal-dialog");
 if(dialog.open)return;
 const description=detail?t(detail):"";
 if(typeof dialog.showModal!=="function"){
  if(window.confirm([t(title),name,description].filter(Boolean).join("\n")))commit();
  return;
 }
 $("removal-title").textContent=t(title);
 $("removal-name").textContent=name;
 $("removal-name").hidden=!name;
 $("removal-detail").textContent=description;
 $("removal-confirm").textContent=t(label);
 $("removal-cancel").onclick=()=>dialog.close();
 const form=dialog.querySelector("form");
 dialog.onclose=()=>{
  if(!dialog.open)form.onsubmit=null;
 };
 form.onsubmit=event=>{
  event.preventDefault();
  dialog.close();
  if(!busy)commit();
 };
 trigger.focus({preventScroll:true});
 dialog.showModal();
 $("removal-cancel").focus({preventScroll:true});
}
function removeFromQueue(item){
 const index=files.indexOf(item);
 if(index<0)return;
 files.splice(index,1);
 item.image?.close?.();
 if(item.media&&!files.some(queued=>queued.media))closeMediaWorker();
 currentStatus="fileRemoved";render();
 const adjacent=$("file-rows").rows[Math.min(index,files.length-1)];
 (adjacent?.querySelector(".action-remove")||$("choose")).focus();
}
function formatName(type){return type==="jpg"?"JPEG":type.toUpperCase();}
function labelControl(key,control){
 const label=document.createElement("label");
 const caption=document.createElement("span");caption.textContent=t(key);
 label.append(caption,control);return label;
}
function numeric(min,max,value,onChange,type="number"){
 const field=document.createElement("input");
 field.type=type;field.min=min;field.max=max;field.value=value;field.step=1;
 field.disabled=busy;field.addEventListener("input",()=>onChange(field.value));
 return field;
}
function dropdown(key,options,value,change){
 const select=document.createElement("select");select.disabled=busy;
 for(const [id,label] of options)select.add(new Option(dictionary[lang][label]||label,id));
 select.value=value;select.onchange=()=>change(select.value);
 return labelControl(key,select);
}
function check(key,value,change){
 const field=document.createElement("input");field.type="checkbox";field.checked=value;field.disabled=busy;
 field.onchange=()=>change(field.checked);return labelControl(key,field);
}
function selected(){return files.filter(item=>item.checked);}
function mixedPdfAction(action){return action==="merge"||action==="createPdf";}
function eligible(action){
 return selected().filter(item=>{
  if(mixedPdfAction(action))return !!(item.image||item.doc);
  if(["extract","split","raster"].includes(action))return item.type==="pdf";
  if(action==="audioConvert")return !!item.media&&!item.media.video;
  if(mediaOptions[action])return !!item.media?.video;
  return !!item.image&&item.type!==action;
 });
}
function previewNode(item){
 if(item.thumbnail){
  const img=document.createElement("img");img.src=item.thumbnail;img.alt="";img.className="thumbnail";return img;
 }
 const badge=document.createElement("span");
 const mark=item.media?(item.media.video?"video":"audio"):"pdf";
 badge.className="file-mark mark-"+mark;badge.textContent=formatName(item.type);return badge;
}
function moveFile(index,direction){
 const target=index+direction;
 if(target<0||target>=files.length)return;
 const positions=[...$("file-rows").rows].map(row=>row.getBoundingClientRect().top);
 [files[index],files[target]]=[files[target],files[index]];render();
 const rows=$("file-rows").rows;
 const action=direction===-1?".action-up":".action-down";
 (rows[target].querySelector(action+":enabled")||rows[target].querySelector(".row-action:enabled"))?.focus({preventScroll:true});
 if(reduceMotion.matches)return;
 for(const [from,to] of [[index,target],[target,index]]){
  const offset=positions[from]-rows[to].getBoundingClientRect().top;
  rows[to].animate([{transform:"translateY("+offset+"px)"},{transform:"translateY(0)"}],
   {duration:290,easing:"cubic-bezier(.22,.8,.25,1)"});
 }
}
function fileRow(item,index){
 const row=document.createElement("tr"), name=document.createElement("bdi"), type=document.createElement("small");
 const toggle=document.createElement("input");toggle.type="checkbox";toggle.checked=item.checked;toggle.disabled=busy;
 toggle.setAttribute("aria-label",t("selectFile")+" "+item.name);
 toggle.onchange=()=>{item.checked=toggle.checked;render();$("file-rows").children[index]?.querySelector('input[type=checkbox]')?.focus();};
 row.insertCell().append(toggle,document.createTextNode(number(index+1)));
 row.insertCell().append(previewNode(item));
 name.textContent=item.name;
 type.textContent=formatName(item.type)+" · "+(item.doc?t("total")+" "+number(item.doc.getPageCount()):
  item.media?t("mediaDuration")+" "+mediaDuration(item.media.duration):dimensionsText(imageDimensions(item)));
 const details=row.insertCell();details.append(name,type);
 if(mixedPdfAction(tool)&&item.doc){
  const controls=document.createElement("div");controls.className="row-fields";
  const count=item.doc.getPageCount();
  controls.append(labelControl("from",numeric(1,count,item.mergeFrom,v=>item.mergeFrom=v)),
   labelControl("to",numeric(1,count,item.mergeTo,v=>item.mergeTo=v)),check("skip",item.skipFirst,v=>item.skipFirst=v));
  details.append(controls);
 }
 const volume=row.insertCell();
 const [value,unit]=sizeParts(item.file.size);
 const amount=document.createElement("bdi");amount.textContent=value;
 volume.className="file-volume";volume.append(amount,document.createTextNode(" "+unit));
 const actions=row.insertCell();
 if(mixedPdfAction(tool)||tool==="imagePdf"){
  const up=rowAction("up",item,()=>moveFile(index,-1)),down=rowAction("down",item,()=>moveFile(index,1));
  up.disabled=busy||index===0;down.disabled=busy||index===files.length-1;actions.append(up,down);
 }
 const remove=rowAction("remove",item,event=>confirmRemoval(event.currentTarget,{
  title:"removeTitle",label:"removeFromQueue",name:item.name,
  commit:()=>removeFromQueue(item)
 }));
 remove.setAttribute("aria-haspopup","dialog");
 actions.append(remove);
 return row;
}
function toolSettings(panel){
 if(imageSettings[tool])photoControls(panel,tool);
 if(mixedPdfAction(tool)||tool==="imagePdf")panel.append(check("fixed",settings.fixed,v=>settings.fixed=v));
 if(tool==="createPdf"){
  const hint=document.createElement("small");
  hint.textContent=t("createPdfHint");panel.append(hint);
 }
 if(tool==="split"){
  panel.append(dropdown("splitMode",[["pages","count"],["size","maxSize"]],settings.splitMode,v=>{settings.splitMode=v;render();}));
  const isSize=settings.splitMode==="size",key=isSize?"mb":"pages";
  const min=isSize ? .1 : 1,max=isSize?24:300;
  let slider, field;
  const set=v=>settings[key]=v;
  field=numeric(min,max,settings[key],v=>{set(v);slider.value=v;});
  slider=numeric(min,max,settings[key],v=>{set(v);field.value=v;},"range");
  if(isSize){field.step=.1;slider.step=.1;}
  panel.append(labelControl(isSize?"maxSize":"count",field),labelControl(isSize?"maxSize":"count",slider));
 }
 if(tool==="raster"){
  panel.append(dropdown("selectMode",[["range","rangeMode"],["individual","individual"]],settings.pageMode,v=>{settings.pageMode=v;render();}));
  panel.append(dropdown("formatLabel",[...supported].map(id=>[id,formatName(id)]),settings.format,v=>settings.format=v));
 }
}
function drawer(){
 const menu=$("tool-menu"), parent=menu.parentNode;
 const actionSlot=$("tool-action");
 const footer=$("tool-footer");
 const moveUp=category&&parent.firstElementChild!==menu;
 const moveDown=!category&&menu.nextElementSibling!==actionSlot;
 const previousTop=moveUp||moveDown?menu.getBoundingClientRect().top:0;
 if(moveUp)parent.prepend(menu);
 if(moveDown)parent.insertBefore(menu,actionSlot);
 const panel=$("category-panel");
 panel.hidden=!category;panel.replaceChildren();
 footer.hidden=!tool;footer.replaceChildren();
 if((moveUp||moveDown)&&!reduceMotion.matches){
  const distance=previousTop-menu.getBoundingClientRect().top;
  const offset=Math.max(-88,Math.min(88,distance));
  menu.animate([{opacity:.77,transform:"translateY("+offset+"px)"},{opacity:1,transform:"translateY(0)"}],
   {duration:340,easing:"cubic-bezier(.22,.8,.25,1)"});
 }
 if(!category)return;
 const controls=document.createElement("div");controls.className="actions";
 const photosSelected=selected().some(item=>item.image);
 const tools=mediaTools[category]||(category==="pdf"?["createPdf","merge","split","raster","imagePdf"]:[...supported,...imageActions,"imagePdf"]);
 for(const key of tools){
  if(mimes[key]&&photosSelected&&!eligible(key).length)continue;
  const trigger=button(key,()=>{
   tool=tool===key?"":key;render();
   panel.querySelector('[data-tool="'+key+'"]')?.focus({preventScroll:true});
  });
  trigger.dataset.tool=key;
  trigger.setAttribute("aria-expanded",String(tool===key));controls.append(trigger);
 }
 panel.append(controls);
 if(!tool)return;
 const options=document.createElement("div");options.className="tool-settings";
 const run=button(busy?"working":"run",()=>processFiles(tool));run.className="primary tool-run";
 run.disabled=busy||!eligible(tool).length||(tool==="merge"&&eligible(tool).length<2);
 if(mediaOptions[tool])mediaControls(options,tool,run,footer);
 else{
  toolSettings(options);
  if(run.disabled&&!busy){const hint=document.createElement("small");hint.textContent=t("toolHint");footer.append(hint);}
 }
 if(options.childElementCount)panel.append(options);
 footer.append(run);
 if(mediaConverting){
  const stop=button("mediaStop",()=>{
   mediaCancelled=true;closeMediaWorker();
  });
  stop.disabled=false;stop.className="media-stop";footer.append(stop);
 }
}
function downloadLink(url,name,key){
 const link=document.createElement("a");link.href=url;link.download=name;link.textContent=t(key);
 addActionMark(link,key);
 return link;
}
function requeueButton(entry){
 const queued=files.some(item=>item.file===entry.file);
 const reuse=button(queued?"inQueue":"restore",async()=>{
  if(busy||files.some(item=>item.file===entry.file))return;
  if(await add([entry.file],entry.name))$("file-rows").lastElementChild?.querySelector("input")?.focus();
  else $("status").focus();
 });
 reuse.disabled=busy||queued;
 return reuse;
}
function renameResult(entry,trigger){
 const dialog=$("rename-dialog"), input=$("rename-input"), form=dialog.querySelector("form");
 if(busy||dialog.open)return;
 const extension=entry.file.name.slice(entry.file.name.lastIndexOf("."));
 const defaultStem=entry.file.name.slice(0,-extension.length);
 const editedStem=entry.name===entry.file.name?"":entry.name.slice(0,-extension.length);
 const resolvedName=value=>{
  let next=value.trim();
  if(next.toLowerCase().endsWith(extension))next=next.slice(0,-extension.length).trim();
  if(next.length>180||/[<>:"/\\|?*\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]|\.$/.test(next))return null;
  return next?next+extension:entry.file.name;
 };
 const setName=name=>{
  entry.name=name;
  invalidateArchive();currentStatus="nameSaved";
  render();
  const row=$("results").querySelector('[data-result-index="'+results.indexOf(entry)+'"]');
  row?.querySelector("[data-rename]")?.focus({preventScroll:true});
 };
 if(typeof dialog.showModal!=="function"){
  const value=window.prompt(t("outputName")+" "+extension,editedStem);
  if(value===null)return;
  const name=resolvedName(value);
  if(name)setName(name);
  else{currentStatus="invalidName";render();}
  return;
 }
 input.value=editedStem;input.placeholder=defaultStem;input.setCustomValidity("");
 $("rename-extension").textContent=extension;
 $("rename-default").textContent=entry.file.name;
 input.oninput=()=>input.setCustomValidity("");
 $("rename-cancel").onclick=()=>dialog.close();
 dialog.onclose=()=>{if(!dialog.open)form.onsubmit=null;};
 form.onsubmit=event=>{
  event.preventDefault();
  const name=resolvedName(input.value);
  if(!name){
   input.setCustomValidity(t("invalidName"));input.reportValidity();return;
  }
  dialog.close();setName(name);
 };
 trigger.focus({preventScroll:true});dialog.showModal();input.focus({preventScroll:true});
}
function queueNumber(index){
 const label=document.createElement("span");
 label.className="queue-number";
 label.textContent=number(index);
 return label;
}
function renderCompleted(){
 $("completed").hidden=!completedFiles.length;
 const list=$("completed-list"), actions=$("completed-actions");
 list.replaceChildren();actions.replaceChildren();
 if(!completedFiles.length)return;
 for(const [index,entry] of completedFiles.entries()){
  const row=document.createElement("li"), details=document.createElement("div");
  const name=document.createElement("bdi"), summary=document.createElement("small");
  row.className="finished-row";name.textContent=entry.name;
  name.id="completed-file-"+index;
  summary.textContent=t(entry.action)+" · "+fileSize(entry.file.size);
  const reuse=requeueButton(entry);
  reuse.setAttribute("aria-describedby",name.id);
  details.append(name,summary);row.append(queueNumber(index+1),details,reuse);list.append(row);
 }
 const clear=button("clearCompleted",event=>confirmRemoval(event.currentTarget,{
  title:"clearCompletedTitle",detail:"clearCompletedDetail",label:"clearCompleted",commit:clearCompleted
 }));
 clear.setAttribute("aria-haspopup","dialog");actions.append(clear);
}
function renderResults(){
 $("conversion-results").hidden=!results.length;
 const target=$("results");target.replaceChildren();
 const groups=results.reduce((map,r)=>{
  if(!map.has(r.batch))map.set(r.batch,[]);
  map.get(r.batch).push(r);return map;
 },new Map());
 let resultNumber=results.length;
 for(const [id,group] of [...groups].reverse()){
  const section=document.createElement("div");section.className="result-group";
  for(const entry of group.slice().reverse()){
   const row=document.createElement("div"),details=document.createElement("div"),name=document.createElement("bdi"),conversion=document.createElement("small");
   row.className="result-row";row.dataset.resultIndex=resultNumber-1;name.textContent=entry.name;
   name.id="result-file-"+resultNumber;
   const formats=document.createElement("bdi");
   formats.dir="ltr";formats.textContent=entry.label;
   const metadata=entry.photo
    ? dimensionsText(entry.photo.before)+" → "+dimensionsText(entry.photo.after)+" · "+fileSize(entry.photo.bytes)+" → "+fileSize(entry.file.size)
    : fileSize(entry.file.size);
   conversion.append(formats," · "+metadata);
   details.append(name,conversion);
   const rename=button("rename",event=>renameResult(entry,event.currentTarget));
   rename.dataset.rename="";rename.setAttribute("aria-haspopup","dialog");
   const actions=document.createElement("div");actions.className="result-actions";
   actions.append(downloadLink(entry.url,entry.name,"save"),rename,requeueButton(entry));
   for(const action of actions.children)action.setAttribute("aria-describedby",name.id);
   row.append(queueNumber(resultNumber),details,actions);
   section.append(row);
   resultNumber--;
  }
  if(group.length>1){
   if(archiveUrl&&archiveUrl.batch===id){
    const link=downloadLink(archiveUrl.url,"hameyar-"+id+".zip","zip");
    link.id="ready-zip";section.append(link);
   }
   else section.append(button("zip",()=>makeZip(id,group)));
  }
  target.append(section);
 }
 if(results.length){
  const clear=button("clearResults",event=>confirmRemoval(event.currentTarget,{
   title:"clearTitle",detail:"clearDetail",label:"clearResults",commit:clearResults
  }));
  clear.setAttribute("aria-haspopup","dialog");target.append(clear);
 }
}
async function makeZip(id,group){
 if(busy)return;
 busy=true;currentStatus="working";render();
 try{
  const zip=new JSZip();
  for(const [i,entry] of group.entries())zip.file((i+1)+"-"+entry.name.replace(/[\\/]/g,"_"),await entry.file.arrayBuffer());
  invalidateArchive();
  archiveUrl={batch:id,url:URL.createObjectURL(await zip.generateAsync({type:"blob",compression:"DEFLATE",compressionOptions:{level:3}}))};
  currentStatus="ready";
 }catch{currentStatus="failed";}
 finally{busy=false;render();}
 if(archiveUrl?.batch===id)$("ready-zip")?.click();
}
function render(){
 if(activeCrop&&!files.includes(activeCrop))activeCrop=null;
 document.documentElement.lang=lang;
 document.documentElement.dir=lang==="fa"?"rtl":"ltr";
 document.documentElement.dataset.theme=theme;
 $("brand").textContent=lang==="fa"?"همه‌یار":"HameYar";
 $("theme").setAttribute("aria-label",t("theme"));
 $("theme").setAttribute("aria-pressed",String(theme==="dark"));
 document.querySelectorAll("[data-category]").forEach(button=>{
  button.setAttribute("aria-controls","category-panel");
  button.setAttribute("aria-expanded",String(button.dataset.category===category));
 });
 $("language").querySelector("summary").setAttribute("aria-label",t("language"));
 document.querySelectorAll("[data-text]").forEach(el=>{el.textContent=t(el.dataset.text);});
 $("choose").disabled=busy;
 $("media-check-stop").hidden=!mediaChecking;
 $("selection").hidden=!files.length;
 $("selection").setAttribute("aria-busy",String(busy));
 $("status").textContent=[currentStatus?t(currentStatus):"",...problems.map(({name,key})=>name+" — "+t(key))].filter(Boolean).join("\n");
 $("status").toggleAttribute("data-error",problems.length>0 || ["tooMany","failed","range","format","outputLimit","invalidName","reuseLarge"].includes(currentStatus));
 $("file-rows").replaceChildren(...files.map(fileRow));
 const choices=["jpg","png"].filter(key=>eligible(key).length);
 const extra=[...(eligible("createPdf").length?["createPdf"]:[]),
  ...(supported.has("webp")&&eligible("webp").length?["webp"]:[]),
  ...(eligible("imagePdf").length?[...imageActions,"imagePdf"]:[]),
  ...(eligible("audioConvert").length?["audioConvert"]:[]),
  ...(eligible("videoConvert").length?["extractAudio","videoConvert","videoRemux"]:[])];
 const options=choices.concat(more?extra:[]).map(key=>{
  const control=button(key,()=>{
   if(key==="imagePdf"||key==="createPdf"){category="pdf";tool=key;render();window.scrollTo(0,0);}
   else if(imageActions.includes(key)){category="image";tool=key;render();window.scrollTo(0,0);}
   else if(mediaOptions[key]){category=key==="audioConvert"?"audio":"video";tool=key;render();window.scrollTo(0,0);}
   else processFiles(key);
  });
  if(extra.includes(key))control.classList.add("extra-action");return control;
 });
 if(extra.length){
  const toggle=button(more?"less":"more",()=>{more=!more;render();$("suggestions").lastElementChild?.focus();});
  toggle.className="more-toggle";toggle.setAttribute("aria-expanded",String(more));options.push(toggle);
 }
 $("options").hidden=!!tool||!options.length;
 $("suggestions").replaceChildren(...options);
 $("range-box").hidden=tool!=="raster";
 $("range").placeholder=settings.pageMode==="range"?"1-3":"1, 3, 5";
 drawer();
 renderResults();
 renderCompleted();
}
async function inspect(file){
 if(!file.size) throw new Error("invalid");
 const bytes=new Uint8Array(await file.slice(0,1024).arrayBuffer());
 const text=new TextDecoder().decode(bytes);
 const type=imageSignature(bytes,text);
 const container=type?"":mediaSignature(bytes);
 if(container)return inspectMedia(file,container);
 if(file.size>24*MB&&!generatedFiles.has(file))throw Error("broken");
 if(/^%PDF-[12]\.\d/.test(text)){
  const doc=await PDFLib.PDFDocument.load(await file.arrayBuffer());
  if(!doc.getPageCount()||doc.getPageCount()>300) throw new Error("broken");
  return {file,type:"pdf",doc,checked:true,mergeFrom:1,mergeTo:doc.getPageCount(),skipFirst:false};
 }
 if(!type)throw Error("invalid");
 await inspectAnimation(file,type);
 const image=await decodeQueueImage(file,type);
 try{
  const [width,height]=decodedImageDimensions(image);
  const pixelLimit=generatedFiles.has(file)?imageCanvasLimit:16000000;
  if(!width||!height||width*height>pixelLimit)throw Error("broken");
  const queuedPixels=files.reduce((sum,item)=>{
   if(!item.image)return sum;
   const [w,h]=imageDimensions(item);
   return sum+w*h;
  },0);
  if(queuedPixels+width*height>maxQueueImagePixels)throw Error("queueImageLimit");
  return {file,type,image,checked:true,thumbnail:imageThumbnail(image)};
 }catch(error){
  image.close?.();
  throw error;
 }
}
function enqueuePdfThumbnail(item){
 pdfThumbnailQueue=pdfThumbnailQueue.then(async()=>{
  if(!files.includes(item))return;
  item.thumbnail=await pdfThumbnail(item.file);
  const index=files.indexOf(item);
  if(item.thumbnail&&index>=0)$("file-rows").children[index]?.cells[1]?.replaceChildren(previewNode(item));
 }).catch(()=>{});
}
async function add(incoming,reusedName){
 if(busy||!incoming.length)return false;
 problems=[];more=false;
 const before=files.length;
 const largeResult=reusedName&&generatedFiles.has(incoming[0])&&incoming[0].size>maxQueueBytes;
 const total=files.reduce((sum,item)=>sum+item.file.size,0)+incoming.reduce((sum,file)=>sum+file.size,0);
 if(files.length+incoming.length>maxQueueFiles||(total>maxQueueBytes&&(!largeResult||files.length))){
  currentStatus=largeResult?"reuseLarge":"tooMany";render();return false;
 }
 busy=true;mediaCancelled=false;currentStatus="reading";render();
 for(const file of incoming){
  const name=reusedName??file.name;
  try{
   const item=await inspect(file);
   item.name=name;files.push(item);
   if(item.doc)enqueuePdfThumbnail(item);
  }
  catch(error){
   if(mediaCancelled)break;
   const keys=["invalid","animatedImage","imageDecode","queueImageLimit","mediaEngine","mediaFormat","mediaCorrupt","mediaFilePage","mediaInputSize"];
   problems.push({name,key:keys.includes(error.message)?error.message:"broken"});
  }
 }
 const added=files.length>before;
 if(!files.some(item=>item.media))closeMediaWorker();
 busy=false;currentStatus=mediaCancelled?"mediaStopped":added&&reusedName?"addedToQueue":"";render();return added;
}
function pageIndexes(value,count){
 if(!value.trim())return Array.from({length:count},(_,index)=>index);
 const indexes=new Set();
 for(const part of value.split(",")){
  const match=/^\s*(\d+)(?:\s*-\s*(\d+))?\s*$/.exec(part);
  if(!match)throw new Error("range");
  const min=Number(match[1]),max=Number(match[2]||match[1]);
  if(min<1||max<min||max>count)throw new Error("range");
  for(let page=min;page<=max;page++)indexes.add(page-1);
 }
 return [...indexes];
}
function stem(name){return (name.replace(/\.[^.]+$/,"")||"file").replace(/[\\/]/g,"_");}
function addOutputs(items,outputs,id,action){
 if(results.length+outputs.length>120)throw Error("outputLimit");
 if(outputs.reduce((total,out)=>total+out.blob.size,0)>mediaOutputBudget())throw Error("memory");
 for(const {blob,name,label,photo} of outputs){
  const file=new File([blob],name,{type:blob.type});
  generatedFiles.add(file);
  results.push({file,name,url:URL.createObjectURL(file),label,photo,batch:id});
 }
 completedFiles.push(...items.map(({file,name})=>({file,name,action})));
 files=files.filter(item=>!items.includes(item));
 for(const item of items)item.image?.close?.();
 invalidateArchive();
}
function rasterIndexes(value,count){
 if(settings.pageMode==="individual"){
  if(value.trim()&&!/^\d+(\s*[,،]\s*\d+)*$/.test(value.trim()))throw Error("range");
 }else if(value.trim()&&!/^\d+(\s*-\s*\d+)?$/.test(value.trim()))throw Error("range");
 return pageIndexes(value.replaceAll("،",","),count);
}
function latinDigits(value){
 return value.replace(/[۰-۹٠-٩]/g,d=>String((d.charCodeAt(0)&15)));
}
async function buildOutputs(action,items){
 if(mediaOptions[action])return convertMedia(action,items[0]);
 if(mixedPdfAction(action)||action==="imagePdf"){
  const blob=await combineFiles(items,settings.fixed);
  const label=[...new Set(items.map(item=>formatName(item.type)))].join(" + ")+" → PDF";
  const name=action==="createPdf"?"hameyar-created.pdf":action==="merge"?"hameyar-merged.pdf":"hameyar-images.pdf";
  return [{blob,name,label}];
 }
 const [item]=items;
 const name=stem(item.name);
 if(action==="split"){
  const magnitude=Number(settings[settings.splitMode==="size"?"mb":"pages"]);
  const sizeMode=settings.splitMode==="size";
  if(!Number.isFinite(magnitude)||(sizeMode?(magnitude<.1||magnitude>24):(!Number.isInteger(magnitude)||magnitude<1||magnitude>300)))throw Error("range");
  return (await splitPdf(item.doc,settings.splitMode,sizeMode?Math.round(magnitude*MB):magnitude))
   .map((blob,i)=>({blob,name:name+"-part-"+(i+1)+".pdf",label:"PDF → PDF"}));
 }
 if(action==="raster"){
  if(location.protocol==="file:")throw Error("fileMode");
  const indexes=rasterIndexes(latinDigits($("range").value),item.doc.getPageCount());
  if(indexes.length>60)throw Error("outputLimit");
  return (await rasterPdf(item,indexes,settings.format)).map((blob,i)=>({
   blob,name:name+"-page-"+(indexes[i]+1)+"."+settings.format,label:"PDF → "+formatName(settings.format)
  }));
 }
 const {blob,size,format}=await buildPhoto(action,item);
 return [{blob,name:name+"-"+(mimes[action]?"hameyar":action)+"."+format,
  label:formatName(item.type)+" → "+formatName(format),
  photo:{before:imageDimensions(item),after:size,bytes:item.file.size}
 }];
}
async function processFiles(action){
 if(busy)return;
 const queue=eligible(action), together=mixedPdfAction(action)||action==="imagePdf";
 if(!queue.length||(action==="merge"&&queue.length<2))return;
 if(action==="raster"){
  try{if(queue.reduce((count,item)=>count+rasterIndexes(latinDigits($("range").value),item.doc.getPageCount()).length,0)>60)throw Error("outputLimit");}
  catch(error){currentStatus=error.message;render();return;}
 }
 mediaConverting=!!mediaOptions[action];mediaCancelled=false;
 busy=true;problems=[];currentStatus="working";render();
 let success=false;
 const id=++batch;
 for(const items of together?[queue]:queue.map(item=>[item])){
  try{addOutputs(items,await buildOutputs(action,items),id,action);success=true;}
  catch(error){
   if(mediaCancelled)break;
   problems.push({
   name:items.map(item=>item.name).join(", ")+(error.page?" · "+number(error.page):""),
   key:Object.hasOwn(dictionary[lang],error.message)?error.message:"failed"
   });
  }
 }
 if(mediaConverting)closeMediaWorker();
 mediaConverting=false;busy=false;
 currentStatus=mediaCancelled?"mediaStopped":success?"ready":"";render();
}
$("theme").onclick=()=>{theme=theme==="dark"?"light":"dark";preference("hameyar-theme",theme);render();};
document.querySelectorAll("[data-lang]").forEach(el=>el.onclick=()=>{
 lang=el.dataset.lang;preference("hameyar-language",lang);$("language").open=false;render();
});
document.querySelectorAll("[data-category]").forEach(el=>el.onclick=()=>{
 if(busy)return;
 category=category===el.dataset.category?"":el.dataset.category;tool="";render();
 if(category)window.scrollTo({top:0,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});
});
$("choose").onclick=()=>$("files").click();
$("media-check-stop").onclick=()=>{mediaCancelled=true;closeMediaWorker();};
$("files").onchange=event=>{const incoming=[...event.target.files];event.target.value="";add(incoming);};
document.addEventListener("dragover",event=>{
 if(!event.dataTransfer.types.includes("Files"))return;
 event.preventDefault();
 $("drop").toggleAttribute("data-active",$("drop").contains(event.target));
});
document.addEventListener("drop",event=>{
 if(!event.dataTransfer.types.includes("Files"))return;
 event.preventDefault();$("drop").removeAttribute("data-active");
 if($("drop").contains(event.target))add([...event.dataTransfer.files]);
});
$("drop").addEventListener("dragleave",event=>{if(!$("drop").contains(event.relatedTarget))$("drop").removeAttribute("data-active");});
let sdkReady=false;
function ready(){
 if(!sdkReady&&window.Eitaa?.WebApp?.initData){sdkReady=true;window.Eitaa.WebApp.ready();}
}
$("sdk").addEventListener("load",ready,{once:true});
ready();
render();
const toolFooter=$("tool-footer");
new ResizeObserver(()=>{
 document.documentElement.style.setProperty("--tool-footer-height",toolFooter.offsetHeight+"px");
}).observe(toolFooter);
encode(document.createElement("canvas"),"image/webp").then(()=>{supported.add("webp");render();},()=>{});
