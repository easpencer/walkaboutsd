import {readFile,writeFile,realpath} from 'node:fs/promises';
import {resolve,dirname,relative,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildMediaReview} from '../lib/walkabout/media-location.mjs';
const [draftFile,metadataFile,outputFile]=process.argv.slice(2);
if(!draftFile||!metadataFile||!outputFile){console.error('Usage: node scripts/review-walkabout-media.mjs <private-drafts.json> <exiftool.json> <private-review.json>');process.exit(1)}
try{
 const repo=await realpath(fileURLToPath(new URL('..',import.meta.url)));
 const output=resolve(await realpath(dirname(resolve(outputFile))),resolve(outputFile).split(/[\\/]/).at(-1));
 const rel=relative(repo,output);
 if(rel===''||(!rel.startsWith('..'+(process.platform==='win32'?'\\':'/'))&&rel!=='..'&&!isAbsolute(rel)))throw Error('Review output must be outside the public repository');
 const drafts=JSON.parse(await readFile(draftFile,'utf8')).drafts;
 const metadata=JSON.parse(await readFile(metadataFile,'utf8'));
 const review=buildMediaReview(drafts,metadata);
 await writeFile(output,JSON.stringify({schemaVersion:1,review},null,2)+'\n',{flag:'wx',mode:0o600});
 console.log('Prepared '+review.length+' private post reviews; no content published.');
}catch(e){console.error(e.message);process.exitCode=1}
