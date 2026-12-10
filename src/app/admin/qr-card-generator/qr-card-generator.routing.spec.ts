/**
 * Routing spec — verifies that /admin/cards is registered with AdminRoleGuard
 * and uses QrCardGeneratorComponent. Reads directly from the exported appRoutes
 * array so this test does not require a full module boot.
 */

import { appRoutes } from '../../app-routing.module';
import { AdminRoleGuard } from '../../guards/admin-role.guard';
import { QrCardGeneratorComponent } from './qr-card-generator.component';

describe('/admin/cards route configuration', () => {

  it('/admin/cards route exists under the admin path block', () => {
    const adminBlock = appRoutes.find(r => r.path === 'admin');
    expect(adminBlock).toBeDefined();

    const cardsRoute = (adminBlock as any).children?.find((r: any) => r.path === 'cards');
    expect(cardsRoute).toBeDefined();
  });

  it('/admin/cards uses QrCardGeneratorComponent', () => {
    const adminBlock = appRoutes.find(r => r.path === 'admin');
    const cardsRoute = (adminBlock as any).children?.find((r: any) => r.path === 'cards');
    expect(cardsRoute?.component).toBe(QrCardGeneratorComponent);
  });

  it('/admin/cards is guarded by AdminRoleGuard', () => {
    const adminBlock = appRoutes.find(r => r.path === 'admin');
    const cardsRoute = (adminBlock as any).children?.find((r: any) => r.path === 'cards');
    const guards: any[] = cardsRoute?.canActivate ?? [];
    expect(guards).toContain(AdminRoleGuard);
  });
});
