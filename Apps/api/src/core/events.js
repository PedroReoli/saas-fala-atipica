const { Server } = require('socket.io')
const { authenticate } = require('./identity')
const { linked } = require('./http')
function connect(server, db, allowed, behindProxy = false) {
  const io = new Server(server, {
    cors: { origin: allowed },
    maxHttpBufferSize: 8192,
    serveClient: false,
    allowRequest: (req, callback) =>
      callback(
        null,
        (!behindProxy ||
          (req.headers['x-forwarded-proto'] === 'https' &&
            require('node:net').isIP(req.headers['x-forwarded-for'] || '') > 0)) &&
          (!req.headers.origin || allowed.includes(req.headers.origin)),
      ),
  })
  const permitted = (user) => user && ['kid', 'tutor', 'pro'].includes(user.role) && !require('./operating-policy').maintenance(db)
  const audit = (user, action, childId = null) =>
    db
      .prepare('INSERT INTO audit(actor_id,action,resource_id) VALUES (?,?,?)')
      .run(user?.id ?? null, action, childId)
  io.use((socket, next) => {
    try {
      const user = authenticate(db, socket.handshake.auth?.token)
      if (!permitted(user)) {
        audit(user, 'denied.socket')
        return next(new Error('Acesso negado.'))
      }
      next()
    } catch {
      next(new Error('Acesso indisponível.'))
    }
  })
  io.on('connection', (socket) => {
    // O cliente não escolhe salas nem publica eventos de domínio.
    socket.onAny(() => socket.disconnect(true))
  })
  function publish(childId, kind) {
    for (const socket of io.sockets.sockets.values()) {
      try {
        const user = authenticate(db, socket.handshake.auth.token)
        if (!permitted(user)) socket.disconnect(true)
        else if (kind && linked(db, user, childId)) {
          audit(user, 'socket.activity', childId)
          socket.emit('activity.changed', { version: 1, childId })
        }
      } catch {
        socket.disconnect(true)
      }
    }
  }
  const timer = setInterval(() => publish(), 60000)
  timer.unref()
  server.once('close', () => clearInterval(timer))
  return { io, publish }
}
module.exports = { connect }
