const { Server } = require('socket.io')
const { authenticate } = require('./identity')
const { linked } = require('./http')
function connect(server, db, allowed) {
  const io = new Server(server, {
    cors: { origin: allowed },
    maxHttpBufferSize: 8192,
    serveClient: false,
    allowRequest: (req, callback) =>
      callback(null, !req.headers.origin || allowed.includes(req.headers.origin)),
  })
  io.use((socket, next) => {
    const user = authenticate(db, socket.handshake.auth?.token)
    if (!user || !['kid', 'tutor', 'pro'].includes(user.role)) return next(new Error('Acesso negado.'))
    next()
  })
  io.on('connection', (socket) => {
    // O cliente não escolhe salas nem publica eventos de domínio.
    socket.onAny(() => socket.disconnect(true))
  })
  function publish(childId, kind) {
    for (const socket of io.sockets.sockets.values()) {
      try {
        const user = authenticate(db, socket.handshake.auth.token)
        if (!user) socket.disconnect(true)
        else if (kind && linked(db, user, childId)) socket.emit('activity.changed', { version: 1, childId })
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
