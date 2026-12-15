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
    Object.assign(this,{tag,className,textContent,children:[]});
  }
  append(...nodes) {
    this.children.push(...nodes);
    if(this.tag==='select')this.value??=nodes[0].value;
  }
  replaceChildren(...nodes){this.children=nodes;}
  setAttribute(k,v){this[k]=v;}
  addEventListener(){}
  remove(){}
  querySelectorAll(tag){
    return this.children.flatMap(n=>n.tag===tag?[n]:n.querySelectorAll(tag));
  }
}
function fixture(t,kind='anonymous'){
  let paper,observer;
  const prompts=[],buttons={},writes=new Map(),w={};
  class ResizeObserver {
    constructor(fn){this.notify=fn;observer=this;}
    observe(stage){this.stage=stage;}
    disconnect(){this.closed=true;}
  }
  class Circuit {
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
    start(){}
    shutdown(){}
  }
  const make=(...args)=>new Element(...args);
  const mount=vm.runInNewContext(code+'\nmount',{
    document:{createElement:make},ResizeObserver,Circuit,HeadlessCircuit:Circuit,
    Vector3vl:{one:1,zero:0},$:node=>node,TextEncoder,TextDecoder,setTimeout,queueMicrotask
  });
  const files={
    async stat(path){if(!writes.has(path))throw Error('File not found.');return writes.get(path);},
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
        async prompt(label,options){prompts.push(options.title);return null;}},
    documentOperations:{bindControl:()=>()=>{},refresh(){},begin:()=>({
      claimDocument:()=>true,setDocument:()=>true,current:()=>true,finish(){}
    })},
    storage:{workspaceOwner:()=> 'owner',workspaceMirrorContext:async()=>({
      files,valid:()=>true,path:name=>name,storage:kind==='anonymous'?'temporary':'mirror'
    })}
  });
  t.after(()=>view.dispose());
  const [content,status]=view.element.children;
  return {content,status,buttons,paper,observer,w,prompts,writes};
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
