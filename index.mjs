import {Circuit} from 'digitaljs';
import $ from 'jquery';
import './style.css';

const example={devices:{a:{type:'Button',label:'A'},b:{type:'Button',label:'B'},gate:{type:'And',label:'A AND B',bits:1,inputs:2},lamp:{type:'Lamp',label:'Output'}},connectors:[{from:{id:'a',port:'out'},to:{id:'gate',port:'in1'}},{from:{id:'b',port:'out'},to:{id:'gate',port:'in2'}},{from:{id:'gate',port:'out'},to:{id:'lamp',port:'in'}}],subcircuits:{}};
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
 const {make,textButton,appInput}=host.ui,{mirrorFileContext,signedInSubject}=host.storage,owner=signedInSubject();host.w.ownerSub=owner;
 const body=make('div','window-content digital-logic'),bar=make('div','logic-toolbar'),status=make('p','logic-status'),stage=make('div','logic-stage');stage.setAttribute('aria-label','Circuit simulation');
 const editor=document.createElement('textarea');editor.setAttribute('aria-label','Circuit JSON');editor.value=JSON.stringify(example,null,2);
 const path=appInput('Circuit save path','/logic-circuit.json');let circuit=null,paper=null,version=null,savedPath=null,disposed=false;
 const valid=()=>!disposed&&!host.signal.aborted&&owner===signedInSubject(),tell=s=>{if(valid())status.textContent=s};
 function stop(){try{circuit?.shutdown()}finally{paper?.remove();circuit=null;paper=null;stage.replaceChildren();}}
 function run(){try{if(editor.value.length>250000)throw Error('Circuit JSON is too large.');const data=JSON.parse(editor.value);validate(data);stop();circuit=new Circuit({...data,subcircuits:{}},{layoutEngine:'dagre'});paper=circuit.displayOn($(stage));paper.fixed(true);circuit.start();tell('Simulation running locally. Click the input buttons in the diagram.');}catch(e){stop();tell('Could not run circuit: '+e.message)}}
 const open=textButton('Open from My files',async()=>{try{let selected=await host.storage.pickFile({extensions:['.json'],signal:host.signal});if(!selected||!valid())return;let context=await mirrorFileContext(),file=await context.files.read(selected);if(!valid()||!context.valid())return;if(file.status==='conflict')throw Error('Resolve the conflict in Files first.');if(file.data.length>250000)throw Error('Circuit file is too large.');editor.value=new TextDecoder('utf-8',{fatal:true}).decode(file.data);savedPath=selected;version=file.version;path.value=selected;run();}catch(e){tell('Could not open circuit: '+e.message)}});
 const save=textButton('Save to My files',async()=>{try{JSON.parse(editor.value);let context=await mirrorFileContext(),target=context.path(path.value);if(!target.toLowerCase().endsWith('.json'))throw Error('Use a .json file name.');let result=await context.files.write(target,new TextEncoder().encode(editor.value),target===savedPath?version:null);if(!valid()||!context.valid())return;savedPath=target;version=result.version;tell('Saved '+target+' on this device; syncing with the server.');}catch(e){tell('Could not save circuit: '+e.message)}});
 bar.append(textButton('AND example',()=>{editor.value=JSON.stringify(example,null,2);savedPath=null;version=null;run()}),open,path,save,textButton('Run',run),textButton('Stop',()=>{stop();tell('Simulation stopped.') }));
 const note=make('p','logic-note','A browser-local digital logic simulator. Click A and B to test the AND gate. Edit DigitalJS JSON to make a circuit; this is not an analog circuit solver.');
 body.append(bar,note,stage,editor,status);run();return{element:body,dispose(){disposed=true;stop()}};
}
