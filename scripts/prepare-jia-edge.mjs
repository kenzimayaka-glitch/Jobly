import {createRequire} from 'node:module'
import {copyFileSync,mkdirSync} from 'node:fs'
import {dirname,join} from 'node:path'
const root=dirname(createRequire(import.meta.url).resolve('@echogarden/espeak-ng-emscripten'))
const out='public/jia/espeak-0.3.5'
mkdirSync(out,{recursive:true})
for(const asset of ['espeak-ng.js','espeak-ng.data','COPYING','README.md'])copyFileSync(join(root,asset),join(out,asset))
