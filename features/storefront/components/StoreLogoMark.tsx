import { keystoneContext } from '@/features/keystone/context';
import { DEFAULT_STORE_LOGO_COLOR, DEFAULT_STORE_LOGO_ICON } from '@/features/platform/store-settings/lib/store-logo';

// The company mark as E-commerce's storefront header renders it (modules/layout/components/logo): the saved logo and hue.
export async function StoreLogoMark({ size = 32 }: { size?: number }) {
  const row = await (keystoneContext.prisma as any).companySettings
    .findUnique({ where: { singletonKey: 'company' }, select: { logoIcon: true, logoColor: true } })
    .catch(() => null);
  return (
    <div
      dangerouslySetInnerHTML={{ __html: row?.logoIcon || DEFAULT_STORE_LOGO_ICON }}
      style={{ filter: `hue-rotate(${row?.logoColor || DEFAULT_STORE_LOGO_COLOR}deg)`, width: size, height: size }}
      className="shrink-0 [&>svg]:block [&>svg]:h-full [&>svg]:w-full"
      data-testid="store-logo-mark"
    />
  );
}
