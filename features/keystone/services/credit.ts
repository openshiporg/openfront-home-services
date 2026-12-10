import { actorUserId, type Actor } from '../lib/actor'
import type { UnitOfWork } from '../lib/unitOfWork'

/**
 * Credit for a sale starts with the person who recorded it: the whole `sold_by` share of each new work line goes to the seller's
 * employee record. Payroll changes the split later (setAttribution) until pay has been worked out on it. A seller with no employee
 * record (an office login that is not on payroll) gets no credit row, and the pay period says the line has no split yet.
 */
export async function creditSeller(uow: UnitOfWork, actor: Actor, workLineIds: string[]) {
  const userId = actorUserId(actor)
  if (!userId || !workLineIds.length) return null
  const seller = await uow.tx.employee.findFirst({ where: { userId, status: { not: 'terminated' } }, select: { id: true } })
  if (!seller) return null
  for (const workLineId of workLineIds) {
    await uow.tx.commissionAttribution.create({ data: { workLineId, role: 'sold_by', employeeId: seller.id, sharePct: '100', createdById: userId } })
  }
  uow.audit({ eventType: 'attribution.set', entityType: 'CommissionAttribution', entityId: workLineIds[0], actorUserId: userId, after: { role: 'sold_by', workLines: workLineIds.length, shares: [{ employeeId: seller.id, sharePct: '100' }], by: 'sale' } })
  return seller.id
}
