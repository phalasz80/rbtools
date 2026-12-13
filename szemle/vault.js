/* Local encrypted credential vault. The password and plaintext token are never persisted. */
export const VAULT_KEY="rbtools.szemle.encrypted-token.v1";
const ITERATIONS=600000;
const enc=new TextEncoder(),dec=new TextDecoder("utf-8",{fatal:true});
const context=enc.encode("rbtools/szemle/token/v1");
const b64=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes)));
function unb64(value,expected,max){
 if(typeof value!=="string"||value.length>max||!/^[A-Za-z0-9+/]+={0,2}$/.test(value))throw Error("Érvénytelen mentett kulcs.");
 const bytes=Uint8Array.from(atob(value),c=>c.charCodeAt(0));
 if(expected!==null&&bytes.length!==expected)throw Error("Érvénytelen mentett kulcs.");
 return bytes;
}
function cryptoAPI(){
 if(!globalThis.isSecureContext||!globalThis.crypto?.subtle)throw Error("Titkosított tároláshoz biztonságos HTTPS-kapcsolat szükséges.");
 return globalThis.crypto;
}
async function keyFrom(password,salt){
 const subtle=cryptoAPI().subtle;
 const material=await subtle.importKey("raw",enc.encode(password),"PBKDF2",false,["deriveKey"]);
 return subtle.deriveKey({name:"PBKDF2",salt,iterations:ITERATIONS,hash:"SHA-256"},material,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
}
export async function sealToken(token,password){
 if(typeof password!=="string"||password.length<12)throw Error("A feloldó jelszó legalább 12 karakter legyen.");
 if(typeof token!=="string"||!token.trim()||token.length>2048)throw Error("Érvénytelen token.");
 const c=cryptoAPI(),salt=c.getRandomValues(new Uint8Array(16)),iv=c.getRandomValues(new Uint8Array(12));
 const key=await keyFrom(password,salt);
 const data=await c.subtle.encrypt({name:"AES-GCM",iv,additionalData:context,tagLength:128},key,enc.encode(token));
 return JSON.stringify({v:1,kdf:"PBKDF2-SHA256",iterations:ITERATIONS,cipher:"AES-256-GCM",salt:b64(salt),iv:b64(iv),data:b64(data)});
}
export async function openToken(serialized,password){
 try{
   if(typeof serialized!=="string"||serialized.length>5000||typeof password!=="string"||!password)throw Error();
   const v=JSON.parse(serialized);
   if(v.v!==1||v.kdf!=="PBKDF2-SHA256"||v.iterations!==ITERATIONS||v.cipher!=="AES-256-GCM")throw Error();
   const salt=unb64(v.salt,16,24),iv=unb64(v.iv,12,16),data=unb64(v.data,null,2800);
   if(data.length<17||data.length>2064)throw Error();
   const key=await keyFrom(password,salt);
   const clear=await cryptoAPI().subtle.decrypt({name:"AES-GCM",iv,additionalData:context,tagLength:128},key,data);
   const token=dec.decode(clear);
   if(!token.trim()||token.length>2048)throw Error();
   return token;
 }catch(e){throw Error("A mentett kulcs nem oldható fel: hibás jelszó, sérült mentés vagy nem elérhető titkosítás.");}
}
