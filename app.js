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
const t = key => dictionary[lang][key];
const mimes = {jpg:"image/jpeg",png:"image/png",webp:"image/webp"};
const encode = (canvas,mime) => new Promise((resolve,reject)=>{
 canvas.toBlob(blob => blob?.type===mime ? resolve(blob) : reject(new Error("format")),mime,.85);
});
const supported = new Set(["jpg","png"]);
function button(label,action){
 const el=document.createElement("button");
 el.type="button"; el.textContent=t(label); el.disabled=busy; el.onclick=action; return el;
}
function resetResults(){
 for(const result of results) URL.revokeObjectURL(result.url);
 results=[];
}
function render(){
 document.documentElement.lang=lang;
 document.documentElement.dir=lang==="fa"?"rtl":"ltr";
 document.documentElement.dataset.theme=theme;
 $("brand").textContent=lang==="fa"?"همه‌یار":"HameYar";
 $("theme").textContent=theme==="dark"?"☀":"☾";
 $("theme").setAttribute("aria-label",t("theme"));
 $("language").querySelector("summary").setAttribute("aria-label",t("language"));
 document.querySelectorAll("[data-text]").forEach(el=>{el.textContent=t(el.dataset.text);});
 $("choose").disabled=busy;
 $("selection").hidden=!files.length;
 $("selection").setAttribute("aria-busy",String(busy));
 $("status").textContent=[currentStatus?t(currentStatus):"",...problems.map(({name,key})=>name+" — "+t(key))].filter(Boolean).join("\n");
 $("status").toggleAttribute("data-error",problems.length>0 || ["tooMany","failed","range","format"].includes(currentStatus));
 $("list").replaceChildren(...files.map((item,index)=>{
  const li=document.createElement("li"), name=document.createElement("bdi"), type=document.createElement("small");
  name.textContent=item.file.name; type.textContent=item.type.toUpperCase();
  li.append(name,type,button("remove",()=>{files.splice(index,1);resetResults();currentStatus="";render();}));return li;
 }));
 const pdfCount=files.filter(item=>item.type==="pdf").length;
 const image=files.length>pdfCount;
 const choices=[...(pdfCount>1?["merge"]:[]),...(pdfCount?["extract"]:[]),...(image?["jpg","png"]:[])];
 const extra=image?[...(supported.has("webp")?["webp"]:[]),"imagePdf"]:[];
 $("range-box").hidden=!pdfCount;
 const controls=choices.concat(more?extra:[]).map(key=>button(key,()=>processFiles(key)));
 if(extra.length){
  const toggle=button(more?"less":"more",()=>{more=!more;render();$("suggestions").lastElementChild?.focus();});
  toggle.setAttribute("aria-expanded",String(more));controls.push(toggle);
 }
 if(files.length&&!choices.length){const p=document.createElement("p");p.textContent=t("noOperations");controls.push(p);}
 $("suggestions").replaceChildren(...controls);
 $("results").replaceChildren(...results.map(({url,name})=>{
  const link=document.createElement("a");link.href=url;link.download=name;
  link.textContent=t("save")+" "+name;return link;
 }));
 $("category-panel").hidden=!category;
 $("category-panel").replaceChildren();
 if(category){
  const p=document.createElement("p");p.textContent=t(category==="pdf"?"pickPdf":"pickImage");
  $("category-panel").append(p,button("choose",()=>$("files").click()));
 }
}
async function inspect(file){
 if(!file.size) throw new Error("invalid");
 if(file.size>24*1024*1024) throw new Error("broken");
 const bytes=new Uint8Array(await file.slice(0,1024).arrayBuffer());
 const has=(signature,offset=0)=>signature.every((value,i)=>bytes[offset+i]===value);
 const text=new TextDecoder().decode(bytes);
 if(/^%PDF-[12]\.\d/.test(text)){
  const doc=await PDFLib.PDFDocument.load(await file.arrayBuffer());
  if(!doc.getPageCount()||doc.getPageCount()>300) throw new Error("broken");
  return {file,type:"pdf",doc};
 }
 let type;
 if(has([255,216,255])) type="jpg";
 else if(has([137,80,78,71,13,10,26,10])) type="png";
 else if(text.startsWith("RIFF") && has([87,69,66,80],8)) type="webp";
 else throw new Error("invalid");
 const url=URL.createObjectURL(new Blob([file],{type:mimes[type]}));
 const image=new Image();
 try{
  image.src=url; await image.decode();
  if(!image.naturalWidth||image.naturalWidth*image.naturalHeight>16000000) throw new Error("broken");
  return {file,type,image};
 } finally{URL.revokeObjectURL(url);}
}
async function add(incoming){
 if(busy||!incoming.length)return;
 problems=[]; resetResults(); more=false;
 if(files.length+incoming.length>8||files.concat(incoming.map(file=>({file}))).reduce((sum,item)=>sum+item.file.size,0)>48*1024*1024){
  currentStatus="tooMany";render();return;
 }
 busy=true;currentStatus="reading";render();
 for(const file of incoming){
  try{ files.push(await inspect(file)); }
  catch(error){problems.push({name:file.name,key:error.message==="invalid"?"invalid":"broken"});}
 }
 busy=false;currentStatus="";render();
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
function newResult(blob,name){
 results.push({url:URL.createObjectURL(blob),name});
}
function stem(file){return file.name.replace(/\.[^.]+$/,"")||"file";}
async function processFiles(action){
 if(busy)return;
 resetResults();problems=[];busy=true;currentStatus="working";render();
 try{
  if(action==="merge"||action==="extract"){
   const output=await PDFLib.PDFDocument.create();
   for(const {doc} of files.filter(item=>item.type==="pdf")){
    const indexes=action==="extract"?pageIndexes($("range").value,doc.getPageCount()):doc.getPageIndices();
    for(const page of await output.copyPages(doc,indexes)){
     page.node.delete(PDFLib.PDFName.of("AA"));
     page.node.delete(PDFLib.PDFName.of("Annots"));
     output.addPage(page);
    }
   }
   newResult(new Blob([await output.save()],{type:"application/pdf"}),action==="merge"?"hameyar-merged.pdf":"hameyar-pages.pdf");
  }else{
   for(const {file,image} of files.filter(item=>item.type!=="pdf")){
    const canvas=document.createElement("canvas");
    canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
    try{
     const ctx=canvas.getContext("2d");
     if(action==="jpg"){ctx.fillStyle="#f8f8ef";ctx.fillRect(0,0,canvas.width,canvas.height);}
     ctx.drawImage(image,0,0);
     if(action==="imagePdf"){
      const doc=await PDFLib.PDFDocument.create();
      const picture=await doc.embedPng(await (await encode(canvas,"image/png")).arrayBuffer());
      const size=picture.scale(Math.min(1,1440/Math.max(picture.width,picture.height)));
      doc.addPage([size.width,size.height]).drawImage(picture,{x:0,y:0,...size});
      newResult(new Blob([await doc.save()],{type:"application/pdf"}),stem(file)+"-hameyar.pdf");
     }else newResult(await encode(canvas,mimes[action]),stem(file)+"-hameyar."+action);
    }finally{canvas.width=0;canvas.height=0;}
   }
  }
  currentStatus="ready";
 }catch(error){resetResults();currentStatus=["range","format"].includes(error.message)?error.message:"failed";}
 finally{busy=false;render();}
}
$("theme").onclick=()=>{theme=theme==="dark"?"light":"dark";preference("hameyar-theme",theme);render();};
document.querySelectorAll("[data-lang]").forEach(el=>el.onclick=()=>{
 lang=el.dataset.lang;preference("hameyar-language",lang);$("language").open=false;render();
});
document.querySelectorAll("[data-category]").forEach(el=>el.onclick=()=>{
 category=category===el.dataset.category?"":el.dataset.category;render();
});
$("choose").onclick=()=>$("files").click();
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
encode(document.createElement("canvas"),"image/webp").then(()=>{supported.add("webp");render();},()=>{});
