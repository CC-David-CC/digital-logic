import {Circuit,HeadlessCircuit} from 'digitaljs';
import {Vector3vl} from '3vl';
import $ from 'jquery';
import './style.css';

const gates={AND:['And','The output is on only when both inputs are on.'],OR:['Or','The output is on when either input is on.'],XOR:['Xor','The output is on when exactly one input is on.'],NAND:['Nand','The output is off only when both inputs are on.'],NOR:['Nor','The output is on only when both inputs are off.'],XNOR:['Xnor','The output is on when the inputs match.'],NOT:['Not','The output is the opposite of the input.']};
function gateExample(name){const single=name==='NOT',devices={a:{type:'Button',label:'A'},gate:{type:gates[name][0],label:single?'NOT A':`A ${name} B`,bits:1,...(single?{}:{inputs:2})},lamp:{type:'Lamp',label:'Output'}},connectors=[{from:{id:'a',port:'out'},to:{id:'gate',port:single?'in':'in1'}},{from:{id:'gate',port:'out'},to:{id:'lamp',port:'in'}}];if(!single){devices.b={type:'Button',label:'B'};connectors.push({from:{id:'b',port:'out'},to:{id:'gate',port:'in2'}});}return{devices,connectors,subcircuits:{}};}
const circuits={HALF_ADDER:['Half-adder','Adds two one-bit inputs. Sum is XOR; carry is AND.'],MULTIPLEXER:['2-to-1 multiplexer','Select chooses whether A or B reaches the output.']};
function exampleCircuit(name){
 if(!circuits[name])return gateExample(name);
 const devices={},connectors=[],device=(id,type,label,extra={})=>{devices[id]={type,label,...extra}},wire=(from,to,port)=>connectors.push({from:{id:from,port:'out'},to:{id:to,port}});
 device('a','Button','A');device('b','Button','B');
 if(name==='HALF_ADDER'){
  device('xor','Xor','Sum gate',{bits:1,inputs:2});device('and','And','Carry gate',{bits:1,inputs:2});device('sum','Lamp','Sum');device('carry','Lamp','Carry');
  for(const gate of ['xor','and']){wire('a',gate,'in1');wire('b',gate,'in2')}wire('xor','sum','in');wire('and','carry','in');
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
 const path=appInput('Circuit save path','/Circuit.logic.json');let circuit=null,paper=null,diagram=null,disposed=false,busy=false,unwatch=()=>{},watchSerial=0,truthSerial=0;
 const valid=()=>!disposed&&!host.signal.aborted&&owner===signedInSubject(),tell=s=>{if(valid())status.textContent=s};
 editor.addEventListener('input',()=>{state.dirty=true;state.edits++;clearTruth();});
 function stop(){try{circuit?.shutdown()}finally{paper?.remove();diagram?.remove();circuit=null;paper=null;diagram=null;}}
 function parse(source){if(source.length>250000)throw Error('Circuit JSON is too large.');const data=JSON.parse(source);validate(data);return data;}
 function run(){let next=null,nextPaper=null,candidate=null;try{const data=parse(editor.value);candidate=make('div','logic-diagram');stage.append(candidate);next=new Circuit({...data,subcircuits:{}},{layoutEngine:'dagre'});nextPaper=next.displayOn($(candidate));nextPaper.fixed(true);next.start();stop();circuit=next;paper=nextPaper;diagram=candidate;next=null;nextPaper=null;candidate=null;tell('Simulation running locally. Click the input buttons in the diagram.');return true;}catch(e){try{next?.shutdown();nextPaper?.remove();candidate?.remove()}catch{}tell('Could not run circuit: '+e.message+'. The previous simulation is unchanged.');return false;}}
 function clearTruth(){truthSerial++;truthOutput.replaceChildren();truthDetails.open=false;truthButton.disabled=false;}
 async function truthTable(){
  const token=++truthSerial;let simulator;truthButton.disabled=true;truthDetails.open=true;truthOutput.textContent='Calculating…';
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
   if(token!==truthSerial||!valid())return;table.append(tbody);truthOutput.replaceChildren(table);tell('Truth table calculated locally. X means an undefined signal.');
  }catch(e){if(token===truthSerial&&valid())truthOutput.textContent='Could not build truth table: '+e.message;}finally{simulator?.shutdown();if(token===truthSerial&&valid())truthButton.disabled=false;}
 }
 function watch(c,p){unwatch();const serial=++watchSerial;const check=async()=>{const version=state.version;if(!valid()||!version||state.path!==p)return;try{const file=await c.files.read(p);if(valid()&&serial===watchSerial&&state.path===p&&state.version===version&&(file.status==='conflict'||file.version!==version))tell(file.status==='conflict'?'The circuit has a conflict. Your editor is unchanged; resolve it in Files.':'The saved circuit changed. Save a copy or reopen it.');}catch{if(valid()&&serial===watchSerial&&state.path===p&&state.version===version)tell('The saved circuit is unavailable. Your editor is unchanged.');}};unwatch=c.files.subscribe(check);queueMicrotask(check);}
 async function open(selected){if(busy||!valid())return;if(state.dirty&&!confirm('Discard unsaved circuit changes?'))return;busy=true;const edit=state.edits;try{const choice=selected||await host.storage.pickFile({extensions:['.json'],signal:host.signal});if(!choice||!valid())return;const c=await mirrorFileContext(),p=c.path(choice),file=await c.files.read(p);if(file.status==='conflict')throw Error('Resolve the conflict in Files first.');if(file.data.length>250000)throw Error('Circuit file is too large.');const source=new TextDecoder('utf-8',{fatal:true}).decode(file.data);parse(source);if(!valid()||!c.valid())return;if(state.edits!==edit)throw Error('The editor changed while opening; try again.');const previous=editor.value;editor.value=source;if(!run()){editor.value=previous;return;}clearTruth();state.path=p;state.version=file.version;state.dirty=false;path.value=p;w.title=p.split('/').pop()+' — Digital Logic';watch(c,p);}catch(e){tell('Could not open circuit: '+e.message+'. The editor is unchanged.')}finally{busy=false;}}
 async function save(){if(busy||!valid())return;busy=true;const edit=state.edits,source=editor.value;try{parse(source);const c=await mirrorFileContext(),target=c.path(path.value);if(!target.toLowerCase().endsWith('.json'))throw Error('Use a .json file name.');let expected=null;try{const old=await c.files.read(target);if(old.status==='conflict')throw Error('Resolve the conflict in Files first.');if(target===state.path&&state.version){if(old.version!==state.version)throw Error('The saved circuit changed. Save a copy or reopen it.');}else if(!confirm('Replace '+target+'?'))return;expected=old.version;}catch(e){if(e.message!=='File not found.')throw e;if(target===state.path&&state.version)throw Error('The saved circuit was removed. Save a copy or reopen it.');}if(!valid()||!c.valid())return;const result=await c.files.write(target,new TextEncoder().encode(source),expected);if(!valid()||!c.valid())return;state.path=target;state.version=result.version;state.dirty=state.edits!==edit;w.title=target.split('/').pop()+' — Digital Logic';tell(state.dirty?'Saved earlier changes; newer edits are unsaved.':'Saved '+target+' on this device; syncing with the server.');watch(c,target);}catch(e){tell('Could not save circuit: '+e.message)}finally{busy=false;}}
 async function folder(){try{const dir=await host.storage.pickFolder({signal:host.signal});if(dir===null||!valid())return;const c=await mirrorFileContext();if(!valid()||!c.valid())return;path.value=c.path((dir==='/'?'':dir)+'/'+c.name(path.value.split('/').pop()));}catch(e){tell('Could not choose folder: '+e.message);}}
 const examples=document.createElement('select');examples.setAttribute('aria-label','Gate example');for(const name of [...Object.keys(gates),...Object.keys(circuits)]){const option=document.createElement('option');option.value=name;option.textContent=circuits[name]?.[0]||name;examples.append(option);}const explanation=make('p','logic-example-description');const describe=()=>{explanation.textContent=(circuits[examples.value]||gates[examples.value])[1]+' Load the example, then toggle the inputs in the diagram.'};examples.addEventListener('change',describe);describe();
 function loadExample(){if(busy||!valid())return;if(state.dirty&&!confirm('Discard unsaved circuit changes?'))return;const previous=editor.value;editor.value=JSON.stringify(exampleCircuit(examples.value),null,2);if(!run()){editor.value=previous;return;}clearTruth();unwatch();unwatch=()=>{};watchSerial++;state.path=null;state.version=null;state.edits++;state.dirty=true;path.value='/'+(examples.value==='HALF_ADDER'?'Half-adder':examples.value==='MULTIPLEXER'?'Multiplexer':examples.value)+'.logic.json';w.title=(circuits[examples.value]?.[0]||examples.value)+' example — Digital Logic';}
 const truthDetails=document.createElement('details'),truthSummary=make('summary','','Truth table'),truthOutput=make('div','logic-truth-output'),truthButton=textButton('Calculate truth table',truthTable);truthOutput.setAttribute('aria-live','polite');truthDetails.append(truthSummary,make('p','logic-note','Calculates from the current JSON draft; select Run to update the diagram. X means an undefined signal.'),truthButton,truthOutput);
 const location=document.createElement('details'),summary=make('summary','','Save location'),locations=make('div','logic-toolbar');locations.append(path,textButton('Choose folder',folder));location.append(summary,locations);
 bar.append(examples,textButton('Load example',loadExample),textButton('Open from My files',()=>open()),textButton('Save to My files',save),textButton('Run',run),textButton('Stop',()=>{stop();tell('Simulation stopped.') }));
 const note=make('p','logic-note','Toggle the input buttons in the diagram to test the circuit. Edit DigitalJS JSON to build your own; this is not an analog solver or hardware validation.');
 body.append(bar,explanation,location,note,stage,truthDetails,editor,status);run();if(w.launchContext?.storage==='mirror'&&w.launchContext.owner===owner)queueMicrotask(()=>open(w.launchContext.path));return{element:body,dispose(){if(disposed)return;disposed=true;truthSerial++;watchSerial++;unwatch();stop()}};
}
