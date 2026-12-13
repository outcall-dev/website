import { SiteHeader } from '@/components/marketing/site-header';
import { SiteFooter } from '@/components/marketing/site-footer';
import './marketing.css';

export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="marketing">
      <SiteHeader />
      <main>{children}</main>
      <SiteFooter />
    </div>
  );
}
