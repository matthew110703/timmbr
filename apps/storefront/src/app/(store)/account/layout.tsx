import { Container, PageHeader } from '@timmbr/ui';
import { AccountChrome } from '@/app/(store)/account/_components/AccountChrome';
import { AccountNav } from '@/app/(store)/account/_components/AccountNav';
import { requireUser } from '@/app/(store)/account/_lib/session';
import { strings } from '@/app/(store)/account/strings';
import { primaryContact } from '@/app/(store)/account/_lib/user';

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  return (
    <Container maxWidth="2xl" className="py-6 lg:py-10">
      <AccountChrome
        header={
          <PageHeader
            title={strings.account.title}
            description={strings.account.summary(user.name, primaryContact(user))}
            size="lg"
          />
        }
        nav={<AccountNav />}
      >
        {children}
      </AccountChrome>
    </Container>
  );
}
