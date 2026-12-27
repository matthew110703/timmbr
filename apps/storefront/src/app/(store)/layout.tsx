import { GlobalFooter, GlobalHeader } from '@timmbr/cms';
import { getLandingSaleBanner } from '@/lib/api/cms';
import { ShellSaleBanner } from '@/components/Header/ShellSaleBanner';
import { ASSETS } from '../../../public';

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const saleBanner = await getLandingSaleBanner();

  return (
    <>
      <GlobalHeader
        variant="store"
        zoneContext="shell"
        assets={{
          logo: ASSETS.brandLogo,
          miniLogo: ASSETS.brandMiniLogo,
        }}
        useStickyShell
        navHeaderClassName="shadow-sm backdrop-blur-md bg-bg-2/95"
        belowNav={<ShellSaleBanner data={saleBanner} />}
      />
      <main className="flex-1 overflow-x-clip">{children}</main>
      <GlobalFooter zoneContext="shell" assets={{ logo: ASSETS.brandLogo }} />
    </>
  );
}
