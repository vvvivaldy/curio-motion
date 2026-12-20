import {posix} from 'node:path';
import ts from 'typescript';

// A new source file is private until explicitly assigned to a layer here.
const core=list=>list.split(/\s+/).map(name=>'core/'+name+'.ts');
export const layers={
  math:core('arm-motion attention camera constraints contacts contour events eye frame3 gait gesture grip handling hinge '+
    'kinematics limb paper-visibility perspective profile-walk relations relaxed-arm run secondary spatial spring '+
    'stair-solid surface-clearance time trajectory views walk-leg'),
  diagnostics:core('framing motion-inspection readability'),
  pixi:core('graphics-frame objects paper-fill stage'),
  remotion:['remotion/create-scene.tsx'],
  audio:['audio/choice.ts','audio/scene-sound.ts','audio/spatial.ts','audio/timeline.ts'],
  'audio/remotion':['audio/track.tsx','audio/spatial-clip.tsx'],
};
export const stem=file=>file.replace(/(?:\.d\.ts|\.tsx?|\.js)$/,'');
const owners=new Map(Object.entries(layers).flatMap(([layer,paths])=>paths.map(file=>[stem(file),layer])));
const local={
  math:[],diagnostics:['math'],pixi:['math','diagnostics'],remotion:['pixi'],
  audio:[],'audio/remotion':['audio'],
};
const react=['react','react/jsx-runtime','react-dom','remotion'];
const peers={pixi:['pixi.js'],remotion:react,'audio/remotion':react};

// Use the same graph policy on emitted JS and declarations (including import() types).
// Only literal module references are rewritten, never text in comments or strings.
export function checkImports(file,code){
  const layer=owners.get(stem(file));
  if(!layer)throw Error('Unclassified module '+file);
  const source=ts.createSourceFile(file,code,ts.ScriptTarget.ES2022,true);
  const inserts=[];
  function check(ref){
    if(!ref||!ts.isStringLiteral(ref))throw Error(file+' needs literal module specifiers');
    const id=ref.text;
    if(id.startsWith('./')||id.startsWith('../')){
      const path=posix.join(posix.dirname(file),id);
      const target=owners.get(path.replace(/\.js$/,''));
      if(target && (target===layer||local[layer].includes(target))){
        if(!id.endsWith('.js'))inserts.push(ref.end-1);
        return;
      }
    }else if(peers[layer]?.includes(id))return;
    throw Error(`Import not allowed in ${file}: ${id}`);
  }
  function visit(node){
    if((ts.isImportDeclaration(node)||ts.isExportDeclaration(node))&&node.moduleSpecifier)check(node.moduleSpecifier);
    if(ts.isImportTypeNode(node))check(node.argument.literal);
    if(ts.isCallExpression(node)){
      if(node.expression.kind===ts.SyntaxKind.ImportKeyword)check(node.arguments[0]);
      if(ts.isIdentifier(node.expression)&&node.expression.text==='require')throw Error(file+' cannot use require');
    }
    ts.forEachChild(node,visit);
  }
  visit(source);
  for(const at of inserts.reverse())code=code.slice(0,at)+'.js'+code.slice(at);
  return code;
}
