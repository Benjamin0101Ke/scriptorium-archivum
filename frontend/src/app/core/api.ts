import {Injectable,inject,signal} from '@angular/core';
import {HttpClient,HttpErrorResponse,HttpEventType,HttpHeaders} from '@angular/common/http';
import {filter,firstValueFrom,fromEvent,takeUntil} from 'rxjs';
import {settings} from './settings';
export type Avatar = 'turquesa' | 'violeta';
export type Tema = 'sistema' | 'claro' | 'oscuro';
export type Rol = 'Biblioteca' | 'Lector' | 'Estudiante' | 'Docente revisor' | 'Administrador' | 'Superadministrador';
export const puedeEnviar = (rol?: Rol) => rol === 'Lector' || rol === 'Estudiante' || rol === 'Superadministrador';
export interface User {id:string;nombre:string;correo:string;rol:Rol;avatar?:Avatar;tema?:Tema;foto?:string|null;id_carrera?:number|null;id_plan?:number|null}
export interface Trabajo {id:string;titulo:string;autores:string[];anio:number;carrera:string;area:string;areas?:string[];tipo:string;resumen:string;lectura:boolean;descarga:boolean;estado?:string;estrellas?:number;enlaces?:{id:string;url:string;tipo:string;descripcion:string}[]}
@Injectable({providedIn:'root'})
export class Api {
 private readonly http=inject(HttpClient);
 demo=settings.demo;
 readonly cargaProgreso=signal<{nombre:string;porcentaje:number;procesando:boolean}|null>(null);
 private cargaAbortador?:AbortController;
 user=signal<User|null>(null);ready=this.restore();
 async pdf(path:string):Promise<Blob>{
 const pdf=await this.request<Blob>(path,'GET',undefined,'pdf');
 if(!(pdf instanceof Blob)||await pdf.slice(0,5).text()!=='%PDF-')
  throw new Error('La API no devolvió un PDF válido.');
 return pdf.type==='application/pdf'?pdf:new Blob([pdf],{type:'application/pdf'});
 }
 async pdfUrl(path:string):Promise<string>{
  if(this.demo)return URL.createObjectURL(await this.pdf(path));
  const url=settings.apiUrl+path;
  try{
   // Al recibir 200 bastan las cabeceras: cancelar evita descargar todo el PDF.
   const r=await firstValueFrom(this.http.get(url,{withCredentials:false,headers:{Range:'bytes=0-4'},observe:'events',responseType:'blob',reportProgress:true}).pipe(
    filter(e=>e.type===HttpEventType.Response||(e.type===HttpEventType.ResponseHeader&&e.status===200))));
   if(r.type!==HttpEventType.Response&&r.type!==HttpEventType.ResponseHeader)throw new Error('Respuesta inesperada del PDF.');
   if(!r.headers.get('Content-Type')?.startsWith('application/pdf'))throw new Error('El archivo no es un PDF válido.');
   if(r.type===HttpEventType.Response&&r.status===206&&await r.body?.text()!=='%PDF-')throw new Error('El archivo no es un PDF válido.');
  }catch(e){throw await this.error(e,path);}
  return url;
 }
 async request<T=any>(path:string,method='GET',body?:unknown,format:'json'|'pdf'='json'):Promise<T> {
 if(this.demo)return (await import('./demo')).demoRequest(path,method,body);
 if(body instanceof FormData&&path!=='/auth/foto'&&method==='POST'){
  const archivo=body.get('archivo');
  if(archivo instanceof File){
   if(archivo.size>6*1024*1024*1024)throw new Error('El archivo supera el máximo de 6 GB.');
   if(archivo.size>8*1024*1024)return this.enviarArchivo<T>(path,body,archivo);
  }
 }
 try{
  const options={body,withCredentials:false,headers:new HttpHeaders({Accept:format==='pdf'?'application/pdf':'application/json'})};
  // HttpClient serializa JSON y conserva el boundary de FormData automáticamente.
  if(format==='pdf')return await firstValueFrom(this.http.request(method,settings.apiUrl+path,{...options,responseType:'blob'})) as T;
  return await firstValueFrom(this.http.request<T>(method,settings.apiUrl+path,options));
 }catch(e){throw await this.error(e,path);}
 }
 private async error(error:unknown,path:string):Promise<Error>{
  if(!(error instanceof HttpErrorResponse))return error instanceof Error?error:new Error('No se pudo completar la operación.');
  if(error.status===0)return Object.assign(new Error('No se pudo conectar. Verifica que la API esté encendida.'),{status:0});
  let data=error.error;
  if(data instanceof Blob){try{data=JSON.parse(await data.text());}catch{data=null;}}
  if(typeof data==='string'){try{data=JSON.parse(data);}catch{data=null;}}
  if(error.status===401&&path!=='/auth/login'&&this.user()){
   this.user.set(null);
   return Object.assign(new Error('La sesión venció. Vuelve a iniciar sesión.'),{status:401,details:data});
  }
  return Object.assign(new Error(data?.error||'No se pudo completar la operación.'),{status:error.status,details:data});
 }
 cancelarCarga(){this.cargaAbortador?.abort();}
 private async enviarArchivo<T>(path:string,body:FormData,archivo:File):Promise<T>{
  if(this.cargaProgreso())throw new Error('Espera a que termine la carga actual.');
  const abortador=new AbortController();this.cargaAbortador=abortador;
  this.cargaProgreso.set({nombre:archivo.name,porcentaje:0,procesando:false});
  let id:string|undefined;
  try{
   const carga=await this.request<{id:string;parte_bytes:number}>('/cargas','POST',{nombre:archivo.name,tamano_bytes:archivo.size});
   id=carga.id;
   for(let inicio=0,parte=0;inicio<archivo.size;inicio+=carga.parte_bytes,parte++){
    const fin=Math.min(inicio+carga.parte_bytes,archivo.size);
    for(let intento=0;;intento++){
     try{
      if(abortador.signal.aborted)throw new Error('Carga cancelada.');
      try{
       await firstValueFrom(this.http.put(settings.apiUrl+'/cargas/'+id+'/partes/'+parte,archivo.slice(inicio,fin),{withCredentials:false,headers:{'Content-Type':'application/octet-stream'}}).pipe(takeUntil(fromEvent(abortador.signal,'abort'))));
      }catch(e){throw await this.error(e,'/cargas/'+id+'/partes/'+parte);}
      break;
     }catch(e:any){
      if(abortador.signal.aborted||intento>=2||(e.status&&e.status<500&&![408,429].includes(e.status)))throw e;
      await new Promise(resolve=>setTimeout(resolve,1000*(intento+1)));
     }
    }
    this.cargaProgreso.set({nombre:archivo.name,porcentaje:Math.floor(fin*100/archivo.size),procesando:fin===archivo.size});
   }
   if(abortador.signal.aborted)throw new Error('Carga cancelada.');
   const datos=new FormData();
   body.forEach((value,key)=>{if(key!=='archivo')datos.append(key,value);});
   datos.set('carga_id',id);
   return await this.request<T>(path,'POST',datos);
  }catch(e:any){
   if(abortador.signal.aborted)throw new Error('Carga cancelada.');
   throw e;
  }finally{
   if(id)void firstValueFrom(this.http.delete(settings.apiUrl+'/cargas/'+id,{withCredentials:false,timeout:10000})).catch(()=>undefined);
   this.cargaAbortador=undefined;this.cargaProgreso.set(null);
  }
 }
 async restore(){try{this.user.set(await this.request<User>('/auth/me'));}catch{this.user.set(null);}}
 async login(correo:string,password:string){this.user.set(await this.request<User>('/auth/login','POST',{correo,password}));}
 async register(nombres:string,apellidos:string,correo:string,password:string,id_carrera?:number|null,id_plan?:number|null){
  this.user.set(await this.request<User>('/auth/registro','POST',{nombres,apellidos,correo,password,id_carrera,id_plan}));
 }
 async updateProfile(profile:{nombre?:string;avatar?:Avatar;tema?:Tema;id_carrera?:number|null;id_plan?:number|null}){
  this.user.set(await this.request<User>('/auth/perfil','PUT',profile));
 }
 async changePassword(actual:string,nueva:string){
  await this.request('/auth/contrasena','PUT',{actual,nueva});
 }
 async uploadPhoto(file:File){
  const body=new FormData();
  body.set('archivo',file);
  this.user.set(await this.request<User>('/auth/foto','POST',body));
 }
 async removePhoto(){this.user.set(await this.request<User>('/auth/foto','DELETE'));}
 async logout(){await this.request('/auth/logout','POST');this.user.set(null);}
}
