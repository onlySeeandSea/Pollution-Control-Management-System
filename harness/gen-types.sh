#!/bin/bash
cd "$(dirname "$0")" && node gen-lucide.mjs >/dev/null && node -e "
const fs=require('fs');const names=fs.readFileSync('shims/lucide-react.ts','utf8').match(/export const (\w+)/g).map(s=>s.split(' ')[2]);
fs.writeFileSync('types/lucide.d.ts','declare module \"lucide-react\" {\n  export type LucideIcon = (props: { className?: string; [k: string]: any }) => any;\n'+names.map(n=>'  export const '+n+': LucideIcon;').join('\n')+'\n}\n');"
