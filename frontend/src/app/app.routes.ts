import { Routes } from '@angular/router';
import { HomeComponent } from './pages/home.component';
import { CoursesComponent } from './pages/courses.component';
import { StudentLoginComponent } from './pages/student-login.component';
import { AdminLoginComponent } from './pages/admin-login.component';
import { VerifyCertificateComponent } from './pages/verify-certificate.component';
import { adminOnlyGuard } from './guards/admin.guard';
import { studentAuthGuard } from './guards/student.guard';
export const routes: Routes = [
  {path:'',component:HomeComponent},
  {path:'courses',component:CoursesComponent},
  {path:'verify/:code',component:VerifyCertificateComponent},
  {path:'student/login',component:StudentLoginComponent},
  {path:'admin/login',component:AdminLoginComponent},
  {path:'student',canActivate:[studentAuthGuard],loadChildren:()=>import('./student.routes').then(m=>m.STUDENT_ROUTES)},
  {path:'admin',canActivate:[adminOnlyGuard],loadChildren:()=>import('./admin.routes').then(m=>m.ADMIN_ROUTES)},
  {path:'**',redirectTo:''}
];
