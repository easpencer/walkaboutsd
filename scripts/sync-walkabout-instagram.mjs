import {readFile,writeFile,realpath} from 'node:fs/promises';
import {resolve,dirname,basename,relative,isAbsolute,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {syncInstagram} from '../lib/walkabout/instagram-sync.mjs';
const output=process.argv[2];
if(!output){console.error('Usage: node scripts/sync-walkabout-instagram.mjs /private/instagram-snapshot.json');process.exit(1)}
try{
 const repo=await realpath(fileURLToPath(new URL('..',import.meta.url)));
 const target=resolve(await realpath(dirname(resolve(output))),basename(output));
 const rel=relative(repo,target);
 if(!isAbsolute(rel)&&rel!=='..'&&!rel.startsWith('..'+sep))throw Error('Snapshot must be outside public repository.');
 const vocabulary=JSON.parse(await readFile(new URL('../data/walkabout-caption-vocabulary.json',import.meta.url),'utf8'));
 const snapshot=await syncInstagram({token:process.env.WALKABOUT_INSTAGRAM_TOKEN,version:process.env.WALKABOUT_INSTAGRAM_GRAPH_VERSION,vocabulary});
 await writeFile(target,JSON.stringify(snapshot,null,2)+'\n',{flag:'wx',mode:0o600});
 console.log('Imported '+snapshot.drafts.length+' private drafts; no content published.');
}catch(e){console.error(e instanceof Error?e.message:'Instagram import failed.');process.exitCode=1}
