// O processo escreve metadados estruturados. O coletor define retenção e destino.
function logRequest(entry) {
  console.info(JSON.stringify({ at: new Date().toISOString(), ...entry }))
}
module.exports = { logRequest }
