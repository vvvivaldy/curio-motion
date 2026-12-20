import {inspectChimes} from '../src/examples/chime-bench/inspection';
const result=inspectChimes();
console.log(JSON.stringify(result,null,2));
if(result.findings.some(item=>item.severity==='violation'))process.exitCode=1;
