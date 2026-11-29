import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,unlinkSync} from 'node:fs';
import ts from 'typescript';
import '@angular/compiler';
import {createEnvironmentInjector,ɵINJECTOR_SCOPE,PendingTasks} from '@angular/core';
import {provideHttpClient,withXhr} from '@angular/common/http';
import {HttpTestingController,provideHttpClientTesting} from '@angular/common/http/testing';

const runtime=new URL('./.actualizaciones-runtime.mjs',import.meta.url);
const source=readFileSync(new URL('../src/app/core/actualizaciones.ts',import.meta.url),'utf8')
 .replace("import {settings} from './settings';","const settings={demo:false,apiUrl:'/api'};");
writeFileSync(runtime,ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022,experimentalDecorators:true}}).outputText);
const {Actualizaciones}=await import(runtime.href);
unlinkSync(runtime);

async function fixture(run){
 const saved=['document','navigator','EventSource'].map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]);
 Object.defineProperty(globalThis,'document',{configurable:true,value:{hidden:false}});
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{onLine:true}});
 Object.defineProperty(globalThis,'EventSource',{configurable:true,value:undefined});
 const injector=createEnvironmentInjector([{provide:ɵINJECTOR_SCOPE,useValue:'root'},
  {provide:PendingTasks,useValue:{add:()=>()=>{}}},provideHttpClient(withXhr()),provideHttpClientTesting(),Actualizaciones]);
 const service=injector.get(Actualizaciones),http=injector.get(HttpTestingController);
 try{await run(service,http);http.verify();}
 finally{injector.destroy();for(const [key,descriptor] of saved){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete globalThis[key];}}
}

test('el sondeo notifica solo las areas modificadas y evita consultas simultaneas',async()=>fixture(async(service,http)=>{
 let catalogos=0,trabajos=0;
 service.watch(['catalogos'],()=>catalogos++,{onDestroy(){}});
 service.watch(['trabajos'],()=>trabajos++,{onDestroy(){}});
 const first=service.comprobar();await service.comprobar();
 const request=http.expectOne('/api/cambios/estado');
 assert.equal(request.request.timeout,8000);
 assert.equal(request.request.headers.get('Cache-Control'),'no-cache');
 request.flush({inicio:'servidor-1',versiones:{catalogos:1,trabajos:1}});await first;
 assert.equal(catalogos,1);assert.equal(trabajos,1);
 const next=service.comprobar();http.expectOne('/api/cambios/estado').flush({inicio:'servidor-1',versiones:{catalogos:2,trabajos:1}});await next;
 assert.equal(catalogos,2);assert.equal(trabajos,1);
}));

test('un fallo temporal permite reintentar y un reinicio actualiza todas las areas',async()=>fixture(async(service,http)=>{
 let notified=0;service.watch(['trabajos'],()=>notified++,{onDestroy(){}});
 const failed=service.comprobar();http.expectOne('/api/cambios/estado').flush({error:'Temporal'},{status:503,statusText:'Unavailable'});await failed;
 assert.equal(notified,0);
 const retry=service.comprobar();http.expectOne('/api/cambios/estado').flush({inicio:'uno',versiones:{}});await retry;
 const restart=service.comprobar();http.expectOne('/api/cambios/estado').flush({inicio:'dos',versiones:{}});await restart;
 assert.equal(notified,2);
}));
