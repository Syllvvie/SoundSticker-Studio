import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {injectWhatsAppExif,parseWebpInfo,readWebpChunks} from './vendor/wa-sound-sticker/src/webp.js';
const run=promisify(execFile);
export async function videoInfo(path){const {stdout}=await run('ffprobe',['-v','error','-show_streams','-of','json',path],{timeout:15000});return JSON.parse(stdout).streams.find(s=>s.codec_type==='video'&&!s.disposition?.attached_pic);}
export async function animate(path,dir,{start,duration,fit,meta,stream}){
 const out=join(dir,'animated.webp');
 for(const [fps,q] of [[15,65],[12,45],[10,30],[8,18],[6,8],[4,3]]){
 const vf=fit==='cover'?'scale=512:512:force_original_aspect_ratio=increase,crop=512:512':'scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000';
 await run('ffmpeg',['-y','-v','error','-ss',String(start),'-i',path,'-map',`0:${stream.index}`,'-t',String(Math.min(duration,29.98)),'-an','-vf',`fps=${fps},${vf},format=rgba`,'-c:v','libwebp_anim','-loop','0','-q:v',String(q),'-threads','2',out],{timeout:120000});
 const buf=injectWhatsAppExif(await readFile(out),meta);const frames=readWebpChunks(buf).filter(c=>c.fourcc==='ANMF');
 if(frames.length<2)throw Error('O trecho não contém quadros animados suficientes. Escolha outro trecho.');
 if(buf.length<=950000)return {webpBuffer:buf,...parseWebpInfo(buf),frames:frames.length,visualMs:frames.reduce((n,c)=>n+c.data.readUIntLE(12,3),0)};
 }
 throw Error('Animação acima de 950 KB. Escolha um trecho menor.');
}
