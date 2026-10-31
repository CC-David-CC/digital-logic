import {Circuit,HeadlessCircuit} from 'digitaljs';
import {Vector3vl} from '3vl';
import $ from 'jquery';
import './style.css';

const gates={AND:['And','The output is on only when both inputs are on.'],OR:['Or','The output is on when either input is on.'],XOR:['Xor','The output is on when exactly one input is on.'],NAND:['Nand','The output is off only when both inputs are on.'],NOR:['Nor','The output is on only when both inputs are off.'],XNOR:['Xnor','The output is on when the inputs match.'],NOT:['Not','The output is the opposite of the input.']};
function gateExample(name){const single=name==='NOT',devices={a:{type:'Button',label:'A'},gate:{type:gates[name][0],label:single?'NOT A':`A ${name} B`,bits:1,...(single?{}:{inputs:2})},lamp:{type:'Lamp',label:'Output'}},connectors=[{from:{id:'a',port:'out'},to:{id:'gate',port:single?'in':'in1'}},{from:{id:'gate',port:'out'},to:{id:'lamp',port:'in'}}];if(!single){devices.b={type:'Button',label:'B'};connectors.push({from:{id:'b',port:'out'},to:{id:'gate',port:'in2'}});}return{devices,connectors,subcircuits:{}};}
const circuits={HALF_ADDER:['Half-adder','Adds two one-bit inputs. Sum is XOR; carry is AND.'],FULL_ADDER:['Full adder','Adds A, B, and Carry in. Sum is the low bit; Carry out is the high bit.'],MULTIPLEXER:['2-to-1 multiplexer','Select chooses whether A or B reaches the output.'],RIPPLE_ADDER:['2-bit ripple-carry adder','Adds A1 A0 and B1 B0. Read the result as Carry out, Sum1, Sum0; the low-bit carry feeds the high-bit adder.'],COMPARATOR:['2-bit comparator','Compares A1 A0 with B1 B0. The lamps show A > B, A = B, or A < B.']};
function exampleCircuit(name){
 if(!circuits[name])return gateExample(name);
 const devices={},connectors=[],device=(id,type,label,extra={})=>{devices[id]={type,label,...extra}},wire=(from,to,port)=>connectors.push({from:{id:from,port:'out'},to:{id:to,port}});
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
const example=exampleCircuit('AND');
const allowed=new Set(['Button','Lamp','And','Nand','Or','Nor','Xor','Xnor','Not','Repeater']);
function validate(data){
 if(!data||Array.isArray(data)||typeof data.devices!=='object'||!data.devices||Array.isArray(data.devices)||!Array.isArray(data.connectors)||Object.keys(data.devices).length>128||data.connectors.length>512)throw Error('Expected a circuit with at most 128 devices and 512 connections.');
 if(data.subcircuits&&Object.keys(data.subcircuits).length)throw Error('Subcircuits are not supported in this first version.');
 for(const device of Object.values(data.devices))if(!device||!allowed.has(device.type)||(device.bits!==undefined&&(!Number.isInteger(device.bits)||device.bits<1||device.bits>32))||(device.inputs!==undefined&&(!Number.isInteger(device.inputs)||device.inputs<1||device.inputs>8)))throw Error('Unsupported device or size. Use buttons, lamps and basic logic gates.');
 const children=new Map(Object.keys(data.devices).map(id=>[id,[]])),degree=new Map([...children.keys()].map(id=>[id,0]));
 for(const link of data.connectors){const from=link?.from?.id,to=link?.to?.id;if(!children.has(from)||!children.has(to))throw Error('Connection references a missing device.');children.get(from).push(to);degree.set(to,degree.get(to)+1)}
 const ready=[...degree].filter(([,n])=>n===0).map(([id])=>id);let count=0;while(ready.length){const id=ready.pop();count++;for(const next of children.get(id)){degree.set(next,degree.get(next)-1);if(!degree.get(next))ready.push(next)}}if(count!==degree.size)throw Error('Feedback loops are not supported in this first version.');
}

export function mount(host){
 const {w}=host,{make,textButton,appInput}=host.ui,{mirrorFileContext,signedInSubject}=host.storage,owner=signedInSubject(),state=w.logic??={dirty:false,edits:0,path:null,version:null};w.ownerSub=owner;
 const body=make('div','window-content digital-logic'),bar=make('div','logic-toolbar'),status=make('p','logic-status'),stage=make('div','logic-stage');stage.setAttribute('aria-label','Circuit simulation');
 const editor=document.createElement('textarea');editor.setAttribute('aria-label','Circuit JSON');editor.value=JSON.stringify(example,null,2);
 const path=appInput('Circuit save path','/Circuit.logic.json');let circuit=null,paper=null,diagram=null,disposed=false,busy=false,unwatch=()=>{},watchSerial=0,truthSerial=0,truthCSV=null;
 const valid=()=>!disposed&&!host.signal.aborted&&owner===signedInSubject(),tell=s=>{if(valid())status.textContent=s};
 editor.addEventListener('input',()=>{state.dirty=true;state.edits++;clearTruth();});
 function stop(){try{circuit?.shutdown()}finally{paper?.remove();diagram?.remove();circuit=null;paper=null;diagram=null;}}
 function parse(source){if(source.length>250000)throw Error('Circuit JSON is too large.');const data=JSON.parse(source);validate(data);return data;}
 function run(){let next=null,nextPaper=null,candidate=null;try{const data=parse(editor.value);candidate=make('div','logic-diagram');stage.append(candidate);next=new Circuit({...data,subcircuits:{}},{layoutEngine:'dagre'});nextPaper=next.displayOn($(candidate));nextPaper.fixed(true);next.start();stop();circuit=next;paper=nextPaper;diagram=candidate;next=null;nextPaper=null;candidate=null;tell('Simulation running locally. Click the input buttons in the diagram.');return true;}catch(e){try{next?.shutdown();nextPaper?.remove();candidate?.remove()}catch{}tell('Could not run circuit: '+e.message+'. The previous simulation is unchanged.');return false;}}
 function clearTruth(){truthSerial++;truthCSV=null;truthSave.disabled=true;truthOutput.replaceChildren();truthDetails.open=false;truthButton.disabled=false;}
 async function truthTable(){
  const token=++truthSerial;let simulator;truthCSV=null;truthSave.disabled=true;truthButton.disabled=true;truthDetails.open=true;truthOutput.textContent='Calculating…';
  try{
   const data=parse(editor.value),entries=Object.entries(data.devices),inputs=entries.filter(([,d])=>d.type==='Button'),outputs=entries.filter(([,d])=>d.type==='Lamp');
   if(!inputs.length||inputs.length>6||!outputs.length||outputs.length>16||entries.some(([,d])=>d.bits!==undefined&&d.bits!==1))throw Error('Use 1–6 one-bit buttons, 1–16 one-bit lamps, and one-bit gates.');
   simulator=new HeadlessCircuit({...data,subcircuits:{}});if(simulator.hasWarnings())throw Error('Check circuit connections before building a truth table.');
   const table=document.createElement('table'),head=document.createElement('thead'),row=document.createElement('tr');
   for(const [id,d] of [...inputs,...outputs]){const th=document.createElement('th');th.scope='col';th.textContent=typeof d.label==='string'&&d.label.trim()?d.label:id;row.append(th)}head.append(row);table.append(head);const tbody=document.createElement('tbody');
   for(let value=0;value<2**inputs.length;value++){
    if(token!==truthSerial||!valid())return;const tr=document.createElement('tr');
    for(let i=0;i<inputs.length;i++){const bit=(value>>(inputs.length-1-i))&1;simulator.setInput(inputs[i][0],bit?Vector3vl.one:Vector3vl.zero);const td=document.createElement('td');td.textContent=String(bit);tr.append(td)}
    let steps=0;while(simulator.hasPendingEvents){if(++steps>4096)throw Error('The circuit did not settle.');await simulator.updateGatesNext();if(token!==truthSerial||!valid())return;}
    for(const [id] of outputs){const td=document.createElement('td');td.textContent=simulator.getOutput(id).toBin().toUpperCase();tr.append(td)}tbody.append(tr);
    if(value%4===3)await new Promise(resolve=>setTimeout(resolve,0));
   }
   if(token!==truthSerial||!valid())return;table.append(tbody);truthOutput.replaceChildren(table);const cells=[...table.querySelectorAll('tr')].map(tr=>[...tr.children].map(td=>td.textContent));const csvCell=(value,header)=>{let text=value;if(header&&/^(?:[\t\r\n]|[ \t\r\n]*[=+@-])/.test(text))text="'"+text;return '"'+text.replaceAll('"','""')+'"'};truthCSV=cells.map((row,i)=>row.map(v=>csvCell(v,i===0)).join(',')).join('\r\n')+'\r\n';truthSave.disabled=false;tell('Truth table calculated locally. X means an undefined signal.');
  }catch(e){if(token===truthSerial&&valid())truthOutput.textContent='Could not build truth table: '+e.message;}finally{simulator?.shutdown();if(token===truthSerial&&valid())truthButton.disabled=false;}
 }
 async function saveTruth(){
  if(busy||!valid()||truthCSV===null)return;busy=true;const token=truthSerial,csv=truthCSV,target=truthPath.value;truthSave.disabled=true;
  try{const c=await mirrorFileContext(),p=c.path(target);if(!/\.csv$/i.test(p))throw Error('Use a .csv file name.');let expected=null;try{const old=await (typeof c.files.stat==='function'?c.files.stat(p):c.files.read(p));if(old.status==='conflict')throw Error('Resolve the file conflict in Files first.');if(!confirm('Replace '+p+'?')){tell('Save cancelled.');return}expected=old.version;}catch(e){if(e.message!=='File not found.')throw e}if(!valid()||!c.valid())return;if(token!==truthSerial||truthCSV!==csv)throw Error('The circuit changed. Calculate the truth table again.');await c.files.write(p,csv,expected);if(!valid()||!c.valid())return;tell(token===truthSerial?'Truth table saved on this device; syncing with the server: '+p:'Saved an earlier truth table; the circuit has since changed.');}catch(e){tell('Could not save truth table: '+e.message)}finally{busy=false;if(valid())truthSave.disabled=truthCSV===null;}
 }
 async function truthFolder(){try{const dir=await host.storage.pickFolder({signal:host.signal});if(dir===null||!valid())return;const c=await mirrorFileContext();if(!valid()||!c.valid())return;truthPath.value=c.path((dir==='/'?'':dir)+'/'+c.name(truthPath.value.split('/').pop()));}catch(e){tell('Could not choose folder: '+e.message);}}
 function watch(c,p){unwatch();const serial=++watchSerial;const check=async()=>{const version=state.version;if(!valid()||!version||state.path!==p)return;try{const file=await (typeof c.files.stat==='function'?c.files.stat(p):c.files.read(p));if(valid()&&serial===watchSerial&&state.path===p&&state.version===version&&(file.status==='conflict'||file.version!==version))tell(file.status==='conflict'?'The circuit has a conflict. Your editor is unchanged; resolve it in Files.':'The saved circuit changed. Save a copy or reopen it.');}catch{if(valid()&&serial===watchSerial&&state.path===p&&state.version===version)tell('The saved circuit is unavailable. Your editor is unchanged.');}};unwatch=c.files.subscribe(check);queueMicrotask(check);}
 async function open(selected){if(busy||!valid())return;if(state.dirty&&!confirm('Discard unsaved circuit changes?'))return;busy=true;const edit=state.edits;try{const choice=selected||await host.storage.pickFile({extensions:['.json'],signal:host.signal});if(!choice||!valid())return;const c=await mirrorFileContext(),p=c.path(choice),file=await c.files.read(p);if(file.status==='conflict')throw Error('Resolve the conflict in Files first.');if(file.data.length>250000)throw Error('Circuit file is too large.');const source=new TextDecoder('utf-8',{fatal:true}).decode(file.data);parse(source);if(!valid()||!c.valid())return;if(state.edits!==edit)throw Error('The editor changed while opening; try again.');const previous=editor.value;editor.value=source;if(!run()){editor.value=previous;return;}clearTruth();state.path=p;state.version=file.version;state.dirty=false;path.value=p;w.title=p.split('/').pop()+' — Digital Logic';watch(c,p);}catch(e){tell('Could not open circuit: '+e.message+'. The editor is unchanged.')}finally{busy=false;}}
 async function save(){if(busy||!valid())return;busy=true;const edit=state.edits,source=editor.value,requestedPath=path.value;try{parse(source);const c=await mirrorFileContext(),target=c.path(requestedPath);if(!target.toLowerCase().endsWith('.json'))throw Error('Use a .json file name.');let expected=null;try{const old=await (typeof c.files.stat==='function'?c.files.stat(target):c.files.read(target));if(old.status==='conflict')throw Error('Resolve the conflict in Files first.');if(target===state.path&&state.version){if(old.version!==state.version)throw Error('The saved circuit changed. Save a copy or reopen it.');}else if(!confirm('Replace '+target+'?'))return;expected=old.version;}catch(e){if(e.message!=='File not found.')throw e;if(target===state.path&&state.version)throw Error('The saved circuit was removed. Save a copy or reopen it.');}if(!valid()||!c.valid())return;const result=await c.files.write(target,new TextEncoder().encode(source),expected);if(!valid()||!c.valid())return;state.path=target;state.version=result.version;state.dirty=state.edits!==edit;w.title=target.split('/').pop()+' — Digital Logic';tell(state.dirty?'Saved earlier changes to '+target+'; newer edits are unsaved.':'Saved '+target+' on this device; syncing with the server.');watch(c,target);}catch(e){tell('Could not save circuit: '+e.message)}finally{busy=false;}}
 async function folder(){try{const dir=await host.storage.pickFolder({signal:host.signal});if(dir===null||!valid())return;const c=await mirrorFileContext();if(!valid()||!c.valid())return;path.value=c.path((dir==='/'?'':dir)+'/'+c.name(path.value.split('/').pop()));}catch(e){tell('Could not choose folder: '+e.message);}}
 const examples=document.createElement('select');examples.setAttribute('aria-label','Gate example');for(const name of [...Object.keys(gates),...Object.keys(circuits)]){const option=document.createElement('option');option.value=name;option.textContent=circuits[name]?.[0]||name;examples.append(option);}const explanation=make('p','logic-example-description');const describe=()=>{explanation.textContent=(circuits[examples.value]||gates[examples.value])[1]+' Load the example, then toggle the inputs in the diagram.'};examples.addEventListener('change',describe);describe();
 function loadExample(){if(busy||!valid())return;if(state.dirty&&!confirm('Discard unsaved circuit changes?'))return;const previous=editor.value;editor.value=JSON.stringify(exampleCircuit(examples.value),null,2);if(!run()){editor.value=previous;return;}clearTruth();unwatch();unwatch=()=>{};watchSerial++;state.path=null;state.version=null;state.edits++;state.dirty=true;path.value='/'+(examples.value==='HALF_ADDER'?'Half-adder':examples.value==='FULL_ADDER'?'Full-adder':examples.value==='MULTIPLEXER'?'Multiplexer':examples.value==='RIPPLE_ADDER'?'Ripple-adder':examples.value==='COMPARATOR'?'Comparator':examples.value)+'.logic.json';w.title=(circuits[examples.value]?.[0]||examples.value)+' example — Digital Logic';}
 const truthDetails=document.createElement('details'),truthSummary=make('summary','','Truth table'),truthOutput=make('div','logic-truth-output'),truthButton=textButton('Calculate truth table',truthTable),truthPath=appInput('Truth table save path','/Truth-table.csv'),truthSave=textButton('Save truth table CSV',saveTruth),truthLocation=make('div','logic-toolbar');truthSave.disabled=true;truthLocation.append(truthPath,textButton('Choose truth table folder',truthFolder),truthSave);truthOutput.setAttribute('aria-live','polite');truthDetails.append(truthSummary,make('p','logic-note','Calculates from the current JSON draft; select Run to update the diagram. X means an undefined signal. CSV saves to My files; formula-like column names receive an apostrophe for spreadsheet safety.'),truthButton,truthOutput,truthLocation);
 const location=document.createElement('details'),summary=make('summary','','Save location'),locations=make('div','logic-toolbar');locations.append(path,textButton('Choose folder',folder));location.append(summary,locations);
 bar.append(examples,textButton('Load example',loadExample),textButton('Open from My files',()=>open()),textButton('Save to My files',save),textButton('Run',run),textButton('Stop',()=>{stop();tell('Simulation stopped.') }));
 const note=make('p','logic-note','Toggle the input buttons in the diagram to test the circuit. Edit DigitalJS JSON to build your own; this is not an analog solver or hardware validation.');
 body.append(bar,explanation,location,note,stage,truthDetails,editor,status);run();if(w.launchContext?.storage==='mirror'&&w.launchContext.owner===owner)queueMicrotask(()=>open(w.launchContext.path));return{element:body,dispose(){if(disposed)return;disposed=true;truthSerial++;watchSerial++;unwatch();stop()}};
}
