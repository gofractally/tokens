import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync, symlinkSync, mkdtempSync, rmSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const W=dirname(fileURLToPath(import.meta.url));
const out=resolve(process.argv[2]);
const sdk=process.env.PSIDK_HOME;
const lock=JSON.parse(readFileSync('pside.lock'));
const profile=readdirSync(join(sdk,'profiles')).map(id=>join(sdk,'profiles',id,'ide','units')).find(root=>{
   const path=join(root,'network/sdk/units.lock');
   return existsSync(path)&&JSON.parse(readFileSync(path)).sdk===lock.sdk;
});
if(!profile)throw Error('Install the psidk units SDK in pside.lock');
const kit=mkdtempSync(join(W,'kit-'));
try {
 // Materialize the installed SDK profile and its logical asset aliases.
 const {aliases,files}=JSON.parse(readFileSync(join(profile,'network/sdk/unit-inventory.json')));
 for (const [name,sha] of Object.entries(files)){
   const from=(name in aliases)?join(sdk,'ide',aliases[name]):join(profile,name);
   const to=join(kit,name);
   mkdirSync(dirname(to),{recursive:true});
   if (/\.m?js$/.test(name)){
     const data=readFileSync(from);
     if(createHash('sha256').update(data).digest('hex')!==sha) throw Error('SDK mismatch '+name);
     writeFileSync(to,data);
   }else symlinkSync(from,to);
 }
 const {projectPlan}=await import(kit+'/app-plan.mjs');
 const {staticOutput}=await import(kit+'/app-kit.mjs');
 const {buildUnitWeb}=await import(kit+'/network/unit-web.mjs');
 const names=execFileSync('git',['ls-files','-z','--cached','--others','--exclude-standard'],{encoding:'utf8'}).split('\0').filter(name=>name&&existsSync(name)&&/^(ui\/|site\/|appstore\/|rust\/|deps\/|app\.toml$|profile\.json$|pside\.lock$|dependencies\.lock$|network\.json$)/.test(name)&&!name.includes('/target/'));
 const project=new Map(names.map(path=>[path,new Uint8Array(readFileSync(path))]));
 const {app}=projectPlan(project);
 const site=staticOutput(app,project);
 await buildUnitWeb(project,site,console.log);
 // The SDK emits ./app.js and ./app.css. The wallet also serves nested
 // routes such as /token/2, so serve both assets from the service root.
 const index=new TextDecoder().decode(site.get('site/index.html'));
 site.set('site/index.html',new TextEncoder().encode(index.replace('src="./app.js"', 'src="/app.js"').replace('href="./app.css"', 'href="/app.css"')));
 if(!site.has('site/app.js')||!site.has('site/approve.js'))throw Error('missing wallet or approval output');
 for(const [name,data] of site){
    if(!name.startsWith('site/'))continue;
    const dest=join(out,name.slice(5));
    mkdirSync(dirname(dest),{recursive:true});
    writeFileSync(dest,data);
    console.log(createHash('sha256').update(data).digest('hex').slice(0,12),data.length,name);
 }
} finally {
 rmSync(kit,{recursive:true,force:true});
}
