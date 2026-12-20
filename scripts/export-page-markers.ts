import {pageMarkers} from '../src/examples/last-page/motion';
console.log(JSON.stringify(pageMarkers(Number(process.argv[2]??0)),null,2));
