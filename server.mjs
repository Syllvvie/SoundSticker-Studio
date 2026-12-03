import {animate,videoInfo} from './animation.mjs';
import express from 'express';
import multer from 'multer';
import QRCode from 'qrcode';
import makeWASocket,{useMultiFileAuthState,proto,jidNormalizedUser,fetchLatestBaileysVersion,DisconnectReason,Browsers} from '@whiskeysockets/baileys';
import {installSoundStickerCodec,sendSoundSticker,transcodeToStickerWebp,buildWhatsAppStickerMeta,transcodeToWhatsAppOpus,readWebpChunks,downloadSoundSticker,createSoundSticker,extractWhatsAppExifMeta,extractSoundStickerInfo,scanWireFields,injectWhatsAppExif} from 'wa-sound-sticker';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,rm,stat,readFile,writeFile,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash,randomBytes} from 'node:crypto';
const run=promisify(execFile), app=express();
let prepared;

let sock, status='Desconectado', qr='', busy=false, connecting=false;
installSoundStickerCodec(proto);
const upload=multer({dest:tmpdir(),limits:{fileSize:200*1024**2,files:2}});
app.use((req,res,next)=>{if(req.headers.host!=='127.0.0.1:3030'||(req.headers.origin&&req.headers.origin!=='http://127.0.0.1:3030'))return res.sendStatus(403);next()});
app.use((req,res,next)=>{res.set('Cache-Control','no-store');next()});
app.use(express.static('public'));
app.get('/status',(req,res)=>res.json({status,qr,busy}));
async function connect(attempt=0){
 connecting=true; qr=''; status='Consultando versão do protocolo';
 try{
 const {state,saveCreds}=await useMultiFileAuthState('auth');
 const {version}=await fetchLatestBaileysVersion();
 console.log('Versão do protocolo:',version.join('.'));
 const current=makeWASocket({auth:state,version,browser:Browsers.ubuntu('Chrome')});
 sock=current; status='Aguardando QR Code';
 current.ev.on('creds.update',saveCreds);
 current.ev.on('connection.update',async u=>{
 if(sock!==current)return;
 if(u.qr){try{qr=await QRCode.toDataURL(u.qr);status='Escaneie o QR Code'}catch(e){status='Erro no QR: '+e.message}}
 if(u.connection==='open'){status='Conectado';qr='';connecting=false}
 if(u.connection==='close'){
 const err=u.lastDisconnect?.error, code=err?.output?.statusCode;
 console.error('Conexão encerrada:',code,err?.message);
 qr='';connecting=false;
 status='Falha de conexão: '+(code??'sem código')+' — '+(err?.message??'sem detalhe');
 if(code===DisconnectReason.restartRequired&&attempt<2){connecting=true;setTimeout(()=>connect(attempt+1),1000)}
 }
 });
 }catch(e){connecting=false;status='Erro: '+e.message;console.error(e)}
}
app.post('/connect',(req,res)=>{if(!connecting&&status!=='Conectado')void connect();res.json({ok:true})});
app.post('/prepare',upload.fields([{name:'image',maxCount:1},{name:'audio',maxCount:1}]),async(req,res)=>{
 const files=Object.values(req.files||{}).flat();let dir,owned=false;
 try{
 if(busy)throw Error('Aguarde a operação atual.');busy=true;owned=true;prepared=null;
 const audio=req.files?.audio?.[0],image=req.files?.image?.[0];if(!audio)throw Error('Selecione um áudio ou vídeo.');
 const seconds=Number(req.body.seconds),start=Number(req.body.start),rate=Number(req.body.rate);
 if(!Number.isFinite(seconds)||seconds<1||seconds>30||!Number.isFinite(start)||start<0||![32,48,64].includes(rate))throw Error('Configuração inválida.');
 dir=await mkdtemp(join(tmpdir(),'soundstudio-'));const ogg=join(dir,'audio.ogg'),png=join(dir,'image.png');
 await run('ffmpeg',['-y','-v','error','-ss',String(start),'-i',audio.path,'-t',String(Math.min(seconds,29.98)),'-map','0:a:0','-vn','-ac','1','-ar','48000','-c:a','libopus','-b:a',rate+'k','-vbr','off',ogg],{timeout:120000});
 const audioBuffer=await readFile(ogg);const duration=Number((await run('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',ogg])).stdout);
 if(!Number.isFinite(duration)||duration<0.1||duration>30||audioBuffer.length>950000)throw Error('Áudio fora dos limites. Verifique o início e a duração.');
 const soundSha256=createHash('sha256').update(audioBuffer).digest('base64');
 const meta=buildWhatsAppStickerMeta({packName:'SoundSticker Studio',publisher:'Studio',emojis:['🔊'],soundSha256});
 const fit=req.body.fit==='cover'?'cover':'contain';
 const stream=await videoInfo(audio.path);
 let sticker;
 if(!image&&stream){
 sticker=await animate(audio.path,dir,{start,duration,fit,meta,stream});
 }else{
 if(!image)throw Error('Selecione uma imagem personalizada para este áudio.');
 await run('ffmpeg',['-y','-v','error','-i',image.path,'-map','0:v:0','-frames:v','1',png],{timeout:60000});
 sticker=await transcodeToStickerWebp(png,{hasAudio:true,targetDurationSec:duration,maxVisualDurationSec:30,meta,fit});
 }
 if(sticker.webpBuffer.length>950000)throw Error('Imagem acima de 950 KB.');
 prepared={...sticker,audioBuffer,audioMimetype:'audio/ogg; codecs=opus',audioSeconds:Math.max(1,Math.round(duration)),soundSha256,emojis:['🔊'],duration,id:randomBytes(16).toString('hex')};
 res.json({id:prepared.id,duration,bytes:audioBuffer.length,webpBytes:sticker.webpBuffer.length,frames:sticker.frames||1,visualMs:sticker.visualMs||Math.round(duration*1000)});
 }catch(e){res.status(400).json({error:e.message})}finally{if(owned)busy=false;await Promise.allSettled(files.map(f=>rm(f.path,{force:true})));if(dir)await rm(dir,{recursive:true,force:true});}
});
app.get('/preview/:id/:kind',(req,res)=>{if(!prepared||req.params.id!==prepared.id)return res.sendStatus(404);if(req.params.kind==='audio')res.type('audio/ogg').send(prepared.audioBuffer);else if(req.params.kind==='image')res.type('image/webp').send(prepared.webpBuffer);else res.sendStatus(404)});
app.use(express.json({limit:'8kb'}));
app.post('/send',async(req,res)=>{let owned=false;try{if(busy)throw Error('Aguarde a operação atual.');if(status!=='Conectado'||!sock?.user)throw Error('Conecte o WhatsApp.');if(!prepared||req.body.id!==prepared.id||req.body.consent!==true)throw Error('Prepare a figurinha e confirme o envio.');busy=true;owned=true;const sent=await sendSoundSticker(sock,jidNormalizedUser(sock.user.id),prepared);res.json({ok:true,id:sent.messageId});}catch(e){res.status(400).json({error:e.message})}finally{if(owned)busy=false}});
app.use((err,req,res,next)=>res.status(400).json({error:err.message}));
app.listen(3030,'127.0.0.1',()=>console.log('SoundSticker Studio: http://127.0.0.1:3030'));
