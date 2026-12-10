import { PrismaClient } from '@prisma/client'

/**
 * Database tests run against a migrated, disposable Postgres schema named by HS_TEST_DATABASE_URL
 * (the scratch database's `vitest` schema in development). Pass the URL inline for the one command;
 * it is never written to a file. Without it the database suites are skipped, never faked.
 */
export const TEST_DATABASE_URL = process.env.HS_TEST_DATABASE_URL ?? ''
export const hasTestDatabase = /^postgres(ql)?:\/\//.test(TEST_DATABASE_URL) && /[?&]schema=vitest\b/.test(TEST_DATABASE_URL)

export function testPrisma(connectionLimit = 12) {
  const url = new URL(TEST_DATABASE_URL)
  // A limit in the URL (the shared scratch Postgres takes 100 connections in all) caps what a suite asks for.
  const cap = Number(url.searchParams.get('connection_limit') ?? '')
  url.searchParams.set('connection_limit', String(cap > 0 ? Math.min(cap, connectionLimit) : connectionLimit))
  // A longer wait in the URL (a slow remote database) is kept.
  if (!(Number(url.searchParams.get('pool_timeout') ?? '') > 30)) url.searchParams.set('pool_timeout', '30')
  return new PrismaClient({ datasourceUrl: url.toString(), log: [] })
}

const GUARDED = ['Timesheet', 'TimeSegment', 'PayPlan', 'PayPlanVersion', 'PayPlanAssignment', 'PayPeriod', 'PayrollExportBatch', 'EarningLine', 'StockMovement', 'EquipmentReading', 'Receipt', 'RefrigerantLogEntry', 'RefrigerantInstallCheck', 'EntitlementEntry', 'EntitlementGrant', 'MembershipPlanVersion', 'MembershipPlan', 'Membership', 'MembershipTerm', 'MembershipBillingAttempt', 'MembershipBillingRun', 'RecurringServiceEvent', 'RenewalNotice', 'ServiceAgreement', 'AuditEvent', 'ApprovalDecision', 'DocumentVersion', 'ProviderObservation', 'PolicyVersion', 'AgentScopeGrant', 'ConsentRecord', 'VisitStatusEvent', 'EligibilityEvaluation', 'AccessSecretReveal', 'DispatchRecommendation', 'PriceBookVersion', 'PriceBookItem', 'PriceBookCategory', 'MarkupTable', 'LaborRate', 'MemberPricingRule', 'EstimateVersion', 'EstimateOption', 'EstimateLine', 'Authorization', 'CancellationEvaluation', 'CancellationNotice', 'Payment', 'Refund', 'Visit', 'ArEntry', 'PaymentAllocation', 'CustomerCreditEntry', 'FinancingFunding', 'AccountingExportLine', 'Invoice', 'InvoiceLine', 'CreditMemo', 'PaymentBatch', 'ArPeriod', 'PaymentAttempt', 'AccountingExportBatch', 'FinancingApplication']

/** Empties every application table in the test schema. Append-only tables need their triggers off. */
export async function resetDatabase(prisma: PrismaClient) {
  const tables = await prisma.$queryRaw<{ tablename: string }[]>`SELECT tablename FROM pg_tables WHERE schemaname = current_schema() AND tablename <> '_prisma_migrations'`
  if (!tables.length) return
  const list = tables.map(t => `"${t.tablename.replaceAll('"', '')}"`).join(', ')
  await prisma.$transaction([
    ...GUARDED.map(t => prisma.$executeRawUnsafe(`ALTER TABLE "${t}" DISABLE TRIGGER USER`)),
    prisma.$executeRawUnsafe(`TRUNCATE ${list} CASCADE`),
    ...GUARDED.map(t => prisma.$executeRawUnsafe(`ALTER TABLE "${t}" ENABLE TRIGGER USER`)),
  ])
}

let counter = 0
export const uniqueKey = (prefix = 'test') => `${prefix}-${Date.now().toString(36)}-${(counter += 1).toString(36)}-${Math.random().toString(36).slice(2, 8)}`
