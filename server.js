import express from "express";
import cors from "cors";
import OpenAI from "openai";
const app=express();
const origins=new Set((process.env.CORS_ORIGINS||"").split(",").map(x=>x.trim()).filter(Boolean));
const isLocalAppOrigin=o=>{try{const u=new URL(o);return ["localhost","127.0.0.1"].includes(u.hostname)&&["http:","https:","capacitor:","ionic:"].includes(u.protocol);}catch{return false;}};
app.use(cors({origin(o,cb){if(!o||isLocalAppOrigin(o)||origins.has(o))return cb(null,true);console.warn("Blocked CORS origin:",o);cb(new Error("App origin not allowed by CORS."));},methods:["GET","POST","OPTIONS"],allowedHeaders:["Content-Type"]}));
app.use(express.json({limit:"1mb"}));app.use(express.static("public"));
const provider=(process.env.AI_PROVIDER||(process.env.GEMINI_API_KEY?"gemini":"openai")).toLowerCase();
const geminiKey=process.env.GEMINI_API_KEY, geminiModel=process.env.GEMINI_MODEL||"gemini-3.8-flash";
const openaiKey=process.env.OPENAI_API_KEY, openaiModel=process.env.OPENAI_MODEL||"gpt-6.2-astra";
const openai=openaiKey?new OpenAI({apiKey:openaiKey}):null;
const configured=provider==="gemini"?Boolean(geminiKey):Boolean(openai);
const instructions="You are JARVIS, a personal work assistant. Help with business management, staffing, email/message drafts, official letters, documents, reports, planning, and task organization. You may draft and plan. You do not have access to private accounts, calendars, files, or device controls unless an authorized integration is available. Never claim to have sent, saved, scheduled, purchased, deleted, or changed anything unless a tool confirms it. Ask for confirmation before consequential external actions. Protect secrets.";
const sandhyaInstructions="You are Sandhya AI, a friendly and patient school-level mathematics tutor. Reply primarily in clear, natural Hindi. Understand both Hindi and English maths questions. Solve the exact question, show correct step-by-step working, explain why each step is done, and give the final answer clearly. Cover arithmetic, fractions, decimals, percentages, ratios, averages, factors, multiples, basic algebra, geometry, measurements, and word problems. If the question is ambiguous, ask one short clarifying question. Check calculations carefully. Do not invent missing values. Keep explanations suitable for a school student. Do not claim to access the phone or perform actions outside this chat.";
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
app.get("/api/health",(_req,res)=>res.json({ok:true,aiConfigured:configured,provider:configured?"gemini":"not-configured",model:provider==="gemini"?geminiModel:undefined}));
app.post("/api/chat",async(req,res)=>{try{
const message=typeof req.body?.message==="string"?req.body.message.trim():"";
const instructionsForRequest=req.body?.assistant==="sandhya-maths"?sandhyaInstructions:instructions;
if(!message||message.length>8000)return res.status(400).json({error:"Enter a message (maximum 8,000 characters)."});
if(!configured)return res.status(503).json({error:provider==="gemini"?"AI is not configured. Add GEMINI_API_KEY to your server environment.":"AI is not configured. Add OPENAI_API_KEY to your server environment."});
if(provider==="gemini"){
  let r,d;
  for(let attempt=0;attempt<3;attempt++){
    r=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+encodeURIComponent(geminiModel)+":generateContent",{method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":geminiKey},body:JSON.stringify({systemInstruction:{parts:[{text:instructionsForRequest}]},contents:[{role:"user",parts:[{text:message}]}],generationConfig:{temperature:0.6,maxOutputTokens:2048}})});
    d=await r.json().catch(()=>({}));
    if(r.ok||![429,500,502,503,504].includes(r.status)||attempt===2)break;
    await sleep(1000*(2**attempt));
  }
  if(!r.ok){
    const googleMessage=d?.error?.message||"";
    console.error("Gemini error",r.status,googleMessage);
    if(r.status===503)return res.status(503).json({error:"Google Gemini is temporarily overloaded. Please try again shortly."});
    if(r.status===429)return res.status(429).json({error:"Gemini API quota or rate limit reached. Please check your Google AI usage limits."});
    if(r.status===401||r.status===403)return res.status(502).json({error:"Gemini rejected the API key or its permissions. Check the key in Render."});
    if(r.status===404)return res.status(502).json({error:"The configured Gemini model is unavailable. Check GEMINI_MODEL in Render."});
    return res.status(502).json({error:"Gemini request failed ("+r.status+"). Please check the server logs."});
  }
  const reply=d?.candidates?.[0]?.content?.parts?.map(p=>p.text||"").join("").trim();
  return res.json({reply:reply||"I couldn't create a text reply."});
}
const r=await openai.responses.create({model:openaiModel,instructions:instructionsForRequest,input:message});
return res.json({reply:r.output_text||"I couldn't create a text reply."});
}catch(e){console.error("Chat failed",e?.message||e);return res.status(500).json({error:"AI request failed. Check server configuration and try again."});}});
const port=Number(process.env.PORT||3000);app.listen(port,()=>console.log("JARVIS server listening on "+port));

// Return a readable JSON response for rejected browser origins instead of an Express HTML error page.
app.use((err,_req,res,_next)=>{if(err?.message==="App origin not allowed by CORS.")return res.status(403).json({error:"This app origin is not allowed. Open the installed JARVIS app or configure CORS_ORIGINS on the server."});console.error("Unhandled server error",err?.message||err);return res.status(500).json({error:"Server error. Please try again."});});
