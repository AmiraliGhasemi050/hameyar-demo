"use strict";

// Unmodified single-thread core from @ffmpeg/core 0.13.0 (GPL-2.0-or-later).
// Only the two engine assets are fetched. Files are mounted inside this worker.
const engineRoots=[
 "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.13.0/dist/umd/",
 "https://unpkg.com/@ffmpeg/core@0.13.0/dist/umd/"
];
const engineIntegrity={
 "ffmpeg-core.js":"sha384-iX2gGhf9QJ+RE01yS8Zw8XHUAJZfT+D7xqjLQ/6ySEzusTgEFqq0b3TfJ1Nc+xhl",
 "ffmpeg-core.wasm":"sha384-cj5YYytQGVP1I5dy9rEeZDgb/A8/DtqCwdxNsWXVtWLXUdGvd+VjJs/AiPHTcpTd"
};
const fetchAsset=self.fetch.bind(self);
const source="/input/source";
const probeOutput="/probe.json";
const durationOutput="/duration.txt";
const demuxers={mp3:"mp3",wav:"wav",mp4:"mov",mov:"mov",webm:"matroska"};
let core;

async function fetchEngine(asset){
 for(const root of engineRoots){
  try{
   const response=await fetchAsset(root+asset,{
    integrity:engineIntegrity[asset],credentials:"omit",referrerPolicy:"no-referrer",
    signal:AbortSignal.timeout?.(asset.endsWith(".wasm")?300000:14000)
   });
   if(response.ok)return response;
  }catch{}
 }
 throw Error("mediaEngine");
}

async function loadCore(){
 if(core)return core;
 const loader=URL.createObjectURL(await (await fetchEngine("ffmpeg-core.js")).blob());
 const wasmURL=engineRoots[0]+"ffmpeg-core.wasm";
 try{
  importScripts(loader);
  self.fetch=(resource,init)=>String(resource)===wasmURL?fetchEngine("ffmpeg-core.wasm"):fetchAsset(resource,init);
  core=await createFFmpegCore({mainScriptUrlOrBlob:loader+"#"+btoa(JSON.stringify({wasmURL}))});
  core.FS.mkdir("/input");
  return core;
 }catch{core=null;throw Error("mediaEngine");}
 finally{self.fetch=fetchAsset;URL.revokeObjectURL(loader);}
}

function unlinkIfPresent(path){
 if(core.FS.analyzePath(path).exists)core.FS.unlink(path);
}

function inspectInput(container){
 return ["-protocol_whitelist","file","-f",demuxers[container],"-probesize","4194304","-analyzeduration","5000000"];
}

async function runProbe(path,input=[]){
 try{
  const status=await core.ffprobe("-v","error",...input,"-show_entries",
   "format=duration,bit_rate:stream=index,codec_type,codec_name,width,height,channels,bit_rate:stream_disposition=attached_pic:format_tags=major_brand",
   "-of","json","-i",path,"-o",probeOutput);
  if(status!==0)throw Error("mediaCorrupt");
  return JSON.parse(core.FS.readFile(probeOutput,{encoding:"utf8"}));
 }finally{core.reset();unlinkIfPresent(probeOutput);}
}

async function inputDuration(container){
 try{
  const status=await core.exec("-v","error",...inspectInput(container),"-i",source,
   "-map","0:v:0?","-map","0:a:0?","-c","copy","-t","601",
   "-progress",durationOutput,"-nostats","-f","null","-");
  if(status!==0)return 0;
  const text=core.FS.readFile(durationOutput,{encoding:"utf8"});
  const times=[...text.matchAll(/^out_time_us=(\d+)$/gm)];
  const duration=Number(times.at(-1)?.[1])/1000000;
  return duration>0&&duration<600.5?duration:0;
 }finally{core.reset();unlinkIfPresent(durationOutput);}
}

function conversionArgs(plan,path){
 const args=["-hide_banner","-v","error","-xerror",...inspectInput(plan.container),"-threads","1"];
 if(plan.range.start)args.push("-ss",String(plan.range.start));
 args.push("-i",source);
 if(!plan.copy)args.push("-t",String(plan.range.duration));
 args.push("-map_metadata","-1","-map_chapters","-1");
 if(plan.format==="mp4"){
  args.push("-map","0:"+plan.video);
  if(plan.audio!==undefined)args.push("-map","0:"+plan.audio);
  if(plan.copy)args.push("-c","copy");
  else{
   const long=Math.round(plan.height*16/9);
   const scale="scale=w='min(iw,if(gte(iw,ih),"+long+","+plan.height+
    "))':h='min(ih,if(gte(iw,ih),"+plan.height+","+long+"))':force_original_aspect_ratio=decrease:force_divisible_by=2";
   args.push("-vf",scale,"-fpsmax","30","-c:v","libx264","-preset","ultrafast","-threads:v","1",
    "-pix_fmt","yuv420p","-b:v",plan.bitrate+"k","-maxrate",plan.bitrate+"k","-bufsize",plan.bitrate*2+"k");
   if(plan.audio!==undefined)args.push("-c:a","aac","-b:a","128k","-ac","2");
  }
  args.push("-movflags","+faststart");
 }else{
  args.push("-map","0:"+plan.audio,"-vn");
  if(plan.copy)args.push("-c:a","copy");
  else{
   const codec={mp3:"libmp3lame",m4a:"aac",wav:"pcm_s16le"}[plan.format];
   args.push("-c:a",codec,"-ar","44100","-ac",String(plan.channels));
   if(plan.format!=="wav")args.push("-b:a",plan.bitrate+"k");
  }
  if(plan.format==="m4a")args.push("-movflags","+faststart");
 }
 args.push("-fs",String(Math.floor(plan.maxBytes)),path);
 return args;
}

async function convert(plan){
 const output="/output."+plan.format;
 try{
  const status=await core.exec(...conversionArgs(plan,output));
  core.reset();
  if(status!==0||!core.FS.analyzePath(output).exists)throw Error("mediaFailed");
  const {size}=core.FS.stat(output);
  if(!size||size>plan.maxBytes)throw Error("mediaLocalLimit");
  const info=await runProbe(output,["-protocol_whitelist","file"]);
  const duration=Number(info.format.duration);
  // FFmpeg's size limit can stop encoding with a success exit code.
  if(!Number.isFinite(duration)||duration+Math.min(.3,plan.range.duration*.2)<plan.range.duration){
   throw Error(size>=plan.maxBytes-65536?"mediaLocalLimit":"mediaFailed");
  }
  return core.FS.readFile(output);
 }finally{core.reset();unlinkIfPresent(output);}
}

self.onmessage=async({data:{operation,file,settings}})=>{
 let mounted=false;
 try{
  await loadCore();
  core.FS.mount(core.FS.filesystems.WORKERFS,{blobs:[{name:"source",data:file}]},"/input");
  mounted=true;
  if(operation==="probe"){
   const value=await runProbe(source,inspectInput(settings.container));
   if(!Number(value.format.duration))value.format.duration=await inputDuration(settings.container);
   self.postMessage({value});
  }else{
   const value=await convert(settings);
   self.postMessage({value},[value.buffer]);
  }
 }catch(error){
  const allowed=["mediaEngine","mediaCorrupt","mediaLocalLimit","mediaFailed"];
  const key=allowed.includes(error.message)?error.message:operation==="probe"?"mediaCorrupt":"mediaFailed";
  self.postMessage({error:key});
 }finally{
  if(mounted)core.FS.unmount("/input");
 }
};
