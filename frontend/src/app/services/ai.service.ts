import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

@Injectable({providedIn:'root'})
export class AiService {
  private http=inject(HttpClient);
  ask(prompt:string,lessonId?:string):Observable<{answer:string}>{return this.http.post<{answer:string}>(`${environment.apiUrl}/ai/ask`,{prompt,lessonId});}
}
