import assert from 'node:assert/strict';
import {barPlot,makeBarChart} from '../src/examples/delivery-infographic/chart-data';
import {eightDistrictsChart,regionalChart} from '../src/examples/delivery-infographic/chart-samples';
import {createDataBarChartScene} from '../src/examples/delivery-infographic/chart-scene';
import {deliveryData} from '../src/examples/delivery-infographic/data';

const fromValues=(values:readonly number[])=>({...regionalChart,categories:values.map((value,i)=>({
  id:`c${i}`,label:`Пункт ${i+1}`,value,
}))});
const cases=[
  {id:'legacy',data:fromValues(deliveryData.categories.map(c=>c.value))},
  {id:'four',data:regionalChart},
  {id:'eight',data:eightDistrictsChart},
  {id:'one',data:fromValues([0.75])},
  {id:'zero',data:fromValues([0,0,-0,0])},
  {id:'tie',data:fromValues([5,4,5])},
  {id:'signed-fraction',data:fromValues([-2.5,0,3.75])},
  {id:'negative-only',data:fromValues([-36,-12])},
  {id:'large',data:fromValues([-12000000000,400000000000,180000000000])},
  {id:'finite-extremes',data:fromValues([-Number.MAX_VALUE,0,Number.MAX_VALUE])},
  {id:'subnormal',data:fromValues([-Number.MIN_VALUE,Number.MIN_VALUE])},
];

for(const {id,data} of cases) {
  const model=makeBarChart(data);
  assert.equal(model.bars.length,data.categories.length,id);
  assert.deepEqual(model.bars.map(b=>b.id),data.categories.map(c=>c.id),id);
  assert.equal(model.ticks.filter(t=>t.value===0).length,1,id);
  assert.equal(model.ticks.find(t=>t.value===0)!.y,model.baseline);
  const amplitude=Math.max(1e-323, ...data.categories.map(c=>Math.abs(c.value)));
  const max=Math.max(0,...data.categories.map(c=>c.value/amplitude));
  const min=Math.min(0,...data.categories.map(c=>c.value/amplitude));
  for (const [i,bar] of model.bars.entries()) {
    const source=data.categories[i];
    assert.equal(bar.label,source.label);
    assert.equal(bar.value,source.value===0?0:source.value);
    assert(bar.center-bar.width/2>=barPlot.left && bar.center+bar.width/2<=barPlot.right,id);
    if(bar.value!==0){
      const expected=(bar.value/amplitude)/(max-min)*(barPlot.bottom-barPlot.top);
      assert(Math.abs(model.baseline-bar.end-expected)<1e-8,id);
    } else assert.equal(bar.end,model.baseline,id);
    if(i>0) assert(bar.center-model.bars[i-1].center>=bar.width,id);
  }
  for(const [i,tick] of model.ticks.entries()) {
    assert(tick.y>=barPlot.top-1e-9&&tick.y<=barPlot.bottom+1e-9,id);
    if(i>0) assert(model.ticks[i-1].y-tick.y>=36,id);
  }
}
assert.deepEqual(makeBarChart(regionalChart).bars.map(b=>b.labelValue),['−2,5','0','3,75','6,25']);
assert.deepEqual(makeBarChart({...regionalChart,locale:'en-US',categories:fromValues([-12500,8250.75]).categories})
  .bars.map(b=>b.labelValue),['−12,500','8,250.75']);
assert.equal(makeBarChart(eightDistrictsChart).maximumId,null);
assert.equal(makeBarChart(fromValues([0])).maximumId,null);
assert.equal(makeBarChart(fromValues([-36,-12])).maximumId,'c1');

assert.throws(()=>makeBarChart(fromValues([])),/от 1 до 8/);
assert.throws(()=>makeBarChart(fromValues(Array(9).fill(1))),/от 1 до 8/);
assert.throws(()=>makeBarChart(fromValues([NaN])),/конечного/);
assert.throws(()=>makeBarChart(fromValues([Infinity])),/конечного/);
assert.throws(()=>makeBarChart({...regionalChart,categories:[{id:'one',label:'Пункт'}]}),/конечного/);
assert.throws(()=>makeBarChart({...regionalChart,categories:[{id:'one',label:'Пункт',value:'60'}]}),/конечного/);
assert.throws(()=>makeBarChart({...regionalChart,categories:[{id:'dup',label:'A',value:1},{id:' dup ',label:'B',value:2}]}),/Повторяется ID/);
assert.throws(()=>makeBarChart({...regionalChart,source:''}),/source/);
assert.throws(()=>makeBarChart({...regionalChart,unit:''}),/unit/);
assert.throws(()=>makeBarChart({...regionalChart,locale:'fr-FR'}),/locale/);
assert.throws(()=>makeBarChart({...regionalChart,categories:[{id:'too-long',label:'Ш'.repeat(57),value:1}]}),/label/);
const scene=createDataBarChartScene(eightDistrictsChart);
assert.equal(scene.pose(0).growth,0);
assert(scene.pose(2.875).growth>0&&scene.pose(2.875).growth<1);
assert.deepEqual(scene.pose(9),scene.pose(287/24));
assert.equal(scene.pose(9).details,1);
console.log(`PASS ${cases.length} bar chart datasets, exact labels, signed scale, validity and frame holds`);
