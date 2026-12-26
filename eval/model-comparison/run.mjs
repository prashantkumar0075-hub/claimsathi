import { pipeline, AutoTokenizer, AutoModelForCausalLM } from '@huggingface/transformers';
import fs from 'node:fs';
const [,, kind, id, dtype] = process.argv;
const cases = JSON.parse(fs.readFileSync('eval/router-cases.json','utf8'));
const ex = JSON.parse(fs.readFileSync('eval/model-comparison/router-examples.json','utf8'));
const D = {
 explain:'Explain why one particular bill item or amount was cut, and whether the cut is right',
 totals:'Add up how much the insurer, the hospital or the patient must pay',
 whatif:'Recalculate the claim with a different room rent, room limit or hospital billing',
 deadlines:'Give the dates and time limits for replies, complaints and escalation',
 letter:'Write a letter or email to the insurer or the hospital',
 office:'Find the insurance ombudsman office, its address or phone number, for a city',
 rule:'Show the IRDAI rule or explain the meaning of an insurance term'
};
let ok=0, ms=0; const wrong=[];
if (kind==='emb'){
  const f = await pipeline('feature-extraction', id, {dtype});
  const pre = /e5/.test(id)?'query: ':'';
  const rows=[]; for(const [k,v] of Object.entries(ex)) for(const t of [...v, D[k]]) rows.push([k,t]);
  const opt={pooling:/granite/.test(id)?'cls':'mean',normalize:true};
  const E=(await f(rows.map(r=>pre+r[1]),opt)).tolist();
  for(const [q,want] of cases){const s=Date.now();const v=(await f(pre+q,opt)).tolist()[0];ms+=Date.now()-s;
    const sc=E.map((e,i)=>[rows[i][0],e.reduce((a,x,j)=>a+x*v[j],0)]).sort((a,b)=>b[1]-a[1]);
    const vote={}; sc.slice(0,5).forEach(([k,x],i)=>vote[k]=(vote[k]||0)+Math.exp(x*12));
    const got=Object.entries(vote).sort((a,b)=>b[1]-a[1])[0][0];
    if(got===want)ok++; else wrong.push(`${q} -> ${got} (want ${want})`);}
} else {
  const tok=await AutoTokenizer.from_pretrained(id); const model=await AutoModelForCausalLM.from_pretrained(id,{dtype,device:'cpu'});
  const tools=Object.entries(D).map(([name,description])=>({type:'function',function:{name,description,parameters:{type:'object',properties:{about:{type:'string',description:'The item, city or term asked about'}},required:[]}}}));
  const run=async(messages,o)=>{const inp=tok.apply_chat_template(messages,{add_generation_prompt:true,return_dict:true,enable_thinking:false,...(o.tools?{tools}:{})});const out=await model.generate({...inp,max_new_tokens:o.n,do_sample:false});const L=inp.input_ids.dims[1];return tok.decode(out.slice(null,[L,null]).tolist()[0],{skip_special_tokens:false}).replace(/\n/g,' ')};
  for(const [q,want] of cases){const s=Date.now();const r=await run([{role:'system',content:'You help a patient with a health insurance claim that is already loaded. Always answer by calling exactly one function.'},{role:'user',content:q}],{tools:true,n:32});ms+=Date.now()-s;
    const got=Object.keys(D).map(k=>[k,r.search(new RegExp('\\b'+k+'\\b'))]).filter(x=>x[1]>=0).sort((a,b)=>a[1]-b[1])[0]?.[0];
    if(got===want)ok++; else wrong.push(`${q} -> ${got} | ${r.slice(0,90)}`);}
  for(const [q,f] of [
   ['Why did they cut money on the medicines?','Item: Pharmacy. Billed: ₹31,480. Insurer cut: ₹11,805. Verdict: the cut is wrong and the insurer must pay it back. Reason: the insurer applied the 37.5% room-rent percentage to medicines, and the IRDAI circular of 11 June 2020 does not allow that for pharmacy.'],
   ['total kitna wapas milega','The insurer must pay back ₹28,384. The hospital should reverse ₹2,950. ₹45,650 is the patient\'s own share.'],
   ['By when should the insurer reply?','Letter sent on 26 Dec 2026. The insurer must resolve it by 9 Jan 2027, which is 14 days. After that the patient can complain on Bima Bharosa.']])
   console.log('ANSWER',(await run([{role:'system',content:'Answer the question in one or two short sentences of simple English. Use only the facts given. Keep every amount and date exactly as written.'},{role:'user',content:`Facts: ${f}\n\nQuestion: ${q}`}],{n:90})).slice(0,420));
}
console.log(`ROUTER ${id} ${dtype} ${ok}/${cases.length} avg ${(ms/cases.length).toFixed(0)}ms`); wrong.forEach(w=>console.log('  x',w));
