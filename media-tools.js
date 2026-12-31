"use strict";

const mediaTools={
 audio:["audioConvert"],
 video:["extractAudio","videoConvert","videoRemux"]
};
const mediaMime={mp3:"audio/mpeg",m4a:"audio/mp4",wav:"audio/wav",mp4:"video/mp4"};
const mediaOptions={
 audioConvert:{format:"mp3",bitrate:"128",start:"",end:""},
 extractAudio:{format:"mp3",bitrate:"128",copyAudio:true,start:"",end:""},
 videoConvert:{height:"720",start:"",end:""},
 videoRemux:{}
};
const mediaCopy={
 fa:{
  audioTools:"ابزارهای صوت",audioDesc:"تبدیل و برش MP3، M4A و WAV",videoTools:"ابزارهای ویدئو",
  videoDesc:"استخراج صدا، فشرده‌سازی و MP4",audioConvert:"تبدیل صوت",extractAudio:"استخراج صدا",
  videoConvert:"تبدیل و کم‌حجم‌کردن MP4",videoRemux:"تبدیل سریع ظرف به MP4",
  onDevice:"پردازش روی دستگاه، بدون آپلود",mediaLoading:"آماده‌سازی موتور محلی یا بررسی فایل…",
  mediaFirstLoad:"در حال آماده‌سازی موتور محلی… اگر ذخیره نشده باشد، حدود ۳۵ مگابایت دانلود می‌شود.",
  mediaDownload:"در اولین استفاده ممکن است حدود ۳۵ مگابایت برای موتور تبدیل دانلود شود.",
  mediaFormat:"این ظرف فایل یا کدک در نسخهٔ اول پشتیبانی نمی‌شود.",mediaCorrupt:"خواندن اطلاعات صوت یا ویدئو ممکن نشد.",
  mediaEngine:"بارگیری موتور محلی ممکن نشد. اتصال اینترنت را بررسی و دوباره امتحان کن.",
  mediaFilePage:"برای ابزارهای صوت و ویدئو، صفحهٔ آنلاین همه‌یار را باز کن.",
  mediaInputSize:"سقف ورودی صوت ۳۲ مگابایت و ویدئو ۴۸ مگابایت است.",
  mediaRange:"بازهٔ زمانی را داخل مدت فایل وارد کن.",mediaStart:"شروع (ثانیه)",mediaEnd:"پایان (ثانیه)",
  mediaEndHint:"پایان خالی یعنی تا آخر فایل.",mediaDuration:"مدت",mediaSeconds:"ثانیه",
  mediaBitrate:"بیت‌ریت (کیلوبیت‌برثانیه)",mediaHeight:"وضوح خروجی",mediaEstimate:"حجم تقریبی خروجی",
  mediaTotal:"مجموع تقریبی",mediaNoEstimate:"برای برآورد، فایل مرتبط را انتخاب کن.",
  mediaEstimateHint:"حجم واقعی ممکن است فرق کند. برای ذخیرهٔ خروجی، حدود همین مقدار فضای خالی روی دستگاه لازم است.",
  mediaQuota:"سهم فضای مرورگر کم است. خروجی کوچک‌تر انتخاب کن یا فایل‌های قبلی را ذخیره و پاک کن.",
  mediaTooLong:"در این حالت، بازه باید حداکثر ۱۰ دقیقه باشد.",
  mediaVideoLong:"برای تبدیل کامل ویدئو، بازهٔ حداکثر ۶۰ ثانیه‌ای انتخاب کن.",
  mediaResolution:"تبدیل کامل فعلاً ویدئوی ورودی تا ۱۹۲۰×۱۰۸۰ (یا عمودی آن) را می‌پذیرد. استخراج صدا یا تغییر ظرف را امتحان کن.",
  mediaNoAudio:"فایل مسیر صوتی قابل استفاده ندارد.",mediaSame:"فرمت دیگری برای خروجی انتخاب کن یا بازهٔ برش را تعیین کن.",
  mediaRemuxRule:"تغییر ظرف سریع برای MOV با ویدئوی H.264 و صدای AAC یا بدون صدا در دسترس است.",
  mediaLocalLimit:"خروجی از سقف فضای این نشست بیشتر می‌شود. بازه یا کیفیت را کم کن یا نتایج قبلی را ذخیره و پاک کن.",
  mediaFailed:"تبدیل کامل نشد. بازه‌ای کوتاه‌تر یا وضوح پایین‌تر را امتحان کن.",
  mediaStop:"توقف تبدیل",mediaStopped:"تبدیل متوقف شد.",mediaVideoHint:"نسبت تصویر حفظ می‌شود و ویدئو بزرگ‌تر نمی‌شود.",
  mediaCopyAudio:"حفظ صدای AAC در صورت امکان",mediaCopyHint:"برای کل مسیر AAC، بیت‌ریت فایل اصلی حفظ می‌شود."
 },
 en:{
  audioTools:"Audio tools",audioDesc:"Convert and trim MP3, M4A and WAV",videoTools:"Video tools",
  videoDesc:"Extract audio, compress and export MP4",audioConvert:"Convert audio",extractAudio:"Extract audio",
  videoConvert:"Convert or compress MP4",videoRemux:"Quick container change to MP4",
  onDevice:"On-device processing • No upload",mediaLoading:"Preparing the local engine or inspecting the file…",
  mediaFirstLoad:"Preparing the local engine… About 35 MB is downloaded if it is not cached.",
  mediaDownload:"The first use may download about 35 MB for the conversion engine.",
  mediaFormat:"This container or codec is unsupported in the first release.",mediaCorrupt:"Could not read the audio or video information.",
  mediaEngine:"Could not load the local engine. Check your internet connection and try again.",
  mediaFilePage:"Open the hosted HameYar page to use audio and video tools.",
  mediaInputSize:"Input is limited to 32 MB for audio and 48 MB for video.",
  mediaRange:"Enter a time range within the file's duration.",mediaStart:"Start (seconds)",mediaEnd:"End (seconds)",
  mediaEndHint:"Leave the end blank to use the rest of the file.",mediaDuration:"Duration",mediaSeconds:"seconds",
  mediaBitrate:"Bitrate (kbps)",mediaHeight:"Output resolution",mediaEstimate:"Estimated output size",
  mediaTotal:"Estimated total",mediaNoEstimate:"Select a compatible file for an estimate.",
  mediaEstimateHint:"Actual size may vary. Allow about this much free space on your device to save the output.",
  mediaQuota:"Browser storage quota is low. Choose a smaller output or save and clear older files.",
  mediaTooLong:"Select a range of up to 10 minutes for this operation.",
  mediaVideoLong:"Select a range of up to 60 seconds for full video conversion.",
  mediaResolution:"Full conversion supports input up to 1920×1080 or its portrait equivalent. Try audio extraction or a container change.",
  mediaNoAudio:"This file has no usable audio track.",mediaSame:"Choose a different output format or a trim range.",
  mediaRemuxRule:"Quick container change supports MOV with H.264 video and AAC audio, or without audio.",
  mediaLocalLimit:"The output would exceed this session's storage limit. Shorten the range, lower the quality, or save and clear older results.",
  mediaFailed:"Conversion did not finish. Try a shorter range or lower resolution.",
  mediaStop:"Stop conversion",mediaStopped:"Conversion stopped.",mediaVideoHint:"Aspect ratio is preserved and video is never enlarged.",
  mediaCopyAudio:"Keep AAC audio when possible",mediaCopyHint:"Copying the full AAC track keeps its original bitrate."
 }
};

let mediaWorker, pendingMedia, mediaCancelled=false, mediaConverting=false, mediaChecking=false;

function closeMediaWorker(reason="mediaStopped"){
 mediaWorker?.terminate();
 mediaWorker=null;
 if(pendingMedia){
  clearTimeout(pendingMedia.timer);
  pendingMedia.reject(Error(reason));
  pendingMedia=null;
 }
}

function mediaRequest(operation,file,settings){
 if(location.protocol==="file:")return Promise.reject(Error("mediaFilePage"));
 const starting=!mediaWorker;
 if(starting){
  try{mediaWorker=new Worker(new URL("media-worker.js",location.href));}
  catch{return Promise.reject(Error("mediaEngine"));}
  mediaWorker.onerror=()=>closeMediaWorker("mediaEngine");
  mediaWorker.onmessage=({data})=>{
   if(!pendingMedia)return;
   const {timer,resolve,reject}=pendingMedia;
   pendingMedia=null;clearTimeout(timer);
   if(data.error)reject(Error(data.error));
   else resolve(data.value);
  };
 }
 return new Promise((resolve,reject)=>{
  const timeout=starting?(operation==="probe"?640000:940000):operation==="probe"?45000:300000;
  const timer=setTimeout(()=>closeMediaWorker(operation==="probe"?"mediaEngine":"mediaFailed"),timeout);
  pendingMedia={resolve,reject,timer};
  try{mediaWorker.postMessage({operation,file,settings});}
  catch{closeMediaWorker("mediaEngine");}
 });
}

function mediaSignature(bytes){
 const text=new TextDecoder("latin1").decode(bytes);
 if(text.startsWith("RIFF")&&text.slice(8,12)==="WAVE")return "wav";
 if(text.startsWith("ID3")||(bytes[0]===255&&(bytes[1]&0xe0)===0xe0))return "mp3";
 if(bytes[0]===0x1a&&bytes[1]===0x45&&bytes[2]===0xdf&&bytes[3]===0xa3&&text.includes("webm"))return "webm";
 if(["ftyp","moov","mdat","wide"].includes(text.slice(4,8)))return text.slice(8,12)==="qt  "||text.slice(4,8)==="wide"?"mov":"mp4";
 return "";
}

async function inspectMedia(file,container){
 const isGenerated=generatedFiles.has(file);
 if(!isGenerated&&file.size>48*MB)throw Error("mediaInputSize");
 currentStatus=mediaWorker?"mediaLoading":"mediaFirstLoad";mediaChecking=true;render();
 let raw;
 try{raw=await mediaRequest("probe",file,{container});}
 finally{mediaChecking=false;}
 const video=raw.streams.find(track=>track.codec_type==="video"&&!track.disposition?.attached_pic);
 const audio=raw.streams.find(track=>track.codec_type==="audio");
 const duration=Number(raw.format.duration);
 if(!Number.isFinite(duration)||duration<=0)throw Error("mediaCorrupt");
 if(!video&&!audio)throw Error("mediaFormat");
 if(!isGenerated&&!video&&file.size>32*MB)throw Error("mediaInputSize");
 const actualContainer=container==="mp4"&&raw.format.tags?.major_brand==="qt  "?"mov":container;
 const type=video?actualContainer:actualContainer==="mp4"||actualContainer==="mov"?"m4a":actualContainer;
 if(!(video?["mp4","mov","webm"]:["mp3","m4a","wav"]).includes(type))throw Error("mediaFormat");
 const media={duration,audio,video,container:actualContainer};
 return {file,type,media,checked:true};
}

function mediaDuration(seconds){
 const whole=Math.floor(seconds);
 return number(Math.floor(whole/60))+":"+new Intl.NumberFormat(lang==="fa"?"fa-IR":"en",{
  minimumIntegerDigits:2,useGrouping:false
 }).format(whole%60);
}

function mediaRangeFor(item,options){
 const duration=item.media.duration;
 const start=Number(latinDigits(options.start||"0"));
 const end=options.end?Number(latinDigits(options.end)):duration;
 if(!Number.isFinite(start)||!Number.isFinite(end)||start<0||end>duration+.005||start>=end)throw Error("mediaRange");
 return {start,end:Math.min(end,duration),duration:Math.min(end,duration)-start};
}

function mediaPlan(action,item){
 const {audio,video,container,duration}=item.media;
 const options=mediaOptions[action];
 const range=mediaRangeFor(item,options);
 if(action==="videoRemux"){
  if(container!=="mov"||video?.codec_name!=="h264"||(audio&&audio.codec_name!=="aac"))throw Error("mediaRemuxRule");
  if(duration>600)throw Error("mediaTooLong");
  return {format:"mp4",range,copy:true,estimate:Math.ceil(item.file.size*1.025)};
 }
 if(action==="videoConvert"){
  if(range.duration>60.05)throw Error("mediaVideoLong");
  const parts=[video.width,video.height].map(Number).sort((a,b)=>b-a);
  if(!parts.every(n=>n>=2)||parts[0]>1920||parts[1]>1080)throw Error("mediaResolution");
  const height=Number(options.height);
  const bitrate=height===480?1200:2200;
  const estimate=Math.ceil(range.duration*(bitrate+(audio?128:0))*125*1.065+4096);
  return {format:"mp4",range,height,bitrate,estimate};
 }
 if(!audio)throw Error("mediaNoAudio");
 if(range.duration>600.05)throw Error("mediaTooLong");
 const {format}=options;
 if(action==="audioConvert"&&item.type===format&&!range.start&&range.end===duration)throw Error("mediaSame");
 const bitrate=Number(options.bitrate), channels=Number(audio.channels)===1?1:2;
 const full=!range.start&&range.end===duration;
 const sourceBitrate=Number(audio.bit_rate);
 const copy=action==="extractAudio"&&options.copyAudio&&format==="m4a"&&audio.codec_name==="aac"&&full&&sourceBitrate>0;
 const bytesPerSecond=format==="wav"?44100*channels*2:copy?sourceBitrate/8:bitrate*125;
 const estimate=Math.ceil(range.duration*bytesPerSecond*(format==="wav"?1:1.045)+2048);
 return {format,range,bitrate,channels,estimate,copy};
}

function mediaOutputBudget(){
 const retained=new Set([...results,...completedFiles,...files].map(entry=>entry.file));
 return 96*MB-[...retained].reduce((sum,file)=>sum+(generatedFiles.has(file)?file.size:0),0);
}

function mediaControls(panel,action,run,footer){
 const options=mediaOptions[action];
 const privacy=document.createElement("strong");
 privacy.className="media-privacy";privacy.textContent=t("onDevice");panel.append(privacy);
 if(action==="audioConvert"||action==="extractAudio"){
  const formats=action==="audioConvert"?["mp3","m4a","wav"]:["mp3","m4a"];
  const formatField=dropdown("formatLabel",formats.map(key=>[key,formatName(key)]),options.format,value=>{
   options.format=value;
   render();
   $("category-panel").querySelector("select[data-media-format]")?.focus({preventScroll:true});
  });
  formatField.querySelector("select").dataset.mediaFormat="";
  panel.append(formatField);
  if(options.format!=="wav"){
   panel.append(dropdown("mediaBitrate",["64","128","192"].map(value=>[value,number(Number(value))]),options.bitrate,value=>{options.bitrate=value;update();}));
  }
  if(action==="extractAudio"&&options.format==="m4a"){
   panel.append(check("mediaCopyAudio",options.copyAudio,value=>{options.copyAudio=value;update();}));
   const hint=document.createElement("small");hint.textContent=t("mediaCopyHint");panel.append(hint);
  }
 }
 if(action==="videoConvert"){
  panel.append(dropdown("mediaHeight",[["480","480p"],["720","720p"]],options.height,value=>{options.height=value;update();}));
  const hint=document.createElement("small");hint.textContent=t("mediaVideoHint");panel.append(hint);
 }
 if(action!=="videoRemux"){
  for(const [key,label] of [["start","mediaStart"],["end","mediaEnd"]]){
   const field=numeric(0,86400,options[key],value=>{options[key]=value;update();});
   field.step="0.1";field.inputMode="decimal";
   panel.append(labelControl(label,field));
  }
  const hint=document.createElement("small");hint.textContent=t("mediaEndHint");panel.append(hint);
 }
 const estimate=document.createElement("div");
 estimate.className="media-estimate";estimate.setAttribute("aria-live","polite");panel.append(estimate);
 const footerEstimate=document.createElement("small");
 footerEstimate.className="media-footer-estimate";footer.append(footerEstimate);
 function update(){
  const heading=document.createElement("strong"), list=document.createElement("ul"), note=document.createElement("small");
  heading.textContent=t("mediaEstimate");
  let total=0,valid=0;
  const items=eligible(action);
  for(const item of items){
   const row=document.createElement("li"),name=document.createElement("bdi"),value=document.createElement("span");
   name.textContent=item.name;
   try{
    const plan=mediaPlan(action,item);
    if(plan.estimate>mediaOutputBudget())throw Error("mediaLocalLimit");
    total+=plan.estimate;valid++;
    value.textContent="≈ "+fileSize(plan.estimate);
   }catch(error){
    value.textContent=t(error.message)||t("mediaFailed");value.className="media-warning";
   }
   row.append(name,value);list.append(row);
  }
  note.textContent=items.length?t("mediaEstimateHint"):t("mediaNoEstimate")+" "+t("mediaDownload");
  if(valid&&total>mediaOutputBudget())note.textContent=t("mediaLocalLimit");
  estimate.replaceChildren(heading);
  if(list.childElementCount)estimate.append(list);
  if(valid){
   const sum=document.createElement("p");sum.textContent=t("mediaTotal")+" ≈ "+fileSize(total);estimate.append(sum);
   if(total<=mediaOutputBudget()){
    navigator.storage?.estimate?.().then(({quota,usage})=>{
     if(note.isConnected&&Number.isFinite(quota)&&Number.isFinite(usage)&&quota-usage<total){
      note.textContent=t("mediaQuota");
     }
    }).catch(()=>{});
   }
  }
  estimate.append(note);
  footerEstimate.hidden=busy||!valid;
  footerEstimate.textContent=valid?t("mediaTotal")+" ≈ "+fileSize(total):"";
  run.disabled=busy||!valid||total>mediaOutputBudget();
 }
 update();
}

async function convertMedia(action,item){
 const plan=mediaPlan(action,item),maxBytes=mediaOutputBudget();
 if(plan.estimate>maxBytes)throw Error("mediaLocalLimit");
 const data=await mediaRequest("convert",item.file,{
  ...plan,maxBytes,container:item.media.container,
  audio:item.media.audio?.index,video:item.media.video?.index
 });
 return [{
  blob:new Blob([data],{type:mediaMime[plan.format]}),
  name:stem(item.name)+"-"+(action==="extractAudio"?"audio":"hameyar")+"."+plan.format,
  label:formatName(item.type)+" → "+formatName(plan.format)
 }];
}
