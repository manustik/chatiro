import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { TenantService } from '../services/tenant.service';

/** Requires user to have a tenant — redirects to /onboarding otherwise */
export const tenantGuard: CanActivateFn = async () => {
  const tenantService = inject(TenantService);
  const router = inject(Router);

  const tenant = await tenantService.loadTenant();

  if (tenant) return true;

  // If the check wasn't cached (network error), allow through
  // to avoid redirect loops when backend is down
  if (!tenantService.isChecked) return true;

  return router.createUrlTree(['/onboarding']);
};

/** Requires user to NOT have a tenant — redirects to /dashboard otherwise */
export const noTenantGuard: CanActivateFn = async () => {
  const tenantService = inject(TenantService);
  const router = inject(Router);

  const tenant = await tenantService.loadTenant();

  if (!tenant) return true;

  return router.createUrlTree(['/dashboard']);
};
