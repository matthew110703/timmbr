import { GlobalHeader } from '@timmbr/cms';
import { Container } from '@timmbr/ui';
import { ASSETS } from '../../../public';

export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <GlobalHeader
        variant="checkout"
        zoneContext="checkout"
        assets={{
          logo: ASSETS.brandLogo,
          miniLogo: ASSETS.brandMiniLogo,
        }}
      />
      <main className="flex-1">
        <Container maxWidth="2xl" padded className="pb-36 lg:pb-16">
          {children}
        </Container>
      </main>
    </>
  );
}
