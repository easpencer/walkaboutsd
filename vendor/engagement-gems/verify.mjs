import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
const root=new URL("./",import.meta.url);
const manifest=JSON.parse(readFileSync(new URL("source.json",root),"utf8"));
for(const [file,expected] of Object.entries(manifest.files)){
 const bytes=readFileSync(new URL(file,root));
 const actual=createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
 if(actual!==expected.blob)throw Error("Engagement Gems artifact differs from pinned upstream: "+file);
}
console.log("Engagement Gems "+manifest.version+" source verified: "+manifest.commit);
