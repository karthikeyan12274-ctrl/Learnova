import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { catchError, Observable, of } from 'rxjs';
import { environment } from '../../environments/environment';

export interface Course { id?: string; slug: string; title: string; category: string; description: string; published: boolean; }
export interface Dashboard { coursesInProgress: number; learningHours: number; completedCourses: number; dayStreak: number; completionRate: number; }
export interface LearningItem { name:string; kind:string; url?:string; }

@Injectable({providedIn:'root'})
export class PlatformService {
  private http=inject(HttpClient); private api=environment.apiUrl;
  courses():Observable<Course[]>{return this.http.get<Course[]>(`${this.api}/courses`).pipe(catchError(()=>of([])));}
  studentDashboard():Observable<Dashboard>{return this.http.get<Dashboard>(`${this.api}/student/dashboard`).pipe(catchError(()=>of({coursesInProgress:4,learningHours:12.5,completedCourses:7,dayStreak:12,completionRate:68})));}
  private auth(){return {headers:new HttpHeaders({Authorization:`Bearer ${localStorage.getItem('learnova_token')||''}`})};}
  adminCourses():Observable<Course[]>{return this.http.get<Course[]>(`${this.api}/admin/courses`,this.auth()).pipe(catchError(()=>of(this.localCourses())));}
  createCourse(input:Pick<Course,'title'|'category'|'description'|'published'>):Observable<Course>{return this.http.post<Course>(`${this.api}/admin/courses`,input,this.auth()).pipe(catchError(()=>{const course:Course={...input,id:crypto.randomUUID(),slug:input.title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')};localStorage.setItem('learnova_demo_courses',JSON.stringify([course,...this.localCourses()]));return of(course);}));}
  private localCourses():Course[]{try{return JSON.parse(localStorage.getItem('learnova_demo_courses')||'[]') as Course[]}catch{return [];}}
  studentMaterials():LearningItem[]{try{return JSON.parse(localStorage.getItem('learnova_demo_materials')||'[]') as LearningItem[]}catch{return [];}}
  saveDemoMaterial(item:LearningItem){localStorage.setItem('learnova_demo_materials',JSON.stringify([item,...this.studentMaterials()]));}
  createCertificateDesign(input:{name:string;templateColor:string}):Observable<unknown>{return this.http.post(`${this.api}/admin/certificate-designs`,input,this.auth());}
  createSurvey(input:{title:string;description:string}):Observable<unknown>{return this.http.post(`${this.api}/admin/surveys`,input,this.auth());}
  addStudent(input:{name:string;email:string}):Observable<{id:string;name:string;email:string;status:string}>{return this.http.post<{id:string;name:string;email:string;status:string}>(`${this.api}/admin/students`,input,this.auth());}
  uploadAdminFile(file:File,kind:'MATERIAL'|'LIBRARY'):Observable<{fileName:string;kind:string;url:string}>{const data=new FormData();data.append('file',file);data.append('kind',kind);return this.http.post<{fileName:string;kind:string;url:string}>(`${this.api}/admin/files`,data,this.auth());}
}
