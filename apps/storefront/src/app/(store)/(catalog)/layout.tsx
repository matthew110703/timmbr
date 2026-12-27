import { Container } from '@timmbr/ui';

export default function CatalogLayout({ children }: { children: React.ReactNode }) {
  return <Container maxWidth="2xl">{children}</Container>;
}
