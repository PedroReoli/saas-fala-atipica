# Kids · Avatar e apoio à comunicação

[Documentação](../README.md) / [Produto e jornadas](README.md)

<details>
<summary>Nesta página</summary>

- [Como usar](#como-usar)
- [Dados locais](#dados-locais)
- [Comunicação e autonomia](#comunicação-e-autonomia)
- [Verificação local](#verificação-local)
- [Trava opcional dos ajustes](#trava-opcional-dos-ajustes)
- [Rodadas offline na web](#rodadas-offline-na-web)

</details>

## Como usar

Em **Meu avatar**, toque em uma categoria e depois em uma miniatura. Cada miniatura mostra o efeito da opção no desenho atual. O botão **Sortear** troca o conjunto. **Desfazer** mantém até 19 alterações na memória enquanto o editor está aberto. **Voltar** descarta o rascunho. **Usar meu avatar** confirma o desenho no menu e na conclusão da rodada.

O catálogo oferece pele, cabelo, cor do cabelo, olhos, boca, acessório, roupa, estampa e fundo. A opção sem cabelo esconde o seletor de cor. O menu tranquilo neutraliza o fundo e esconde os enfeites ao redor do rosto. Nenhum acessório exige pontuação, compra ou cadastro.

## Dados locais

O desenho vetorial é composto no aplicativo. Só onze índices inteiros do catálogo podem ser guardados. Não são usadas fotografias, câmera, nome no desenho ou arquivos enviados. As opções são escolhas lúdicas e não devem ser usadas para inferir características da criança.

Em Android e iOS, o SecureStore separa avatares por versão, URL da API, usuário e criança. A chave deriva desse conjunto com SHA-256. O avatar permanece quando a mesma conta volta ao aparelho. Para removê-lo, antes de sair, acesse **Área do responsável → Apagar meu avatar**. Uma exclusão no servidor não apaga o armazenamento local de um aparelho desconectado. Na web o desenho fica em memória até sair ou recarregar. A API, os relatórios e o histórico de rodadas não recebem o desenho.

## Comunicação e autonomia

**Quero dizer** exibe oito frases fixas mais [frases de sessão](universo.md) com símbolos e texto. Com som ativo usa a voz do sistema e respeita a velocidade configurada. A disponibilidade da voz e o processamento dependem do sistema operacional. A mensagem pode ser mostrada a alguém mesmo com som desligado. A seleção não é enviada à equipe. **Minha rotina** guia três sequências sem cronômetro e permite voltar um passo. O quadro e as rotinas não gravam histórico.

Em **Área do responsável → Adaptar nesta sessão**, o nível inicial é o escolhido pelo adulto. O ajuste é independente por jogo após salvar a rodada no aparelho. Duas rodadas seguidas com acerto e sem erro sobem um nível. Dois ou mais erros em uma rodada reduzem um nível. Os demais casos interrompem a sequência. O nível fica entre 1 e 3. O tempo de resposta não afeta a regra. Mudar o nível ou desativar o ajuste reinicia a sequência. A ativação não persiste entre sessões. O nível efetivamente jogado segue no registro habitual da rodada.

## Verificação local

Use `npm --prefix Apps/Kids test` e `npm --prefix Apps/Kids run typecheck`. Para o fluxo web, use a preparação do [guia local](../operations/operations.md) e uma exportação Expo apontando para a API de teste em loopback na porta 18309. Execute `NODE_ENV=test node scripts/browser/avatar.cjs <pasta-exportada>` com Chromium instalado e portas 18309 e 8081 livres. O teste cria sua própria API em memória. O uso em aparelhos e a compreensão dos símbolos pelas famílias precisam de validação supervisionada.

## Trava opcional dos ajustes

Em **Tutors → Hoje → PIN dos ajustes do Kids**, qualquer responsável com vínculo ativo com a criança pode criar, substituir ou remover o PIN de seis dígitos. A alteração vale para os próximos acessos à área do responsável nas versões compatíveis do Kids. Um responsável que esqueça o PIN pode substituí-lo com sua conta Tutors. Não use datas de nascimento ou senhas de outros serviços.

O Kids consulta a API a cada abertura da área. Sem PIN cadastrado, o app avisa que as opções estão desprotegidas. Quando cadastrado, o PIN é conferido online antes de mostrar as preferências e a remoção do avatar. Após dois minutos a área consulta novamente a proteção. Ao ir para segundo plano, o aplicativo fecha a área. Sem confirmação da API, os ajustes ficam bloqueados. Sincronizar e sair permanecem disponíveis. O controle de som durante a brincadeira continua acessível à criança.

A trava desestimula mudanças acidentais na interface. Não comprova identidade adulta, não concede privilégios de responsável e não impede alterações por versões antigas ou modificadas do aplicativo. A API com a [migração 019](../../Apps/api/migrations/019-settings-pin.sql) precisa estar disponível antes dos novos clientes. O servidor guarda somente o hash scrypt com salt próprio. A conta e a criança delimitam cinco verificações ou alterações por minuto. O hash, os dígitos e os corpos das solicitações não entram nos eventos de auditoria. Um PIN curto tem baixa entropia, mesmo com hash, e a base e os backups precisam de proteção.

## Rodadas offline na web

As novas rodadas do Kids usam [Web Crypto](../../Apps/Kids/src/sync/webQueue.ts) com AES-GCM de 256 bits antes de escrever no armazenamento local. A chave não exportável fica no IndexedDB da origem do navegador. A criação consulta o cofre outra vez dentro de uma transação de escrita para que duas abas não substituam a chave uma da outra. Cada tentativa recebe um vetor aleatório de 96 bits. O escopo da API, conta, criança e tentativa participa da autenticação do conteúdo. Esses identificadores permanecem visíveis na chave do armazenamento local.

É necessário HTTPS ou uma origem local segura, Web Crypto e armazenamento disponível. Se a chave faltar com registros cifrados ainda presentes, o aplicativo preserva as pendências e recusa novas gravações. Não há cópia de recuperação da chave. Antes de trocar de navegador, dispositivo ou origem, sincronize e confira a contagem de pendências. Não apague dados do navegador com rodadas pendentes. As versões anteriores em JSON ainda podem ser lidas e sincronizadas. Permanecem legíveis até o recibo do servidor. Não há expiração automática das pendências.

A proteção não impede que código malicioso na mesma origem use a chave nem protege um perfil de navegador comprometido. Reserve uma origem exclusiva para o Kids e perfis de navegador separados em dispositivos compartilhados.
