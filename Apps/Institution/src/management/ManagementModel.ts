import { z } from 'zod'
import type { Client, Organization } from '../client'

const id = z.string().regex(/^[\w-]{1,128}$/)
const name = z.string().trim().min(1).max(120)
const groupName = name.regex(/^[^\p{Cc}]+$/u)
const member = z.strictObject({ id, name, role: z.enum(['owner', 'manager', 'pro']) })
const group = z.strictObject({ id, name: groupName, kind: z.enum(['group', 'class']) })
const invitation = z.strictObject({ code: z.string().regex(/^[\w-]{43}$/), expiresAt: z.iso.datetime() })
const revoked = z.strictObject({ revoked: z.literal(true) })
export type Member = z.infer<typeof member>
export type Group = z.infer<typeof group>
export type Invitation = z.infer<typeof invitation>
export type Invite = { email: string } & ({ role: 'manager' | 'pro' } | { role: 'tutor'; groupId: string })
export type Removal = { target: 'group'; group: Group } | { target: 'member'; member: Member }

const prefix = (org: Organization) => '/organizations/' + id.parse(org.id)
const forbidden = () => new Error('Ação indisponível para esta função.')

async function pages<T extends { id: string }>(client: Client, path: string, schema: z.ZodType<T>) {
  const rows = new Map<string, T>()
  const limit = 100
  const page = z.strictObject({ items: z.array(schema).max(limit) })
  for (let offset = 0; offset <= 100000; offset += limit) {
    const data = await client.request<unknown>(path + '?limit=' + limit + '&offset=' + offset)
    const { items } = page.parse(data)
    for (const row of items) {
      if (rows.has(row.id)) throw new Error('Lista alterada durante a leitura.')
      rows.set(row.id, row)
    }
    if (items.length < limit) return [...rows.values()]
  }
  throw new Error('A consulta excedeu o limite de páginas.')
}

export async function members(client: Client, org: Organization) {
  const rows = await pages(client, prefix(org) + '/members', member)
  if (!rows.some((person) => person.id === client.user.id && person.role === org.role)) throw forbidden()
  return rows
}

export const groups = (client: Client, org: Organization) => pages(client, prefix(org) + '/groups', group)

export async function createGroup(client: Client, org: Organization, value: Omit<Group, 'id'>) {
  if (org.role === 'pro') throw forbidden()
  const body = group.omit({ id: true }).parse(value)
  const result = group.parse(await client.request<unknown>(prefix(org) + '/groups', 'POST', body))
  if (result.kind !== body.kind || result.name !== body.name) throw new Error('Cadastro não confirmado.')
  return result
}

export async function invite(client: Client, org: Organization, value: Invite) {
  if (org.role === 'pro' || (value.role !== 'tutor' && org.role !== 'owner')) throw forbidden()
  const email = z.email().max(254).parse(value.email.trim())
  const body =
    value.role === 'tutor'
      ? { email, role: value.role, groupId: id.parse(value.groupId) }
      : { email, role: z.enum(['manager', 'pro']).parse(value.role) }
  const result = invitation.parse(await client.request<unknown>(prefix(org) + '/invitations', 'POST', body))
  if (Date.parse(result.expiresAt) <= Date.now()) throw new Error('O convite não está mais válido.')
  return result
}

export async function remove(client: Client, org: Organization, value: Removal) {
  let path
  if (value.target === 'group') {
    if (org.role === 'pro') throw forbidden()
    path = '/groups/' + id.parse(value.group.id)
  } else {
    if (value.member.role === 'owner' || (org.role !== 'owner' && value.member.id !== client.user.id))
      throw forbidden()
    path = '/members/' + id.parse(value.member.id)
  }
  revoked.parse(await client.request<unknown>(prefix(org) + path, 'DELETE'))
}

const searchable = (value: string) =>
  value.trim().normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('pt-BR')

export function directoryView(rows: (Member | Group)[], term: string, category: string) {
  const name = searchable(term)
  const totals = new Map<string, number>()
  const names = new Map<string, number>()
  const matches = rows.filter((row) => {
    const type = 'role' in row ? row.role : row.kind
    totals.set(type, (totals.get(type) ?? 0) + 1)
    names.set(row.name, (names.get(row.name) ?? 0) + 1)
    return (!category || type === category) && searchable(row.name).includes(name)
  })
  return { totals, names, matches }
}
