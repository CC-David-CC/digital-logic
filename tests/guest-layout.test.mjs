import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {EventEmitter} from 'node:events';
import vm from 'node:vm';

// Exercise the app entry point with the browser, DigitalJS and storage
// boundaries stubbed. No package install or account is needed.
const code = readFileSync(new URL('../index.mjs',import.meta.url),'utf8')
  .replace(/^import .*$/gm,'').replace('export function mount','function mount');
class Element {
  constructor(tag,className='',textContent=''){
    Object.assign(this,{tag,className,textContent,children:[],listeners:new Map()});
  }
  append(...nodes) {
    this.children.push(...nodes);
    if(this.tag==='select')this.value??=nodes[0].value;
  }
  replaceChildren(...nodes){this.children=nodes;}
  setAttribute(k,v){this[k]=v;}
  addEventListener(name,listener){this.listeners.set(name,listener);}
  dispatch(name){this.listeners.get(name)?.({target:this});}
  remove(){}
  querySelectorAll(tag){
    return this.children.flatMap(n=>n.tag===tag?[n]:n.querySelectorAll(tag));
  }
}
function fixture(t,kind='anonymous',{launchContext,pickedFile=null,stored=[],confirm=async()=>false}={}){
  let paper,observer;
  const prompts=[],buttons={},writes=new Map(stored),w={launchContext},runs=[];
  class ResizeObserver {
    constructor(fn){this.notify=fn;observer=this;}
    observe(stage){this.stage=stage;}
    disconnect(){this.closed=true;}
  }
  class Circuit {
    constructor(data){this.data=data;}
    hasWarnings(){return false;}
    getInputCells(){return [];}
    getOutputCells(){return [];}
    setInput(){}
    getOutput(){return {toBin:()=>'0'};}
    displayOn(){
      paper=Object.assign(new EventEmitter(),{
        fixed(){},remove(){},fits:[],zoom:1,width:342,
        scale(){return {sx:this.zoom,sy:this.zoom};},
        getFitToContentArea(){return {width:this.width};},
        fitToContent({padding}){this.fits.push(padding);}
      });
      return paper;
    }
    start(){runs.push(this.data);}
    shutdown(){}
  }
  const make=(...args)=>new Element(...args);
  const mount=vm.runInNewContext(code+'\nmount',{
    document:{createElement:make},ResizeObserver,Circuit,HeadlessCircuit:Circuit,
    Vector3vl:{one:1,zero:0},$:node=>node,TextEncoder,TextDecoder,setTimeout,queueMicrotask
  });
  const files={
    async stat(path){if(!writes.has(path))throw Error('File not found.');return writes.get(path);},
    async read(path){return this.stat(path);},
    async write(path,data,expected){
      assert.equal(expected,null);
      const result={data,version:'current',sha256:'a'.repeat(64)};
      writes.set(path,result);
      return result;
    },
    subscribe(){return ()=>{};}
  };
  const view=mount({
    w,session:()=>({public:{kind}}),signal:new AbortController().signal,
    ui:{make,textButton(label,fn){buttons[label]=fn;return make('button','',label);},
        appInput(label,value){return Object.assign(make('input'),{value});},
        async prompt(label,options){prompts.push(options.title);return null;},confirm},
    documentOperations:{bindControl:()=>()=>{},refresh(){},setDocument(){},begin:()=>({
      claimDocument:()=>true,setDocument:()=>true,current:()=>true,finish(){}
    })},
    storage:{workspaceOwner:()=> 'owner',pickFile:async()=>pickedFile,workspaceMirrorContext:async()=>({
      files,valid:()=>true,path:name=>name,storage:kind==='anonymous'?'temporary':'mirror'
    })}
  });
  t.after(()=>view.dispose());
  const [content,status]=view.element.children;
  return {content,status,buttons,paper,observer,w,prompts,writes,runs};
}

for(const kind of ['anonymous','account']){
  test(kind+' circuit and CSV saves report the correct persistence',async t=>{
    const {content,status,buttons,w,prompts,writes}=fixture(t,kind);
    const guest=kind==='anonymous';
    const warning=content.children.find(el=>el.className.includes('logic-temporary'));
    assert.equal(Boolean(warning),guest);
    if(guest)assert.match(warning.textContent,/reload or close this tab/);
    assert.equal(status.className,'logic-status');
    assert.equal(content.className,'logic-content');
    await buttons['Save As']();
    assert.equal(prompts[0],guest?'Save temporary circuit as':'Save circuit as');
    await buttons['Save to My files']();
    assert.equal(status.textContent,guest?'Saved /Circuit.logic.json temporarily.':'Saved /Circuit.logic.json to My files.');
    assert.equal(w.title,'Circuit.logic.json — Digital Logic');
    assert.equal(w.launchContext.storage,guest?'temporary':'mirror');
    assert.equal(JSON.parse(new TextDecoder().decode(writes.get('/Circuit.logic.json').data)).devices.gate.type,'And');
    await buttons['Calculate truth table']();
    await buttons['Save truth table CSV']();
    assert.match(writes.get('/Truth-table.csv').data,/^"A","B","Output"/);
    assert.equal(status.textContent,guest?'Truth table saved temporarily: /Truth-table.csv':'Truth table saved to My files: /Truth-table.csv');
  });
}
test('the 402px gate fits a 369px stage after rendering and resizing',t=>{
  const {paper,observer}=fixture(t);
  observer.stage.clientWidth=369;
  observer.notify();
  assert.equal(paper.fits.length,0);
  paper.emit('render:done');
  const {left,right,top,bottom}=paper.fits.at(-1);
  assert.equal(left,right);
  assert.equal(top,30);
  assert.equal(bottom,30);
  assert.ok(left+right+paper.width<=369);
  observer.stage.clientWidth=1271;
  observer.notify();
  assert.equal(paper.fits.at(-1).left,30);
});
test('large circuits stay scrollable, zoom is respected and Stop detaches observers',t=>{
  const {paper,observer,buttons}=fixture(t);
  paper.width=900;
  observer.stage.clientWidth=369;
  paper.emit('render:done');
  assert.ok(paper.fits[0].left>=6);
  paper.zoom=1.5;
  observer.stage.clientWidth=520;
  observer.notify();
  assert.equal(paper.fits.length,1);
  buttons.Stop();
  assert.equal(observer.closed,true);
  assert.equal(paper.listenerCount('render:done'),0);
  paper.zoom=1;
  observer.stage.clientWidth=300;
  observer.notify();
  assert.equal(paper.fits.length,1);
});

function xorCircuit(){
  const circuit={
    connectors:[
      {to:{port:'in2',id:'gate'},from:{id:'b',port:'out'}},
      {to:{port:'in',id:'lamp'},from:{id:'gate',port:'out'}},
      {to:{port:'in1',id:'gate'},from:{id:'a',port:'out'}},
    ],
    devices:{
      b:{label:'B',type:'Button'},
      lamp:{label:'Output',type:'Lamp'},
      gate:{inputs:2,bits:1,label:'A XOR B',type:'Xor'},
      a:{label:'A',type:'Button'},
    },
  };
  return circuit;
}

function circuitFile(circuit){
  return {data:new TextEncoder().encode(JSON.stringify(circuit)),version:'saved',sha256:'a'.repeat(64)};
}

function controls(content){
  const [selector]=content.querySelectorAll('select');
  const [editor]=content.querySelectorAll('textarea');
  const description=content.children.find(el=>el.className==='logic-example-description');
  const warning=content.children.find(el=>el.className==='logic-draft-warning');
  const load=content.querySelectorAll('button').find(el=>el.textContent==='Load example');
  return {selector,editor,description,warning,load,
    select(name){selector.value=name;selector.dispatch('change');},
    edit(source){editor.value=source;editor.dispatch('input');}};
}

test('choosing an example previews it without changing the running circuit or draft',async t=>{
  const {content,buttons,w,runs}=fixture(t);
  const ui=controls(content);
  assert.equal(ui.selector.value,'AND');
  assert.equal(ui.description.role,'status');
  assert.match(ui.description.textContent,/diagram is running the AND example.*both inputs/);
  assert.doesNotMatch(ui.description.textContent,/Load example/);
  const startupDraft=ui.editor.value;
  ui.select('XOR');
  assert.match(ui.description.textContent,/diagram is running the AND example.*Previewing the XOR example.*exactly one input.*Load example/);
  assert.equal(ui.editor.value,startupDraft);
  assert.equal(w.logic.dirty,false);
  assert.equal(runs.length,1);
  assert.equal(runs.at(-1).devices.gate.type,'And');
  await buttons['Load example']();
  assert.equal(ui.selector.value,'XOR');
  assert.match(ui.description.textContent,/diagram is running the XOR example.*exactly one input/);
  assert.doesNotMatch(ui.description.textContent,/Previewing|both inputs/);
  assert.equal(runs.at(-1).devices.gate.type,'Xor');
  assert.equal(w.title,'XOR example — Digital Logic');
});

for(const [kind,storage] of [['account','mirror'],['anonymous','temporary']]){
  test(kind+' Files launch identifies reordered XOR by circuit contents',async t=>{
    const path='/AND.logic.json';
    const file=circuitFile(xorCircuit());
    const launchContext={storage,path,owner:'owner',sha256:file.sha256};
    const {content,runs,w}=fixture(t,kind,{launchContext,stored:[[path,file]]});
    await new Promise(resolve=>setImmediate(resolve));
    const ui=controls(content);
    assert.equal(ui.selector.value,'XOR');
    assert.match(ui.description.textContent,/diagram is running the XOR example.*exactly one input/);
    assert.doesNotMatch(ui.description.textContent,/Previewing|both inputs/);
    assert.equal(runs.at(-1).devices.gate.type,'Xor');
    assert.equal(w.logic.path,path);
    assert.equal(w.logic.dirty,false);
    assert.equal(w.title,'AND.logic.json — Digital Logic');
  });
}

test('a custom draft opened through the picker has no selected matching example',async t=>{
  const path='/XOR.logic.json';
  const custom=xorCircuit();
  custom.devices.gate.propagation=7;
  const {content,buttons,runs,w}=fixture(t,'account',{pickedFile:path,stored:[[path,circuitFile(custom)]]});
  const ui=controls(content);
  ui.select('OR');
  await buttons['Open from My files']();
  assert.equal(ui.selector.value,'');
  assert.equal(ui.load.disabled,true);
  assert.equal(ui.description.textContent,'Running a custom circuit.');
  assert.equal(runs.at(-1).devices.gate.propagation,7);
  assert.equal(w.title,'XOR.logic.json — Digital Logic');
  ui.select('OR');
  assert.match(ui.description.textContent,/Running a custom circuit.*Previewing the OR example/);
  assert.equal(ui.load.disabled,false);
});

test('cancelling an example load preserves the edited draft, saved file and running diagram',async t=>{
  const path='/Saved.logic.json';
  const saved=circuitFile(xorCircuit());
  const confirmations=[];
  let accept=false;
  const {content,buttons,runs,w,writes}=fixture(t,'account',{
    pickedFile:path,stored:[[path,saved]],
    confirm:async(message,options)=>{confirmations.push([message,options.cancelLabel]);return accept;},
  });
  const ui=controls(content);
  await buttons['Open from My files']();
  const original=JSON.parse(ui.editor.value);
  original.devices.lamp.label='My unsaved output';
  const edited=JSON.stringify(original);
  ui.edit(edited);
  ui.select('NOR');
  const binding=w.launchContext;
  const prior=w.logic.edits;
  await buttons['Load example']();
  assert.deepEqual(confirmations,[['Discard unsaved circuit changes?','Keep editing']]);
  assert.equal(w.logic.dirty,true);
  assert.equal(w.logic.edits,prior);
  assert.equal(w.launchContext,binding);
  assert.equal(writes.get(path),saved);
  assert.equal(ui.editor.value,edited);
  assert.equal(ui.selector.value,'NOR');
  assert.equal(ui.warning.hidden,false);
  assert.match(ui.description.textContent,/diagram is running the XOR example.*Previewing the NOR example/);
  assert.equal(runs.at(-1).devices.gate.type,'Xor');
  accept=true;
  await buttons['Load example']();
  assert.equal(w.launchContext,null);
  assert.equal(writes.get(path),saved);
  assert.equal(runs.at(-1).devices.gate.type,'Nor');
  assert.match(ui.description.textContent,/diagram is running the NOR example/);
  assert.doesNotMatch(ui.description.textContent,/Previewing/);
});

test('changing the pending selection while confirming leaves unsaved work intact',async t=>{
  let finish;
  const confirm=()=>new Promise(resolve=>{finish=resolve;});
  const {content,status,buttons,runs}=fixture(t,'account',{confirm});
  const ui=controls(content);
  const source=ui.editor.value+'\n';
  ui.edit(source);
  ui.select('NOT');
  const receipt=buttons['Load example']();
  ui.select('NAND');
  finish(true);
  await receipt;
  assert.equal(ui.editor.value,source);
  assert.equal(runs.length,1);
  assert.match(status.textContent,/selected example changed while confirming/);
  assert.match(ui.description.textContent,/diagram is running the AND example.*Previewing the NAND example/);
});

test('a failed Run retains the running example and the pending preview',t=>{
  const {content,status,buttons,runs}=fixture(t);
  const ui=controls(content);
  ui.select('XOR');
  ui.edit('{');
  assert.equal(buttons.Run(),false);
  assert.equal(runs.length,1);
  assert.match(status.textContent,/previous simulation is unchanged/);
  assert.match(ui.description.textContent,/diagram is running the AND example.*Previewing the XOR example/);
  assert.equal(ui.warning.hidden,false);
  buttons.Stop();
  assert.match(ui.description.textContent,/^Simulation stopped.*Previewing the XOR example/);
});
