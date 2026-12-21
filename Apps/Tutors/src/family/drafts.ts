// Uma instância por tela de criança e sessão, sem persistência no aparelho.
export function createDrafts() {
  const records = new Map<string, { draft: string; pending?: { requestId: string; text: string } }>()
  return {
    read(contact: string) {
      return records.get(contact)?.draft ?? ''
    },
    edit(contact: string, draft: string) {
      records.set(contact, { ...records.get(contact), draft })
    },
    prepare(contact: string, text: string, uuid: () => string) {
      const current = records.get(contact)
      if (current?.pending?.text === text) return current.pending.requestId
      const requestId = uuid()
      records.set(contact, { draft: current?.draft ?? text, pending: { requestId, text } })
      return requestId
    },
    confirmed(contact: string) {
      records.delete(contact)
    },
    retain(contacts: { id: string }[]) {
      const linked = new Set(contacts.map(contact => contact.id))
      for (const key of records.keys()) if (!linked.has(key)) records.delete(key)
    },
  }
}
