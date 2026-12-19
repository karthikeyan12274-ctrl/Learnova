import { Routes } from '@angular/router';
import { HomeComponent } from './pages/home.component';
import { CoursesComponent } from './pages/courses.component';
export const routes: Routes = [
  {path:'',component:HomeComponent},
  {path:'courses',component:CoursesComponent},
  {path:'student',loadChildren:()=>import('./student.routes').then(m=>m.STUDENT_ROUTES)},
  {path:'admin',loadChildren:()=>import('./admin.routes').then(m=>m.ADMIN_ROUTES)},
  {path:'**',redirectTo:''}
];
