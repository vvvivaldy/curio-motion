// Build a closed list of editable example modules from the same registry as
// the renderer. Nothing from a query parameter is passed to the filesystem.
import ts from 'typescript';
import {readFileSync, realpathSync,existsSync} from 'node:fs';
import {resolve,relative,dirname,sep} from 'node:path';

export function sourceIndex(root=process.cwd()){
 const base=resolve(root,'src/examples'), registry=resolve(base,'scenes.ts');
 const graph=new Map();
 function read(path){
  if(graph.has(path))return graph.get(path);
  if(realpathSync(path)!==path)throw Error('Viewer refuses linked source '+path);
  const tree=ts.createSourceFile(path,readFileSync(path,'utf8'),ts.ScriptTarget.Latest,true);
  const imports=new Map(),edges=new Set();
  for(const node of tree.statements){
   if(!(ts.isImportDeclaration(node)||ts.isExportDeclaration(node))||!node.moduleSpecifier)continue;
   const spec=node.moduleSpecifier.text;
   if(!spec.startsWith('.'))continue;
   const name=resolve(dirname(path),spec);
   if(!name.startsWith(base+sep))continue;
   const file=['.ts','.tsx','/index.ts','/index.tsx'].map(ext=>name+ext).find(existsSync);
   if(!file || !/^[a-zA-Z0-9_/-]+\.tsx?$/.test(relative(base,file).split(sep).join('/')))continue;
   edges.add(file);
   if(!ts.isImportDeclaration(node))continue;
   const clause=node.importClause;
   if(clause?.name)imports.set(clause.name.text,file);
   const names=clause?.namedBindings;
   if(names&&ts.isNamedImports(names))for(const n of names.elements)imports.set(n.name.text,file);
  }
  const value={tree,imports,edges};graph.set(path,value);return value;
 }
 const {tree,imports}=read(registry);
 const result=Object.create(null);
 for(const stmt of tree.statements){
  if(!ts.isVariableStatement(stmt))continue;
  for(const d of stmt.declarationList.declarations){
   if(d.name.getText()!=='scenes')continue;
   const entries=ts.isAsExpression(d.initializer)?d.initializer.expression:d.initializer;
   for(const prop of entries.properties){
    const files=new Set();
    function include(file){
     if(file===registry||files.has(file))return;
     files.add(file);
     for(const dep of read(file).edges)include(dep);
    }
    function visit(node){
     if(ts.isIdentifier(node)&&imports.has(node.text))include(imports.get(node.text));
     ts.forEachChild(node,visit);
    }
    visit(prop.initializer??prop.expression);
    const paths=[...files].map(file=>relative(base,file).split(sep).join('/'));
    const rank=p=>/\/(settings|data|constants)\.ts$/.test(p)?4:/sound|audio|foley/.test(p)?2:/motion|pose|timing|events/.test(p)?0:1;
    paths.sort((a,b)=>rank(a)-rank(b));
    if(prop.name){ result[prop.name.text]=paths; continue; }
    // A spread of Object.fromEntries(variants.map(...)) has no literal name.
    // Read the finite variant list, never infer a directory from a URL.
    const list=prop.expression.arguments[0].expression.expression.text;
    const source=imports.get(list);
    const decl=source&&read(source).tree.statements.filter(ts.isVariableStatement)
      .flatMap(stmt=>[...stmt.declarationList.declarations]).find(d=>d.name.getText()===list);
    let value=decl?.initializer;
    while(value&&(ts.isAsExpression(value)||ts.isSatisfiesExpression(value)))value=value.expression;
    if(!value||!ts.isArrayLiteralExpression(value))throw Error('Missing variant table '+list);
    for(const element of value.elements){
     const key=element.properties.find(p=>p.name?.text==='key')?.initializer;
     if(!key||!ts.isStringLiteral(key))throw Error('Expected a literal variant key');
     result[key.text]=paths;
    }
   }
  }
 }
 if(!Object.keys(result).length)throw Error('Missing examples registry');
 return result;
}

const id='virtual:curio-example-code';
export function viewerSources(){
 return {
  name:'curio-example-code',
  resolveId(name){if(name===id)return '\0'+id;},
  load(name){
   if(name!=='\0'+id)return;
   const index=sourceIndex();
   const files=new Set(Object.values(index).flat());
   for(const path of ['scenes.ts',...files])this.addWatchFile(resolve('src/examples',path));
   const loaders=[...files].map(path=>JSON.stringify(path)+':()=>import('+JSON.stringify('/src/examples/'+path+'?raw')+').then(m=>m.default)');
   return 'export const files='+JSON.stringify(index)+';export const load={'+loaders.join(',')+'}';
  },
 };
}
