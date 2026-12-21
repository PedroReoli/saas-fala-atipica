import test from 'node:test'
import assert from 'node:assert/strict'
import { defaults, orderGames, readSettings } from '../src/navigation/preferences.ts'
import { createClient } from '../src/sync/client.ts'

test('preferências projetam apenas os campos conhecidos e recusam valores corrompidos', () => {
  const options = { level: 3, slow: true, sound: false, calm: true }
  assert.deepEqual(readSettings({ ...options, name: 'Oculto' }), options)
  for (const value of [null, [], { ...defaults, level: '1' }, { ...defaults, level: 4 }, { ...defaults, slow: 1 }])
    assert.throws(() => readSettings(value))
})

test('sugestões priorizam jogos sem remover outros ou mudar o catálogo', () => {
  const source = ['palavras', 'adivinha', 'monte-a-frase', 'cena-certa']
  assert.deepEqual(orderGames(source, ['cena-certa', 'adivinha', 'adivinha']),
    ['adivinha', 'cena-certa', 'palavras', 'monte-a-frase'])
  assert.deepEqual(orderGames(source, []), source)
  assert.equal(source[0], 'palavras')
})

test('recomendações limitadas ao perfil recusam jogo estranho, repetido ou excesso', async () => {
  const session = { childId: 'child-1', token: 't', expiresAt: '2099-01-01T00:00:00Z' }
  const good = ['palavras', 'adivinha', 'igual-diferente', 'cena-certa', 'monte-a-frase', 'casa-das-rimas']
  const invalid = [['falso'], ['adivinha', 'adivinha'], [null], null,
    [...good, ...good]]
  for (const games of [good, ...invalid]) {
    const api = createClient('https://test.invalid/api', {}, async (url, args) => {
      assert.equal(url, 'https://test.invalid/api/v1/children/child-1/recommendations?scope=all')
      assert.equal(args.headers.Authorization, 'Bearer t')
      return Response.json({ data: { games } })
    })
    if (games === good) assert.deepEqual(await api.recommendations(session), good)
    else await assert.rejects(api.recommendations(session), e => e.status === 502)
    await assert.rejects(api.recommendations({ ...session, expiresAt: '2020-01-01T00:00:00Z' }), e => e.status === 401)
  }
})

test('ajustes exigem resposta explícita do servidor e PIN apenas no corpo',async()=>{
  const session={childId:'child-1',token:'t',expiresAt:'2099-01-01T00:00:00Z'}
  for (const data of [{enabled:false},{enabled:true},{enabled:0},{},{verified:false},{verified:true}]){
    const api=createClient('https://test.invalid/api',{},async(url,args)=>{
      assert.ok(!url.includes('015931'))
      if(args.method==='POST') assert.deepEqual(JSON.parse(args.body),{pin:'015931'})
      return Response.json({data})
    })
    if(typeof data.enabled==='boolean') assert.equal(await api.checkSettings(session),data.enabled)
    else await assert.rejects(api.checkSettings(session))
    if(data.verified) assert.equal(await api.checkSettings(session,'015931'),true)
    else await assert.rejects(api.checkSettings(session,'015931'))
  }
  const offline=createClient('https://test.invalid/api',{},async()=>{throw Error()})
  await assert.rejects(offline.checkSettings(session))
  await assert.rejects(offline.checkSettings(session,'015931'))
})
