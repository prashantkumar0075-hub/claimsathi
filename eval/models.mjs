import { pipeline, AutoTokenizer, AutoModelForCausalLM, Tensor } from '@huggingface/transformers';
import fs from 'node:fs';
const [,, id, dtype] = process.argv;
const cases = JSON.parse(fs.readFileSync('eval/router-cases.json','utf8'));
const TOOLS = {
 explain:'explain why one particular bill item or amount was cut',
 totals:'add up how much the insurer, the hospital or the patient must pay',
 whatif:'recalculate the claim with a different room, room limit or hospital billing',
 deadlines:'tell the dates and time limits for replies and complaints',
 letter:'write a letter or email to the insurer or hospital',
 office:'find the ombudsman office, address or phone for a city',
 rule:'show the IRDAI rule or the meaning of an insurance term'
};
const names = Object.keys(TOOLS), L='ABCDEFG';
const t0=Date.now();
const tok = await AutoTokenizer.from_pretrained(id);
const model = await AutoModelForCausalLM.from_pretrained(id,{dtype,device:'cpu'});
console.log('LOADED',id,dtype,((Date.now()-t0)/1000).toFixed(1)+'s');
const ids = [...L].map(c=>{const a=tok.encode(c,{add_special_tokens:false});return a[a.length-1]});
const shots = [["Why is the bandage not paid?","explain"],["paise kab tak aayenge","deadlines"],["What is a co-payment?","rule"],["If the room was 3000, then?","whatif"]];
let ok=0,ms=0;const wrong=[];
for (const [q,exp] of cases){
  const sys='You route questions about a health insurance claim to one tool. Reply with the letter of the tool only.\n'+names.map((n,i)=>`${L[i]}. ${TOOLS[n]}`).join('\n');
  const messages=[{role:'system',content:sys}];
  for(const [a,b] of shots){messages.push({role:'user',content:a},{role:'assistant',content:L[names.indexOf(b)]});}
  messages.push({role:'user',content:q});
  const inputs=tok.apply_chat_template(messages,{add_generation_prompt:true,return_dict:true,enable_thinking:false});
  const s=Date.now(); const out=await model.generate({...inputs,max_new_tokens:1,do_sample:false,return_dict_in_generate:false,output_scores:false,logits_processor:[]});
  // full logits via forward
  const f=await model(inputs); const [b,n,v]=f.logits.dims; const last=f.logits.data.slice((n-1)*v,n*v);
  ms+=Date.now()-s;
  let best=0; ids.forEach((id,i)=>{if(last[id]>last[ids[best]])best=i});
  if(names[best]===exp)ok++; else wrong.push(q+' -> '+names[best]+' (want '+exp+')');
}
console.log(`ROUTER ${ok}/${cases.length} avg ${(ms/cases.length/2).toFixed(0)}ms`); wrong.forEach(w=>console.log('  x',w));
const facts=[
 ['Why did they cut money on the medicines?','tool result: item=Pharmacy; billed=₹31,480; insurer cut=₹11,805; verdict=wrong cut, insurer must pay it back; reason=the room-rent percentage cut (37.5%) was applied to medicines, and IRDAI circular of 11 June 2020 does not allow it on pharmacy'],
 ['total kitna wapas milega','tool result: insurer must pay back=₹28,384; hospital should reverse=₹2,950; patient bears=₹45,650'],
 ['By when should the insurer reply?','tool result: letter date=26 Dec 2026; insurer must resolve by=9 Jan 2027 (14 days); if not, complain on Bima Bharosa']
];
for(const [q,f] of facts){
  const messages=[{role:'system',content:'You help a patient in India understand their insurance claim. Answer in one or two short, plain English sentences using only the tool result. Never add facts or numbers.'},{role:'user',content:`${q}\n\n${f}`}];
  const inputs=tok.apply_chat_template(messages,{add_generation_prompt:true,return_dict:true,enable_thinking:false});
  const s=Date.now(); const out=await model.generate({...inputs,max_new_tokens:90,do_sample:false});
  const n=out.dims[1]-inputs.input_ids.dims[1];
  console.log('ANSWER',((Date.now()-s)/n).toFixed(0)+'ms/tok |',tok.decode(out.slice(null,[inputs.input_ids.dims[1],null])[0]??out[0],{skip_special_tokens:true}).replace(/\n/g,' '));
}
