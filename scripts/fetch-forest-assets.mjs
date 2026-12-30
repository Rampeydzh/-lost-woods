import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
execFileSync('python3',[fileURLToPath(new URL('./fetch-forest-assets.py',import.meta.url))],{stdio:'inherit'});
