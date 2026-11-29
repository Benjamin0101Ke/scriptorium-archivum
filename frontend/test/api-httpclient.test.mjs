import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,unlinkSync} from 'node:fs';
import ts from 'typescript';
import '@angular/compiler';
import {createEnvironmentInjector,ɵINJECTOR_SCOPE,PendingTasks} from '@angular/core';
import {HttpClient,HttpErrorResponse,HttpHeaderResponse,provideHttpClient,withXhr} from '@angular/common/http';
import {HttpTestingController,provideHttpClientTesting} from '@angular/common/http/testing';

// Compila el servicio real: solo sustituye la configuracion de URL para esta prueba.
const runtime=new URL('./.api-httpclient-runtime.mjs',import.meta.url);
const source=readFileSync(new URL('../src/app/core/api.ts',import.meta.url),'utf8')
 .replace("import {settings} from './settings';","const settings={demo:false,apiUrl:'/api'};");
writeFileSync(runtime,ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ES2022,experimentalDecorators:true}}).outputText);
const {Api}=await import(runtime.href);
unlinkSync(runtime);
const user={id:'1',nombre:'Persona de prueba',correo:'persona@scriptorium.test',rol:'Estudiante'};
async function fixture(){
 const injector=createEnvironmentInjector([{provide:ɵINJECTOR_SCOPE,useValue:'root'},
  // Este test de transporte no arranca una aplicacion ni su renderizador.
  {provide:PendingTasks,useValue:{add:()=>()=>{}}},
  provideHttpClient(withXhr()),provideHttpClientTesting(),Api]);
 const api=injector.get(Api),http=injector.get(HttpTestingController);
 http.expectOne('/api/auth/me').flush(user);await api.ready;
 return {api,http,close(){http.verify({ignoreCancelled:true});injector.destroy();}};
}
const tick=()=>new Promise(resolve=>setTimeout(resolve,0));

test('HttpClient conserva JSON, metodos, sesion y respuestas del servicio Api',async()=>{
 const f=await fixture();try{
  const result=f.api.request('/auth/perfil','PUT',{nombre:'Nuevo nombre'});
  const r=f.http.expectOne('/api/auth/perfil');assert.equal(r.request.method,'PUT');
  assert.deepEqual(r.request.body,{nombre:'Nuevo nombre'});assert.equal(r.request.withCredentials,false);
  r.flush({...user,nombre:'Nuevo nombre'});assert.equal((await result).nombre,'Nuevo nombre');
 }finally{f.close();}
});
test('FormData conserva el archivo sin imponer un boundary manual',async()=>{
 const f=await fixture();try{
  const body=new FormData();body.set('archivo',new File(['contenido'],'foto.png',{type:'image/png'}));
  const p=f.api.request('/auth/foto','POST',body),r=f.http.expectOne('/api/auth/foto');
  assert.equal(r.request.body,body);assert.equal(r.request.headers.has('Content-Type'),false);
  r.flush(user);await p;
 }finally{f.close();}
});
test('un 401 protegido limpia la sesion y conserva status y detalles',async()=>{
 const f=await fixture();try{
  const p=f.api.request('/mis-envios'),r=f.http.expectOne('/api/mis-envios');
  r.flush({error:'Inicia sesion'},{status:401,statusText:'Unauthorized'});
  await assert.rejects(p,e=>e.status===401&&e.message.includes('sesión venció')&&e.details.error==='Inicia sesion');
  assert.equal(f.api.user(),null);
 }finally{f.close();}
});
test('el 401 de login muestra el error de credenciales de la API',async()=>{
 const f=await fixture();try{
  const p=f.api.login('persona@scriptorium.test','incorrecta');
  f.http.expectOne('/api/auth/login').flush({error:'Correo o contraseña incorrectos.'},{status:401,statusText:'Unauthorized'});
  await assert.rejects(p,e=>e.status===401&&e.message==='Correo o contraseña incorrectos.');
 }finally{f.close();}
});
test('los errores JSON de una descarga blob conservan el motivo de rechazo',async()=>{
 const f=await fixture();try{
  const p=f.api.pdf('/trabajos/1/pdf?operacion=lectura');
  f.http.expectOne('/api/trabajos/1/pdf?operacion=lectura').flush(new Blob([JSON.stringify({error:'Lectura no autorizada'})],{type:'application/json'}),{status:403,statusText:'Forbidden'});
  await assert.rejects(p,e=>e.status===403&&e.message==='Lectura no autorizada');
 }finally{f.close();}
});
test('valida la firma del PDF y conserva la peticion Range',async()=>{
 const f=await fixture();try{
  const p=f.api.pdfUrl('/trabajos/1/pdf?operacion=lectura');
  const r=f.http.expectOne('/api/trabajos/1/pdf?operacion=lectura');assert.equal(r.request.headers.get('Range'),'bytes=0-4');
  r.flush(new Blob(['%PDF-'],{type:'application/pdf'}),{status:206,statusText:'Partial Content',headers:{'Content-Type':'application/pdf'}});
  assert.equal(await p,'/api/trabajos/1/pdf?operacion=lectura');
 }finally{f.close();}
});
test('un servidor que ignora Range se cancela al recibir cabeceras PDF',async()=>{
 const f=await fixture();try{
  const p=f.api.pdfUrl('/trabajos/1/pdf?operacion=lectura'),r=f.http.expectOne('/api/trabajos/1/pdf?operacion=lectura');
  r.event(new HttpHeaderResponse({status:200,headers:new (await import('@angular/common/http')).HttpHeaders({'Content-Type':'application/pdf'})}));
  await p;assert.equal(r.cancelled,true);
 }finally{f.close();}
});
test('el PDF con firma falsa se rechaza aunque la API responda 206',async()=>{
 const f=await fixture();try{
  const p=f.api.pdfUrl('/pdf');f.http.expectOne('/api/pdf').flush(new Blob(['falso'],{type:'application/pdf'}),{status:206,statusText:'Partial Content',headers:{'Content-Type':'application/pdf'}});
  await assert.rejects(p,/PDF válido/);
 }finally{f.close();}
});
test('la carga por partes conserva metadatos, progreso y limpieza',async()=>{
 const f=await fixture();try{
  const body=new FormData();body.set('archivo',new File([new Uint8Array(9*1024*1024)],'anexo.pdf'));body.set('titulo','Titulo del trabajo');
  const p=f.api.request('/mis-envios','POST',body);
  f.http.expectOne('/api/cargas').flush({id:'carga-1',parte_bytes:8*1024*1024});await tick();
  let r=f.http.expectOne('/api/cargas/carga-1/partes/0');assert.equal(r.request.method,'PUT');assert.equal(r.request.body.size,8*1024*1024);r.flush({ok:true});await tick();
  assert.equal(f.api.cargaProgreso().porcentaje,88);
  r=f.http.expectOne('/api/cargas/carga-1/partes/1');assert.equal(r.request.body.size,1024*1024);r.flush({ok:true});await tick();
  r=f.http.expectOne('/api/mis-envios');assert.equal(r.request.body.get('carga_id'),'carga-1');assert.equal(r.request.body.get('titulo'),'Titulo del trabajo');assert.equal(r.request.body.has('archivo'),false);r.flush({id:'2'});
  assert.deepEqual(await p,{id:'2'});f.http.expectOne('/api/cargas/carga-1').flush({ok:true});assert.equal(f.api.cargaProgreso(),null);
 }finally{f.close();}
});
test('cancelar una carga cancela HttpClient y limpia el temporal',async()=>{
 const f=await fixture();try{
  const body=new FormData();body.set('archivo',new File([new Uint8Array(9*1024*1024)],'anexo.pdf'));
  const p=f.api.request('/mis-envios','POST',body);f.http.expectOne('/api/cargas').flush({id:'cancelar',parte_bytes:8*1024*1024});await tick();
  const r=f.http.expectOne('/api/cargas/cancelar/partes/0');f.api.cancelarCarga();
  await assert.rejects(p,/Carga cancelada/);assert.equal(r.cancelled,true);f.http.expectOne('/api/cargas/cancelar').flush({ok:true});assert.equal(f.api.cargaProgreso(),null);
 }finally{f.close();}
});
