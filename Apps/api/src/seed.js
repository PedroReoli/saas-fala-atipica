const { prepareUser } = require('./core/identity')
const { transaction } = require('./core/db')

async function seed(db, password) {
  if (typeof password !== 'string' || password.length < 12 || password.length > 256) {
    throw new Error('Defina FALA_DEMO_PASSWORD com 12 a 256 caracteres.')
  }
  if (db.prepare('SELECT 1 FROM users LIMIT 1').get()) throw new Error('A demonstração exige base vazia.')
  const accounts = []
  for (const n of [1, 2]) {
    for (const role of ['kid', 'tutor', 'pro', 'manager']) {
      const id = role + '-' + n
      accounts.push(
        await prepareUser({ id, role, name: 'Perfil ' + id, email: id + '@example.invalid', password }),
      )
    }
  }
  return transaction(db, () => {
    const created = accounts.map((insert) => insert(db))
    for (const n of [1, 2]) {
      const child = 'child-' + n
      db.prepare('INSERT INTO children(id,name) VALUES (?,?)').run(child, 'Criança ' + n)
      for (const role of ['kid', 'tutor', 'pro']) {
        db.prepare('INSERT INTO links(user_id,child_id) VALUES (?,?)').run(role + '-' + n, child)
      }
    }
    return created
  })
}
module.exports = { seed }
