import {transferChecks} from '../src/examples/case-transfer/weight-motion';
import {pageChecks} from '../src/examples/last-page/motion';

// Add the moving contacts to the fixed, authored checkpoints. The checked
// frame cannot drift away from a retimed attack when the example is edited.
export function currentContacts(key:string){
 switch(key){
  case 'case-transfer-heavy':return transferChecks('heavy');
  case 'case-transfer-light':return transferChecks('light');
  case 'last-page':return pageChecks();
  default:return [];
 }
}
