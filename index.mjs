import {Circuit,HeadlessCircuit} from 'digitaljs';
import {Vector3vl} from '3vl';
import $ from 'jquery';
import './style.css';

function savePath(storage, value, extension) {
 const entered = value.trim();
 const name = entered.split('/').at(-1);
 if (!name) throw Error('Enter a file name.');
 const absolute = /^(?:(?:webos|browser):)?\//.test(entered) ? entered : '/' + entered;
 return storage.path(absolute + (name.includes('.') ? '' : extension));
}

const gates={AND:['And','The output is on only when both inputs are on.'],OR:['Or','The output is on when either input is on.'],XOR:['Xor','The output is on when exactly one input is on.'],NAND:['Nand','The output is off only when both inputs are on.'],NOR:['Nor','The output is on only when both inputs are off.'],XNOR:['Xnor','The output is on when the inputs match.'],NOT:['Not','The output is the opposite of the input.']};
function gateExample(name){const single=name==='NOT',devices={a:{type:'Button',label:'A'},gate:{type:gates[name][0],label:single?'NOT A':`A ${name} B`,bits:1,...(single?{}:{inputs:2})},lamp:{type:'Lamp',label:'Output'}},connectors=[{from:{id:'a',port:'out'},to:{id:'gate',port:single?'in':'in1'}},{from:{id:'gate',port:'out'},to:{id:'lamp',port:'in'}}];if(!single){devices.b={type:'Button',label:'B'};connectors.push({from:{id:'b',port:'out'},to:{id:'gate',port:'in2'}});}return{devices,connectors,subcircuits:{}};}
const circuits={MUX4:['4-to-1 multiplexer','Select bits S1 S0 choose D0, D1, D2 or D3. The output follows the selected data input.'],DECODER:['2-to-4 decoder','When Enable is 1, the two address bits select exactly one output. When Enable is 0, all outputs are off.'],HALF_ADDER:['Half-adder','Adds two one-bit inputs. Sum is XOR; carry is AND.'],FULL_ADDER:['Full adder','Adds A, B, and Carry in. Sum is the low bit; Carry out is the high bit.'],MULTIPLEXER:['2-to-1 multiplexer','Select chooses whether A or B reaches the output.'],RIPPLE_ADDER:['2-bit ripple-carry adder','Adds A1 A0 and B1 B0. Read the result as Carry out, Sum1, Sum0; the low-bit carry feeds the high-bit adder.'],COMPARATOR:['2-bit comparator','Compares A1 A0 with B1 B0. The lamps show A > B, A = B, or A < B.']};
function exampleCircuit(name){
 if(!circuits[name])return gateExample(name);
 const devices={},connectors=[],device=(id,type,label,extra={})=>{devices[id]={type,label,...extra}},wire=(from,to,port)=>connectors.push({from:{id:from,port:'out'},to:{id:to,port}});
 if(name==='MUX4'){
  for(let i=0;i<4;i++)device('d'+i,'Button','D'+i);
  device('s1','Button','S1');device('s0','Button','S0');
  device('not1','Not','NOT S1',{bits:1});device('not0','Not','NOT S0',{bits:1});wire('s1','not1','in');wire('s0','not0','in');
  device('combine','Or','Selected data',{bits:1,inputs:4});device('out','Lamp','Output');
  for(let i=0;i<4;i++){const id='choice'+i;device(id,'And','Choose D'+i,{bits:1,inputs:3});wire('d'+i,id,'in1');wire(i&2?'s1':'not1',id,'in2');wire(i&1?'s0':'not0',id,'in3');wire(id,'combine','in'+(i+1));}
  wire('combine','out','in');return {devices,connectors,subcircuits:{}};
 }
 if(name==='DECODER'){
  device('enable','Button','Enable');device('a1','Button','A1');device('a0','Button','A0');
  device('not1','Not','NOT A1',{bits:1});device('not0','Not','NOT A0',{bits:1});wire('a1','not1','in');wire('a0','not0','in');
  for(let i=0;i<4;i++){const id='decode'+i;device(id,'And','Select '+i,{bits:1,inputs:3});device('out'+i,'Lamp','Y'+i);wire('enable',id,'in1');wire(i&2?'a1':'not1',id,'in2');wire(i&1?'a0':'not0',id,'in3');wire(id,'out'+i,'in');}
  return {devices,connectors,subcircuits:{}};
 }
 if(name==='COMPARATOR'){
  for(const id of ['a1','a0','b1','b0'])device(id,'Button',id.toUpperCase());
  for(const [id,label] of [['na1','NOT A1'],['na0','NOT A0'],['nb1','NOT B1'],['nb0','NOT B0']])device(id,'Not',label,{bits:1});
  for(const [id,label] of [['eq1','High bits equal'],['eq0','Low bits equal']])device(id,'Xnor',label,{bits:1,inputs:2});
  for(const [id,label] of [['highgt','A1 > B1'],['lowgt','A0 > B0'],['tiedgt','Equal high and A0 > B0'],['highlt','A1 < B1'],['lowlt','A0 < B0'],['tiedlt','Equal high and A0 < B0'],['equal','Both bits equal']])device(id,'And',label,{bits:1,inputs:2});
  device('gtgate','Or','A greater',{bits:1,inputs:2});device('ltgate','Or','A less',{bits:1,inputs:2});
  device('greater','Lamp','A > B');device('equals','Lamp','A = B');device('less','Lamp','A < B');
  for(const id of ['a1','a0','b1','b0'])wire(id,'n'+id,'in');
  for(const bit of ['1','0']){wire('a'+bit,'eq'+bit,'in1');wire('b'+bit,'eq'+bit,'in2')}
  wire('a1','highgt','in1');wire('nb1','highgt','in2');wire('a0','lowgt','in1');wire('nb0','lowgt','in2');wire('eq1','tiedgt','in1');wire('lowgt','tiedgt','in2');wire('highgt','gtgate','in1');wire('tiedgt','gtgate','in2');wire('gtgate','greater','in');
  wire('na1','highlt','in1');wire('b1','highlt','in2');wire('na0','lowlt','in1');wire('b0','lowlt','in2');wire('eq1','tiedlt','in1');wire('lowlt','tiedlt','in2');wire('highlt','ltgate','in1');wire('tiedlt','ltgate','in2');wire('ltgate','less','in');
  wire('eq1','equal','in1');wire('eq0','equal','in2');wire('equal','equals','in');return {devices,connectors,subcircuits:{}};
 }
 if(name==='RIPPLE_ADDER'){
  device('a1','Button','A1');device('a0','Button','A0');device('b1','Button','B1');device('b0','Button','B0');
  device('xor0','Xor','Low-bit sum',{bits:1,inputs:2});device('carry0','And','Low-bit carry',{bits:1,inputs:2});
  device('xor1','Xor','High-bit partial sum',{bits:1,inputs:2});device('sumgate','Xor','High-bit sum',{bits:1,inputs:2});
  device('carry1','And','High-bit carry',{bits:1,inputs:2});device('carry2','And','Ripple carry',{bits:1,inputs:2});device('carryout','Or','Carry out',{bits:1,inputs:2});
  device('sum1','Lamp','Sum1');device('sum0','Lamp','Sum0');device('carry','Lamp','Carry out');
  wire('a0','xor0','in1');wire('b0','xor0','in2');wire('xor0','sum0','in');wire('a0','carry0','in1');wire('b0','carry0','in2');
  wire('a1','xor1','in1');wire('b1','xor1','in2');wire('xor1','sumgate','in1');wire('carry0','sumgate','in2');wire('sumgate','sum1','in');
  wire('a1','carry1','in1');wire('b1','carry1','in2');wire('xor1','carry2','in1');wire('carry0','carry2','in2');wire('carry1','carryout','in1');wire('carry2','carryout','in2');wire('carryout','carry','in');
  return {devices,connectors,subcircuits:{}};
 }
 device('a','Button','A');device('b','Button','B');
 if(name==='HALF_ADDER'){
  device('xor','Xor','Sum gate',{bits:1,inputs:2});device('and','And','Carry gate',{bits:1,inputs:2});device('sum','Lamp','Sum');device('carry','Lamp','Carry');
  for(const gate of ['xor','and']){wire('a',gate,'in1');wire('b',gate,'in2')}wire('xor','sum','in');wire('and','carry','in');
 }else if(name==='FULL_ADDER'){
  device('cin','Button','Carry in');device('xor1','Xor','A XOR B',{bits:1,inputs:2});device('xor2','Xor','Sum gate',{bits:1,inputs:2});device('and1','And','A AND B',{bits:1,inputs:2});device('and2','And','Carry in AND partial sum',{bits:1,inputs:2});device('or','Or','Carry gate',{bits:1,inputs:2});device('sum','Lamp','Sum');device('carry','Lamp','Carry out');
  wire('a','xor1','in1');wire('b','xor1','in2');wire('xor1','xor2','in1');wire('cin','xor2','in2');wire('xor2','sum','in');wire('a','and1','in1');wire('b','and1','in2');wire('xor1','and2','in1');wire('cin','and2','in2');wire('and1','or','in1');wire('and2','or','in2');wire('or','carry','in');
 }else{
  device('select','Button','Select');device('not','Not','NOT Select',{bits:1});device('left','And','A when Select = 0',{bits:1,inputs:2});device('right','And','B when Select = 1',{bits:1,inputs:2});device('or','Or','Output gate',{bits:1,inputs:2});device('out','Lamp','Output');
  wire('select','not','in');wire('a','left','in1');wire('not','left','in2');wire('b','right','in1');wire('select','right','in2');wire('left','or','in1');wire('right','or','in2');wire('or','out','in');
 }
 return {devices,connectors,subcircuits:{}};
}
const exampleNames=[...Object.keys(gates),...Object.keys(circuits)];
const exampleLabel=name=>circuits[name]?.[0]||name;
const exampleDescription=name=>(circuits[name]||gates[name])[1];
const example=exampleCircuit('AND');

function matchesDefinition(actual,expected){
 if(expected===null||typeof expected!=='object')return actual===expected;
 if(!actual||typeof actual!=='object'||Array.isArray(actual)!==Array.isArray(expected))return false;
 const entries=Object.entries(expected);
 return Object.keys(actual).length===entries.length&&entries.every(([key,value])=>
  Object.hasOwn(actual,key)&&matchesDefinition(actual[key],value));
}

function recognizeExample(data){
 // Use the validated circuit contents. Filenames and JSON property or wire
 // order do not identify an example, and modified devices remain custom.
 if(Object.keys(data).some(key=>!['devices','connectors','subcircuits'].includes(key))
    ||!matchesDefinition(data.subcircuits??{},{}))return null;
 const destination=({to})=>JSON.stringify([to.id,to.port]);
 const wires=new Map(data.connectors.map(wire=>[destination(wire),wire]));
 return exampleNames.find(name=>{
  const expected=exampleCircuit(name);
  return matchesDefinition(data.devices,expected.devices)&&data.connectors.length===expected.connectors.length
   &&expected.connectors.every(wire=>matchesDefinition(wires.get(destination(wire)),wire));
 })??null;
}
const allowed=new Set(['Button','Lamp','And','Nand','Or','Nor','Xor','Xnor','Not','Repeater']);
// A label is presentation, not identity. Advanced circuits can reuse one; make
// every displayed input/output name unique so a truth table remains readable.
function ioNames(data){
 const entries=Object.entries(data.devices).filter(([,d])=>d.type==='Button'||d.type==='Lamp');
 const base=entries.map(([id,d])=>typeof d.label==='string'&&d.label.trim()?d.label:id),counts=new Map();
 for(const name of base)counts.set(name,(counts.get(name)||0)+1);
 const used=new Set(),names=new Map();entries.forEach(([id],i)=>{const raw=base[i],stem=counts.get(raw)>1?raw+' ['+id+']':raw;let name=stem,n=2;while(used.has(name))name=stem+' ('+(n++)+')';used.add(name);names.set(id,name)});return names;
}
function validate(data){
 if(!data||Array.isArray(data)||typeof data.devices!=='object'||!data.devices||Array.isArray(data.devices)||!Array.isArray(data.connectors)||Object.keys(data.devices).length>128||data.connectors.length>512)throw Error('Expected a circuit with at most 128 devices and 512 connections.');
 if(data.subcircuits&&Object.keys(data.subcircuits).length)throw Error('Subcircuits are not supported in this first version.');
 for(const device of Object.values(data.devices))if(!device||!allowed.has(device.type)||(device.bits!==undefined&&(!Number.isInteger(device.bits)||device.bits<1||device.bits>32))||(device.inputs!==undefined&&(!Number.isInteger(device.inputs)||device.inputs<1||device.inputs>8)))throw Error('Unsupported device or size. Use buttons, lamps and basic logic gates.');
 for(const device of Object.values(data.devices))if(device.propagation!==undefined&&(!Number.isInteger(device.propagation)||device.propagation<0||device.propagation>1024))throw Error('Gate propagation delay must be a whole number from 0 to 1024 ticks.');
 const children=new Map(Object.keys(data.devices).map(id=>[id,[]])),degree=new Map([...children.keys()].map(id=>[id,0])),driven=new Set();
 for(const link of data.connectors){const from=link?.from?.id,to=link?.to?.id;if(!children.has(from)||!children.has(to))throw Error('Connection references a missing device.');const source=data.devices[from],destination=data.devices[to],port=link.to.port,output=source.type!=='Lamp'&&link.from.port==='out',input=destination.type!=='Button'&&(['Lamp','Not','Repeater'].includes(destination.type)?port==='in':Array.from({length:destination.inputs??2},(_,i)=>'in'+(i+1)).includes(port));if(!output||!input)throw Error('Each connection must run from an existing output port to an existing input port.');if((source.bits??1)!==(destination.bits??1))throw Error('Connection widths do not match. Check the bits on connected devices.');const target=JSON.stringify([to,port]);if(driven.has(target))throw Error('An input has more than one connection. Connect only one output to each input.');driven.add(target);children.get(from).push(to);degree.set(to,degree.get(to)+1)}
 const ready=[...degree].filter(([,n])=>n===0).map(([id])=>id);let count=0;while(ready.length){const id=ready.pop();count++;for(const next of children.get(id)){degree.set(next,degree.get(next)-1);if(!degree.get(next))ready.push(next)}}if(count!==degree.size)throw Error('Feedback loops are not supported in this first version.');
}

// DigitalJS adds 30px around the drawing after every render. Recover that
// space on small screens without changing scale, pinching or panning.
function followDiagramWidth(stage,paper){
 let ready=false,disposed=false,width=0;
 function fit(){
  if(disposed||!ready||!stage.clientWidth)return;
  width=stage.clientWidth;
  const {sx,sy}=paper.scale();
  if(sx!==1||sy!==1)return;
  const {width:content}=paper.getFitToContentArea({allowNewOrigin:'any'});
  // Keep a little room for labels. Larger diagrams still scroll.
  const side=Math.max(6,Math.min(30,Math.floor((width-content)/2)));
  paper.fitToContent({allowNewOrigin:'any',padding:{left:side,right:side,top:30,bottom:30}});
 }
 function rendered(){ready=true;fit();}
 paper.on('render:done',rendered);
 const resize=new ResizeObserver(()=>{if(stage.clientWidth!==width)fit();});
 resize.observe(stage);
 return ()=>{disposed=true;resize.disconnect();paper.off('render:done',rendered);};
}

export function mount(host){
 const guest=host.session?.()?.public?.kind==='anonymous';
 let releaseDiagram;
 const operations=host.documentOperations;if(!operations)throw Error('Document operation service is required.');
 const {w}=host,{make,textButton,appInput}=host.ui,{workspaceMirrorContext,workspaceOwner}=host.storage,owner=workspaceOwner(),state=w.logic??={dirty:false,edits:0,path:null,version:null};w.ownerSub=owner;
 const body=make('div','window-content digital-logic'),bar=make('div','logic-toolbar'),status=make('p','logic-status'),stage=make('div','logic-stage'),fileWarning=make('p','logic-file-warning'),truthWarning=make('p','logic-truth-warning'),draftWarning=make('p','logic-draft-warning','The diagram shows the previous circuit. Select Run to update it.');stage.setAttribute('aria-label','Circuit simulation');status.setAttribute('role','status');for(const notice of [fileWarning,truthWarning,draftWarning]){notice.hidden=true;notice.setAttribute('role','status');}
 const advanced=document.createElement('details'),advancedTitle=make('summary','','Circuit JSON (advanced)'),editor=document.createElement('textarea');editor.setAttribute('aria-label','Circuit JSON');editor.value=JSON.stringify(example,null,2);advanced.className='logic-advanced';advanced.append(advancedTitle,make('p','logic-note','Edit the circuit definition, then select Run to update the diagram. Invalid changes do not replace the running circuit.'),editor);
 const path=appInput('Circuit save path','/Circuit.logic.json'),inputControls=make('div','logic-input-controls'),outputValues=make('p','logic-output-values');inputControls.setAttribute('role','group');inputControls.setAttribute('aria-label','Circuit inputs');outputValues.setAttribute('role','status');let circuit=null,paper=null,diagram=null,runningSource=null,runningExample=null,disposed=false,busy=false,unwatch=()=>{},watchSerial=0,checkSerial=0,unwatchTruth=()=>{},truthWatchSerial=0,truthCheckSerial=0,truthSerial=0,truthCSV=null,inputSubscriptions=[];
 const valid=()=>!disposed&&!host.signal.aborted&&owner===workspaceOwner(),tell=s=>{if(valid())status.textContent=s};
 if(['mirror','temporary'].includes(w.launchContext?.storage)&&w.launchContext.owner===owner&&w.launchContext.path)operations.setDocument('mirror:'+w.launchContext.path);else if(state.path&&state.version)operations.setDocument('mirror:'+state.path);
 let recoveryPath=null;const retry=textButton('Retry saved circuit',()=>{if(recoveryPath)void open(recoveryPath,{initialLoad:true});});retry.hidden=true;function clearRecovery(){recoveryPath=null;retry.hidden=true;}
 // The desktop close guard reads dirty; in-flight saves need protection
 // even when the circuit was clean when the operation began.
 function pendingSave(){const wasDirty=state.dirty,revision=state.edits;let committed=false;state.dirty=true;return {committed(){committed=true;},finish(){if(!committed&&state.edits===revision)state.dirty=wasDirty;}};}
 const updateDraftWarning=()=>{draftWarning.hidden=!circuit||editor.value===runningSource;};
 editor.addEventListener('input',()=>{state.dirty=true;state.edits++;clearTruth();updateDraftWarning();});
 function stop(){releaseDiagram?.();releaseDiagram=undefined;for(const [cell,event,listener] of inputSubscriptions)cell.off(event,listener);inputSubscriptions=[];inputControls.replaceChildren();inputControls.hidden=true;outputValues.textContent='';outputValues.hidden=true;try{circuit?.shutdown()}finally{paper?.remove();diagram?.remove();circuit=null;paper=null;diagram=null;runningSource=null;runningExample=null;updateDraftWarning();}}
 function showInputControls(active,data){
  const names=ioNames(data);
  inputControls.replaceChildren();
  for(const cell of active.getInputCells()){
   const bits=cell.get('bits'),label=names.get(String(cell.id))||String(cell.id);
   if(bits===1){
    const button=textButton('',()=>cell.toggleInput());button.type='button';
    const update=()=>{const value=cell.get('outputSignals')?.out?.toBin()?.toUpperCase()||'X';button.textContent=label+': '+value;button.setAttribute('aria-label',label+' input: '+(value==='1'?'on':value==='0'?'off':'undefined'));button.setAttribute('aria-pressed',String(value==='1'));};
    cell.on('change:outputSignals',update);inputSubscriptions.push([cell,'change:outputSignals',update]);update();inputControls.append(button);
   }else{
    const row=make('div','logic-bus-control'),field=appInput(label+' binary input',''),apply=textButton('Set '+label,()=>{const value=field.value.trim();if(!/^[01]+$/.test(value)||value.length>bits){tell('Enter 1 to '+bits+' binary digits (0 or 1) for '+label+'.');return;}cell.setInput(Vector3vl.fromBin(value.padStart(bits,'0'),bits));field.value=cell.get('outputSignals')?.out?.toBin()?.toUpperCase()||'X'.repeat(bits);tell(label+' set to '+field.value+' (binary).');});
    field.type='text';field.inputMode='numeric';field.maxLength=bits;field.spellcheck=false;field.autocomplete='off';row.append(make('span','',label+' ('+bits+' bits)'),field,apply);
    const update=()=>{if(document.activeElement!==field)field.value=cell.get('outputSignals')?.out?.toBin()?.toUpperCase()||'X'.repeat(bits);};cell.on('change:outputSignals',update);inputSubscriptions.push([cell,'change:outputSignals',update]);update();inputControls.append(row);
   }
  }
  inputControls.hidden=!inputControls.childElementCount;
  const outputs=active.getOutputCells();const updateOutputs=()=>{outputValues.textContent=outputs.map(cell=>(names.get(String(cell.id))||String(cell.id))+': '+(cell.getOutput()?.toBin()?.toUpperCase()||'X')).join(' · ');};
  for(const cell of outputs){cell.on('change:inputSignals',updateOutputs);inputSubscriptions.push([cell,'change:inputSignals',updateOutputs]);}outputValues.hidden=!outputs.length;if(outputs.length)updateOutputs();
 }

 function parse(source){if(source.length>250000)throw Error('Circuit JSON is too large.');const data=JSON.parse(source);validate(data);return data;}
 function run(){let next=null,nextPaper=null,candidate=null;try{const data=parse(editor.value),matched=recognizeExample(data);candidate=make('div','logic-diagram');stage.append(candidate);next=new Circuit({...data,subcircuits:{}},{layoutEngine:'dagre'});if(next.hasWarnings())throw Error('Connection widths do not match. Check the bits on connected devices');nextPaper=next.displayOn($(candidate));nextPaper.fixed(true);next.start();stop();circuit=next;paper=nextPaper;diagram=candidate;releaseDiagram=followDiagramWidth(stage,paper);runningSource=editor.value;runningExample=matched;examples.value=runningExample??'';showInputControls(circuit,data);updateDraftWarning();describe();next=null;nextPaper=null;candidate=null;tell('Simulation running locally. Use the input controls or the buttons in the diagram.');return true;}catch(e){try{next?.shutdown();nextPaper?.remove();candidate?.remove()}catch{}tell('Could not run circuit: '+e.message+'. The previous simulation is unchanged.');return false;}}
 let lastTruthSuggestion='/Truth-table.csv';
 function suggestTruthPath(project){if(truthPath.value!==lastTruthSuggestion)return;const slash=project.lastIndexOf('/');lastTruthSuggestion=project.slice(0,slash)+'/Truth-table.csv';truthPath.value=lastTruthSuggestion;}
 function clearTruth(){truthSerial++;truthCSV=null;operations.refresh();truthOutput.replaceChildren();truthDetails.open=false;truthButton.disabled=false;}
 async function truthTable(){
  const token=++truthSerial;let simulator;truthCSV=null;operations.refresh();truthButton.disabled=true;truthDetails.open=true;truthOutput.textContent='Calculating…';
  try{
   const data=parse(editor.value),entries=Object.entries(data.devices),inputs=entries.filter(([,d])=>d.type==='Button'),outputs=entries.filter(([,d])=>d.type==='Lamp');
   if(!inputs.length||inputs.length>6||!outputs.length||outputs.length>16||entries.some(([,d])=>d.bits!==undefined&&d.bits!==1))throw Error('Use 1–6 one-bit buttons, 1–16 one-bit lamps, and one-bit gates.');
   simulator=new HeadlessCircuit({...data,subcircuits:{}});if(simulator.hasWarnings())throw Error('Check circuit connections before building a truth table.');
   const table=document.createElement('table'),head=document.createElement('thead'),row=document.createElement('tr'),names=ioNames(data);
   for(const [id] of [...inputs,...outputs]){const th=document.createElement('th');th.scope='col';th.textContent=names.get(id);row.append(th)}head.append(row);table.append(head);const tbody=document.createElement('tbody');
   for(let value=0;value<2**inputs.length;value++){
    if(token!==truthSerial||!valid())return;const tr=document.createElement('tr');
    for(let i=0;i<inputs.length;i++){const bit=(value>>(inputs.length-1-i))&1;simulator.setInput(inputs[i][0],bit?Vector3vl.one:Vector3vl.zero);const td=document.createElement('td');td.textContent=String(bit);tr.append(td)}
    let steps=0;while(simulator.hasPendingEvents){if(++steps>4096)throw Error('The circuit did not settle.');await simulator.updateGatesNext();if(token!==truthSerial||!valid())return;}
    for(const [id] of outputs){const td=document.createElement('td');td.textContent=simulator.getOutput(id).toBin().toUpperCase();tr.append(td)}tbody.append(tr);
    if(value%4===3)await new Promise(resolve=>setTimeout(resolve,0));
   }
   if(token!==truthSerial||!valid())return;table.append(tbody);truthOutput.replaceChildren(table);const cells=[...table.querySelectorAll('tr')].map(tr=>[...tr.children].map(td=>td.textContent));const csvCell=(value,header)=>{let text=value;if(header&&/^(?:[\t\r\n]|[ \t\r\n]*[=+@-])/.test(text))text="'"+text;return '"'+text.replaceAll('"','""')+'"'};truthCSV=cells.map((row,i)=>row.map(v=>csvCell(v,i===0)).join(',')).join('\r\n')+'\r\n';operations.refresh();tell('Truth table calculated locally. X means an undefined signal.');
  }catch(e){if(token===truthSerial&&valid())truthOutput.textContent='Could not build truth table: '+e.message;}finally{simulator?.shutdown();if(token===truthSerial&&valid())truthButton.disabled=false;}
 }
 async function saveTruth(){
  if(busy||!valid()||truthCSV===null)return;const op=operations.begin('export');if(!op){tell('Another file operation is in progress.');return;}busy=true;const guard=pendingSave(),token=truthSerial,csv=truthCSV,target=truthPath.value;operations.refresh();
  try{const c=await workspaceMirrorContext(),p=savePath(c,target,'.csv');if(!op.claimDocument('mirror:'+p))throw Error('This file is busy in another window.');if(!/\.csv$/i.test(p))throw Error('Use a .csv file name.');let expected=null;try{const old=await (typeof c.files.stat==='function'?c.files.stat(p):c.files.read(p));if(old.status==='conflict')throw Error('Resolve the file conflict in Files first.');if(!await host.ui.confirm('Replace '+p+'?',{title:'Replace truth table',confirmLabel:'Replace',cancelLabel:'Cancel',danger:true,signal:host.signal})){tell('Save cancelled.');return}expected=old.version;}catch(e){if(e.message!=='File not found.')throw e}if(!valid()||!c.valid())return;if(token!==truthSerial||truthCSV!==csv)throw Error('The circuit changed. Calculate the truth table again.');const result=await c.files.write(p,csv,expected);if(!valid()||!c.valid()||!op.current())return;if(truthPath.value===target)truthPath.value=p;watchTruth(c,p,result.version);tell(result.status==='conflict'?'Truth table saved locally with a conflict. '+(token!==truthSerial?'The circuit has since changed. ':'')+'Resolve the copies in Files.':token===truthSerial?(guest?'Truth table saved temporarily: ':'Truth table saved to My files: ')+p:'Saved an earlier truth table; the circuit has since changed.');}catch(e){tell('Could not save truth table: '+e.message)}finally{guard.finish();busy=false;op.finish();operations.refresh();}
 }
 async function chooseSaveFolder(input,{truth=false}={}){
  if(busy||!valid())return;const op=operations.begin('save');if(!op)return;busy=true;const destination=input.value,edits=state.edits,table=truthSerial;
  try{const dir=await host.storage.pickFolder({signal:op.signal});if(dir===null||!valid())return;const c=await workspaceMirrorContext();if(!valid()||!c.valid())return;if(input.value!==destination||state.edits!==edits||(truth&&truthSerial!==table)){tell('The destination or circuit changed while choosing a folder. Choose again.');return;}input.value=c.path((dir==='/'?'':dir)+'/'+c.name(destination.split('/').pop()));}catch(e){tell('Could not choose folder: '+e.message);}finally{busy=false;op.finish();}
 }
 async function truthFolder(){return chooseSaveFolder(truthPath,{truth:true});}
 function clearProjectWatch(){watchSerial++;checkSerial++;unwatch();unwatch=()=>{};fileWarning.textContent='';fileWarning.hidden=true;}
 function watch(c,p){clearProjectWatch();const serial=watchSerial;const check=async()=>{const version=state.version,id=++checkSerial;if(!valid()||!c.valid()||!version||state.path!==p)return;let warning='';try{const file=await c.files.stat(p);if(file.status==='conflict')warning='The circuit has conflicting copies. Your editor is unchanged; resolve them in Files.';else if(file.version!==version)warning='The saved circuit changed. Your editor is unchanged; save a copy or reopen it.';}catch{warning='The saved circuit is unavailable. Your editor is unchanged.';}if(valid()&&c.valid()&&serial===watchSerial&&id===checkSerial&&state.path===p&&state.version===version){fileWarning.textContent=warning;fileWarning.hidden=!warning;}};unwatch=c.files.subscribe(check);queueMicrotask(check);}
 function clearTruthWatch(){truthWatchSerial++;truthCheckSerial++;unwatchTruth();unwatchTruth=()=>{};truthWarning.textContent='';truthWarning.hidden=true;}
 function watchTruth(c,p,version){clearTruthWatch();const serial=truthWatchSerial;const check=async()=>{const id=++truthCheckSerial;if(!valid()||!c.valid())return;let warning='';try{const f=await c.files.stat(p);if(f.status==='conflict')warning='The saved truth table has conflicting copies. Resolve them in Files.';else if(f.version!==version)warning='The saved truth table changed. Recalculate and save a copy if needed.';}catch{warning='The saved truth table is unavailable. The current circuit remains open.';}if(valid()&&c.valid()&&serial===truthWatchSerial&&id===truthCheckSerial){truthWarning.textContent=warning;truthWarning.hidden=!warning;}};unwatchTruth=c.files.subscribe(check);queueMicrotask(check);}
 async function open(selected,{initialLoad=false,operation=null}={}){if(busy||!valid())return;const op=operation||operations.begin('load');if(!op){if(initialLoad){recoveryPath=selected;retry.hidden=false;}tell('Another file operation is in progress.');return;}busy=true;let opened=false,broken=false,storageContext=null,restoreError=null;const edit=state.edits;try{if(state.dirty&&!await host.ui.confirm('Discard unsaved circuit changes?',{title:'Unsaved changes',confirmLabel:'Discard changes',cancelLabel:'Keep editing',danger:true,signal:host.signal}))return;if(!valid())return;if(state.edits!==edit)throw Error('The editor changed while the confirmation was open; try again.');const choice=selected||await host.storage.pickFile({extensions:['.json'],signal:op.signal});if(!choice||!valid())return;const c=await workspaceMirrorContext(),p=c.path(choice);storageContext=c;if(!op.claimDocument('mirror:'+p))throw Error('This file is busy in another window.');let file;try{file=typeof c.files.readBounded==='function'?await c.files.readBounded(p,250000,{signal:op.signal}):await c.files.read(p);}catch(e){if(c.valid()&&e.message==='File not found.')broken=true;throw e;}if(initialLoad&&w.launchContext?.sha256&&file.sha256!==w.launchContext.sha256)throw Error('The selected file changed. Reopen it from Files.');if(file.status==='conflict')throw Error('Resolve the conflict in Files first.');let source;try{if(file.data.length>250000)throw Error('Circuit file is too large.');source=new TextDecoder('utf-8',{fatal:true}).decode(file.data);parse(source);}catch(e){broken=true;throw e;}if(!valid()||!c.valid())return;if(state.edits!==edit)throw Error('The editor changed while opening; try again.');if(!op.current())return;const previous=editor.value;editor.value=source;if(!run()){editor.value=previous;return;}if(!op.setDocument('mirror:'+p))return;clearTruth();clearRecovery();state.path=p;state.version=file.version;state.dirty=false;w.launchContext=Object.freeze({version:1,storage:c.storage||'mirror',path:p,owner,sha256:file.sha256});path.value=p;suggestTruthPath(p);w.title=p.split('/').pop()+' — Digital Logic';watch(c,p);opened=true;}catch(e){restoreError=e.message;tell('Could not open circuit: '+e.message+'. The editor is unchanged.')}finally{if(initialLoad&&!opened&&valid()&&state.path===null&&w.launchContext?.path===selected){if(broken&&storageContext?.valid()){clearRecovery();w.launchContext=null;w.title='Untitled circuit — Digital Logic';}else{recoveryPath=selected;retry.hidden=false;if(path.value===selected)path.value='/Circuit-recovery.logic.json';tell('Could not restore '+selected+(restoreError?': '+restoreError:'')+'. Retry saved circuit or save the current circuit separately.');}}busy=false;op.finish();}}
 async function save(requestedPath=path.value){if(busy||!valid())return;const op=operations.begin('save');if(!op){tell('Another file operation is in progress.');return;}busy=true;const guard=pendingSave(),edit=state.edits,source=editor.value,startingPath=path.value;try{parse(source);const c=await workspaceMirrorContext(),target=savePath(c,requestedPath,'.logic.json');if(!op.claimDocument('mirror:'+target))throw Error('This file is busy in another window.');if(!target.toLowerCase().endsWith('.logic.json')&&!(target===state.path&&state.version&&target.toLowerCase().endsWith('.json')))throw Error('Use a .logic.json file name so Files can reopen the circuit.');let expected=null;try{const old=await (typeof c.files.stat==='function'?c.files.stat(target):c.files.read(target));if(old.status==='conflict')throw Error('Resolve the conflict in Files first.');if(target===state.path&&state.version){if(old.version!==state.version)throw Error('The saved circuit changed. Save a copy or reopen it.');}else if(!await host.ui.confirm('Replace '+target+'?',{title:'Replace circuit',confirmLabel:'Replace',cancelLabel:'Cancel',danger:true,signal:host.signal})){tell('Save cancelled.');return;}expected=old.version;}catch(e){if(e.message!=='File not found.')throw e;if(target===state.path&&state.version)throw Error('The saved circuit was removed. Save a copy or reopen it.');}if(!valid()||!c.valid())return;const result=await c.files.write(target,new TextEncoder().encode(source),expected);if(!valid()||!c.valid()||!op.current())return;if(!op.setDocument('mirror:'+target))return;clearRecovery();state.path=target;state.version=result.version;state.dirty=state.edits!==edit;guard.committed();if(path.value===startingPath)path.value=target;w.launchContext=Object.freeze({version:1,storage:c.storage||'mirror',path:target,owner,sha256:result.sha256});suggestTruthPath(target);w.title=target.split('/').pop()+' — Digital Logic';tell(result.status==='conflict'?'Circuit saved locally with a conflict. '+(state.dirty?'Newer edits are unsaved. ':'')+'Resolve the copies in Files.':state.dirty?'Saved earlier changes to '+target+'; newer edits are unsaved.':guest?'Saved '+target+' temporarily.':'Saved '+target+' to My files.');watch(c,target);}catch(e){tell('Could not save circuit: '+e.message)}finally{guard.finish();busy=false;op.finish();}}
 async function saveAs(){
  if(busy||!valid())return;
  busy=true;
  let chosen;
  try{
   chosen=await host.ui.prompt('Name the editable circuit.',{title:guest?'Save temporary circuit as':'Save circuit as',value:path.value,confirmLabel:'Save',signal:host.signal});
  }finally{busy=false;}
  if(chosen!==null&&valid())await save(chosen);
 }
 async function folder(){return chooseSaveFolder(path);}
 const examples=document.createElement('select');
 examples.setAttribute('aria-label','Gate example');
 for(const name of ['',...exampleNames]){
  const option=document.createElement('option');
  option.value=name;
  option.textContent=name?exampleLabel(name):'Choose an example';
  examples.append(option);
 }
 const explanation=make('p','logic-example-description');
 explanation.setAttribute('role','status');
 const loadExampleButton=textButton('Load example',loadExample);
 function describe(){
  const selected=examples.value;
  const running=runningExample
   ? 'The diagram is running the '+exampleLabel(runningExample)+' example. '+exampleDescription(runningExample)+' Toggle the inputs to try it.'
   : circuit?'Running a custom circuit.':'Simulation stopped.';
  const preview=selected&&selected!==runningExample
   ? ' Previewing the '+exampleLabel(selected)+' example. '+exampleDescription(selected)+' Select Load example to show it in the diagram.'
   : '';
  explanation.textContent=running+preview;
  loadExampleButton.disabled=!selected;
 }
 examples.addEventListener('change',describe);
 async function loadExample(){
  const choice=examples.value;
  if(!exampleNames.includes(choice)||busy||!valid())return;
  const op=operations.begin('load');
  if(!op)return;
  busy=true;
  const edit=state.edits;
  try{
   if(state.dirty&&!await host.ui.confirm('Discard unsaved circuit changes?',{
    title:'Unsaved changes',confirmLabel:'Discard changes',cancelLabel:'Keep editing',danger:true,signal:host.signal
   }))return;
   if(!valid())return;
   if(state.edits!==edit||examples.value!==choice){
    tell('The editor or selected example changed while confirming. Try again.');
    return;
   }
   const previous=editor.value;
   editor.value=JSON.stringify(exampleCircuit(choice),null,2);
   if(!run()){editor.value=previous;return;}
   if(!op.current()||!op.setDocument(null))return;
   clearTruth();
   clearProjectWatch();
   clearRecovery();
   state.path=null;
   state.version=null;
   w.launchContext=null;
   state.edits++;
   state.dirty=true;
   const fileNames={
    HALF_ADDER:'Half-adder',FULL_ADDER:'Full-adder',MULTIPLEXER:'Multiplexer',
    RIPPLE_ADDER:'Ripple-adder',COMPARATOR:'Comparator',DECODER:'Decoder',MUX4:'4-to-1-multiplexer'
   };
   path.value='/'+(fileNames[choice]||choice)+'.logic.json';
   suggestTruthPath(path.value);
   w.title=exampleLabel(choice)+' example — Digital Logic';
  }catch(e){
   tell('Could not load example: '+e.message);
  }finally{
   busy=false;
   op.finish();
  }
 }
 const truthDetails=document.createElement('details'),truthSummary=make('summary','','Truth table'),truthOutput=make('div','logic-truth-output'),truthButton=textButton('Calculate truth table',truthTable),truthPath=appInput('Truth table save path','/Truth-table.csv'),truthSave=textButton('Save truth table CSV',saveTruth),truthLocation=make('div','logic-toolbar');truthSave.disabled=true;truthLocation.append(truthPath,textButton('Choose truth table folder',truthFolder),truthSave);truthOutput.setAttribute('aria-live','polite');truthDetails.append(truthSummary,make('p','logic-note','Calculates from the current circuit draft. X means an undefined signal.'),truthButton,truthOutput,truthWarning,truthLocation);
 const location=document.createElement('details'),summary=make('summary','','Save location'),locations=make('div','logic-toolbar');locations.append(path,textButton('Choose folder',folder));location.append(summary,locations);
 const openButton=textButton('Open from My files',()=>open()),saveButton=textButton('Save to My files',()=>save()),saveAsButton=textButton('Save As',saveAs);
 const unbind=[operations.bindControl(openButton),operations.bindControl(saveButton),operations.bindControl(saveAsButton),operations.bindControl(truthSave,{disabled:()=>truthCSV===null})];
 bar.append(examples,loadExampleButton,openButton,retry,saveButton,saveAsButton,textButton('Run',run),textButton('Stop',()=>{stop();describe();tell('Simulation stopped.') }));
 const note=make('p','logic-note','Toggle an input to test the circuit. For multi-bit inputs, enter binary digits and select Set.');
 if(host.commands){const unregister=host.commands.register({id:'truth-table',description:'Calculate the current circuit draft as a simulated one-bit combinational truth table.',parameters:{type:'object',additionalProperties:false}},async args=>{if(!valid()||!body.isConnected)throw Error('The circuit window is unavailable.');if(busy)throw Error('Wait for the current file operation.');if(!args||typeof args!=='object'||Array.isArray(args)||Object.keys(args).length)throw Error('This command accepts no arguments.');const source=editor.value,serial=truthSerial+1;await truthTable();if(!valid()||truthSerial!==serial||editor.value!==source)throw Error('The circuit changed while calculating. Try again.');if(!truthCSV)throw Error(truthOutput.textContent||'Could not calculate the truth table.');const rows=[...truthOutput.querySelectorAll('tr')].map(row=>[...row.children].map(cell=>cell.textContent));return {columns:rows[0],rows:rows.slice(1),diagramMatchesDraft:!!circuit&&runningSource===source,note:'Digital simulation only; not hardware validation.'};});host.onDispose(unregister);}
 const content=make('div','logic-content');
 content.append(bar);
 if(guest)content.append(make('p','logic-note logic-temporary','Guest circuits and CSV files disappear when you reload or close this tab. Download them from Files to keep a copy.'));
 content.append(explanation,location,note,fileWarning,draftWarning,inputControls,outputValues,stage,truthDetails,advanced);
 body.append(content,status);
 run();if(['mirror','temporary'].includes(w.launchContext?.storage)&&w.launchContext.owner===owner){const selected=w.launchContext.path,op=operations.begin('load');if(op)queueMicrotask(()=>open(selected,{initialLoad:true,operation:op}));else{recoveryPath=selected;retry.hidden=false;tell('This file is busy in another window. Retry saved circuit.');}}return{element:body,dispose(){if(disposed)return;disposed=true;for(const release of unbind)release();truthSerial++;clearProjectWatch();clearTruthWatch();stop()}};
}
