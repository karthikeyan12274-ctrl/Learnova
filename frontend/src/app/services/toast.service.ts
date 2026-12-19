import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';
@Injectable({providedIn:'root'}) export class ToastService { readonly messages$=new Subject<string>(); show(message:string){this.messages$.next(message);} }
