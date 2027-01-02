// Run with node --test tests/studio.test.cjs. All providers are local test doubles.
const test=require("node:test");
const assert=require("node:assert/strict");
test("Studio requires email confirmation and a verified TOTP session",async t=>{
  const sdk=require("@supabase/supabase-js");
  const id="00000000-0000-0000-0000-000000000001";
  const owner="owner@example.test", origin="https://portfolio.example.test";
  const env={SUPABASE_URL:"https://auth.example.test",SUPABASE_PUBLISHABLE_KEY:"test",STUDIO_OWNER_EMAIL:owner};
  const previous={...process.env};
  Object.assign(process.env,env);
  t.after(()=>{for(const k in env) if(previous[k]===undefined)delete process.env[k];else process.env[k]=previous[k]});
  const oldId="00000000-0000-0000-0000-000000000002";
  let factors=[],enrollments=0,confirmed=false;
  const user={id,email:owner,email_confirmed_at:"2026-01-01",factors};
  const auth={
    signInWithOtp:async input=>{assert.equal(input.options.shouldCreateUser,false);return {}},
    verifyOtp:async()=>({data:{user,session:{access_token:"first",expires_in:3600}}}),
    getUser:async()=>({data:{user}}),
    getClaims:async token=>({data:{claims:{sub:id,amr:[{method:"otp"}],aal:token==="second"?"aal2":"aal1"}}})
  };
  const path=require.resolve("@supabase/supabase-js"), original=require.cache[path].exports;
  require.cache[path].exports={createClient:()=>({auth})};
  const handler=require("../api/studio.js");
  require.cache[path].exports=original;
  t.mock.method(global,"fetch",async (url,options)=>{
    const p=url.pathname;
    if(p.endsWith("/rub_studio_verified"))return Response.json(confirmed);
    if(p.endsWith("/factors")){
      enrollments++;
      factors.push({id,factor_type:"totp",friendly_name:"ru.b Studio",status:"unverified"});
      return Response.json({id,totp:{qr_code:"<svg></svg>"}});
    }
    if(p.endsWith("/challenge"))return Response.json({id:"test-challenge"});
    if(p.endsWith("/verify")){
      if(JSON.parse(options.body).code!=="123456")return Response.json({},{status:422});
      const selected=factors.find(f=>p.includes(f.id));
      selected.status="verified";
      confirmed=selected.id===id;
      return Response.json({access_token:"second",expires_in:3600});
    }
    if(p.endsWith("/logout"))return new Response(null,{status:204});
    throw Error("Unexpected service");
  });
  async function request(action,cookie="",code="123456"){
    const res={headers:{},statusCode:200,setHeader(k,v){this.headers[k]=v},status(s){this.statusCode=s;return this},json(v){this.body=v}};
    await handler({method:"POST",headers:{host:"portfolio.example.test",origin,"content-type":"application/json",cookie},body:{action,email:owner,code}},res);
    return {status:res.statusCode,body:res.body,cookie:res.headers["Set-Cookie"]||""};
  }
  assert.equal((await request("send")).status,200);
  const pending=await request("verify");
  assert.match(pending.body.qr,/^data:image\/svg/);
  assert.match(pending.cookie,/HttpOnly; Secure; SameSite=Strict; Max-Age=300/);
  assert.equal((await request("read",pending.cookie)).status,401);
  assert.equal((await request("totp",pending.cookie,"234567")).status,422);
  const done=await request("totp",pending.cookie);
  assert.equal(done.status,200);
  assert.match(done.cookie,/Max-Age=3600/);
  assert.equal((await request("verify")).body.qr,undefined);
  assert.equal(enrollments,1);
  factors.splice(0,factors.length,{id:oldId,factor_type:"totp",friendly_name:"PERCEPTION",status:"verified"});
  const transfer=await request("verify");
  assert.equal(transfer.body.migrate,true);
  assert.equal(transfer.body.qr,undefined);
  const pairing=await request("totp",transfer.cookie);
  assert.match(pairing.body.qr,/^data:image\/svg/);
  assert.equal((await request("read",pairing.cookie)).status,401);
  const active=await request("totp",pairing.cookie);
  assert.equal(active.body.ok,true);
  assert.equal(confirmed,true);
  const repeat=await request("verify");
  assert.equal(repeat.body.migrate,false);
  assert.equal(repeat.body.qr,undefined);
  assert.equal((await request("totp",repeat.cookie)).body.ok,true);
  assert.equal(enrollments,2);
  assert.match((await request("logout",done.cookie)).cookie,/Max-Age=0/);
});