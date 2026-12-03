import { put, get } from '@vercel/blob';
import { randomBytes, timingSafeEqual, createHash } from 'node:crypto';
const fields=['title','subtitle','bouquet','spotify','photo','songTitle','artist','youtube','songNote','shy','letter','date','place','when','dateEnabled','activities','times'];
const hash=x=>createHash('sha256').update(x).digest();
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store'); res.setHeader('X-Content-Type-Options','nosniff');
 try {
  if(req.method==='POST'){
   const secret=process.env.CREATE_PASSWORD;
   if(!secret||secret.length<12)return res.status(503).json({error:'CREATE_PASSWORD (12+ тэмдэгт) тохируулна уу.'});
   const body=typeof req.body==='string'?JSON.parse(req.body):req.body;
   if(typeof body?.password!=='string'||!timingSafeEqual(hash(body.password),hash(secret)))return res.status(401).json({error:'Нууц үг буруу.'});
   const source=body.payload;if(!source||typeof source!=='object')return res.status(400).json({error:'Урилгын мэдээлэл дутуу.'});
   const payload={};for(const k of fields){const v=source[k]??'';if(typeof v!=='string'||v.length>(k==='photo'?800000:2000))return res.status(400).json({error:'Мэдээллийн хэмжээ хэтэрсэн.'});payload[k]=v;}
   if(payload.photo&&!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(payload.photo))return res.status(400).json({error:'Зургийн формат буруу.'});
   const id=randomBytes(16).toString('hex');
   await put(`invites/${id}.json`,JSON.stringify(payload),{access:'private',addRandomSuffix:false,contentType:'application/json'});
   return res.status(201).json({id});
  }
  if(req.method==='GET'){
   const id=req.query.id;if(typeof id!=='string'||!/^[a-f0-9]{32}$/.test(id))return res.status(400).json({error:'Invalid ID'});
   const result=await get(`invites/${id}.json`,{access:'private'});
   if(result?.statusCode!==200)return res.status(404).json({error:'Not found'});
   const payload=await new Response(result.stream).json();return res.status(200).json(payload);
  }
  res.setHeader('Allow','GET, POST');return res.status(405).json({error:'Method not allowed'});
 }catch(e){console.error('Invite API:',e.name);return res.status(500).json({error:'Vercel Blob холболт эсвэл серверийн алдаа. Storage тохиргоог шалгана уу.'});}
}
