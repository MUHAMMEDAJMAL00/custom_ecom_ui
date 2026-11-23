import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule, Routes } from '@angular/router';
import { SellerGuard } from './seller.guard';
import { SellerAuthComponent } from './pages/seller-auth/seller-auth.component';
import { SellerPortalComponent } from './pages/seller-portal/seller-portal.component';
import { SellerDashboardComponent } from './pages/seller-dashboard/seller-dashboard.component';
import { SellerProductsComponent } from './pages/seller-products/seller-products.component';
import { SellerOrdersComponent } from './pages/seller-orders/seller-orders.component';
import { SellerPayoutsComponent } from './pages/seller-payouts/seller-payouts.component';
import { SellerProfileComponent } from './pages/seller-profile/seller-profile.component';
import { SellerTopbarComponent } from './components/seller-topbar/seller-topbar.component';

// Seller Centre (marketplace module). Loaded only when the shop has marketplace on.
const routes: Routes = [
  { path: 'login', component: SellerAuthComponent, data: { mode: 'login' } },
  { path: 'register', component: SellerAuthComponent, data: { mode: 'register' } },
  {
    path: '',
    component: SellerPortalComponent,
    canActivate: [SellerGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', component: SellerDashboardComponent },
      { path: 'products', component: SellerProductsComponent },
      { path: 'orders', component: SellerOrdersComponent },
      { path: 'payouts', component: SellerPayoutsComponent },
      { path: 'profile', component: SellerProfileComponent },
    ],
  },
];

@NgModule({
  declarations: [
    SellerAuthComponent,
    SellerPortalComponent,
    SellerDashboardComponent,
    SellerProductsComponent,
    SellerOrdersComponent,
    SellerPayoutsComponent,
    SellerProfileComponent,
    SellerTopbarComponent,
  ],
  imports: [CommonModule, FormsModule, RouterModule.forChild(routes)],
})
export class SellerModule {}
