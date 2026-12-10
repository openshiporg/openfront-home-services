import { q, companyTimeZone, localToday } from '../../lib/server';
import { Page } from '../../components/ui';
import { BookingWizard } from '../components/BookingWizard';

type Lead = { id: string; ref: string; status: string; contactName: string; phoneE164: string | null; email: string | null; summary: string; requestedJobType: { id: string } | null };

/** Book a job (CSR): customer → problem → window with room → hold → book. Opened from a lead, it starts with the lead's answers and books the lead. */
export default async function BookPage({ searchParams }: { searchParams?: Promise<{ lead?: string }> }) {
  const leadId = (await searchParams)?.lead;
  const [d, tz, fromLead] = await Promise.all([
    q<{ jobTypes: { id: string; code: string; name: string; priority: string; businessUnit: { name: string } | null }[] }>(`{
      jobTypes(where: { active: { equals: true } }, orderBy: [{ name: asc }]) { id code name priority businessUnit { name } }
    }`),
    companyTimeZone(),
    typeof leadId === 'string' && leadId
      ? q<{ lead: Lead | null }>(`query($id: ID!) { lead(where: { id: $id }) { id ref status contactName phoneE164 email summary requestedJobType { id } } }`, { id: leadId }).then(r => r.lead).catch(() => null)
      : null,
  ]);
  const lead = fromLead && ['new', 'contacted', 'qualified'].includes(fromLead.status) ? fromLead : null;
  return (
    <Page title={lead ? `Book a job · lead ${lead.ref}` : 'Book a job'}>
      <BookingWizard timeZone={tz} today={localToday(tz)} jobTypes={d.jobTypes.map(t => ({ id: t.id, code: t.code, name: t.name, priority: t.priority, businessUnit: t.businessUnit?.name ?? '' }))}
        lead={lead ? { id: lead.id, name: lead.contactName, phone: lead.phoneE164 ?? '', email: lead.email ?? '', summary: lead.summary, jobTypeId: lead.requestedJobType?.id ?? '' } : undefined} />
    </Page>
  );
}
