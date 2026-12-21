const assert = require('node:assert/strict')
const test = require('node:test')
const { metrics } = require('../src/core/metrics')
const { openDatabase } = require('../src/core/db')
const { summary } = require('../src/admin/operations')

test('janela limitada, p95 pelo posto mais próximo e descarte da medição antiga', () => {
  const m = metrics(20)
  assert.equal(m.snapshot().p95Ms, null)
  for (let n = 1; n <= 20; n++) m.record(n === 1 ? 500 : 200, n)
  assert.deepEqual(m.snapshot(), { count: 20, p95Ms: 19, limited: 0, serverErrors: 1 })
  m.record(429, 800)
  assert.deepEqual(m.snapshot(), { count: 20, p95Ms: 20, limited: 1, serverErrors: 0 })
})

test('projeção exclui contratos vencidos, suspensos e versões anteriores', (t) => {
  const db = openDatabase(':memory:')
  t.after(() => db.close())
  assert.equal(summary(db).monthlyCents, 0)
  db.exec(`
    INSERT INTO orgs VALUES ('a','A'),('b','B'),('c','C');
    INSERT INTO commercial_licenses VALUES
      ('a','plus','active',1900,strftime('%Y-%m-%dT%H:%M:%fZ','now','+2 days'),1),
      ('b','basic','suspended',2000,'2099-01-01T00:00:00.000Z',2),
      ('c','basic','active',3000,'2020-01-01T00:00:00.000Z',3);
    INSERT INTO users VALUES ('p','pro@example.invalid','Teste','pro','invalid');
    INSERT INTO pro_licenses VALUES ('p','active','2099-01-01T00:00:00.000Z',2);
    INSERT INTO admin_accounts(id,name,email,password_hash) VALUES ('a','Teste','a@example.invalid','invalid');
    INSERT INTO pro_terms(pro_id,version,verification,reviewer,monthly_cents,expires_at) VALUES
      ('p',1,'registry','a',500,'2020-01-01T00:00:00.000Z'),
      ('p',2,'registry','a',900,'2099-01-01T00:00:00.000Z');
    INSERT INTO pro_invoices(id,pro_id,version,due,state,closed_at) VALUES
      ('i','p',1,'2019-01-05','open',NULL),('j','p',2,'2025-01-05','paid',CURRENT_TIMESTAMP);
    INSERT INTO privacy_requests(id,account_id,kind,created_at) VALUES ('q','p','access','2020-01-01T00:00:00.000Z');
    INSERT INTO audit(action) VALUES ('denied.401.post_login');
  `)
  assert.deepEqual(
    { ...summary(db) },
    {
      applicants: 1,
      approved: 1,
      freePros: 0,
      openCases: 0,
      monthlyCents: 2800,
      renewing: 1,
      activePros: 1,
      pendingPros: 0,
      overdueCents: 500,
      paidMonthCents: 900,
      privacyWaiting: 1,
      loginFailures: 1,
    },
  )
})

test('perda mensal não inventa histórico e respeita vencimento, suspensão, nova adesão e reativação', (t) => {
  const { retention } = require('../src/admin/operations')
  const db = openDatabase(':memory:')
  t.after(() => db.close())
  assert.equal(retention(db), null)
  const now = new Date('2027-02-15T00:00:00.000Z')
  db.exec(`
    UPDATE schema_migrations SET applied_at='2027-01-05 00:00:00' WHERE version=21;
    INSERT INTO users VALUES ('p','p@example.invalid','P','pro','x'),('q','q@example.invalid','Q','pro','x'),
      ('r','r@example.invalid','R','pro','x');
    INSERT INTO pro_licenses VALUES ('p','active','2027-02-10T00:00:00.000Z',1),
      ('q','active','2027-04-01T00:00:00.000Z',1);
    UPDATE pro_license_events SET recorded_at='2027-01-18T12:00:00.000Z';
    INSERT INTO pro_licenses VALUES ('r','active','2027-06-15T00:00:00.000Z',1);
    UPDATE pro_licenses SET status='suspended',expires_at=NULL WHERE pro_id='q';
    UPDATE pro_license_events SET recorded_at='2027-02-04T12:00:00.000Z' WHERE id>2;
  `)
  assert.deepEqual({ ...retention(db, now) }, { initial: 2, lost: 2 })
  db.exec(`UPDATE pro_licenses SET status='active',expires_at='2027-05-10T00:00:00.000Z' WHERE pro_id='q';
    UPDATE pro_license_events SET recorded_at='2027-02-12T12:00:00.000Z' WHERE id>4`)
  assert.deepEqual({ ...retention(db, now) }, { initial: 2, lost: 1 })
  assert.equal(db.prepare('SELECT count(*) n FROM pro_license_events').get().n, 5)
})
