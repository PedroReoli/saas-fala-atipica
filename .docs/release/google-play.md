# Android e Google Play · preparação do piloto

[Infraestrutura](README.md) · [Capturas reproduzíveis](../../scripts/browser/README.md) · [Privacidade](../privacy/impacto.md) · [Revisão dos jogos](../product/jogos.md)

## Situação de trabalho em 26/12/2026

O repositório tem dois aplicativos Expo. As versões publicáveis ainda precisam de build nativo assinado e revisão no Play Console. As identificações abaixo são propostas locais. Confirme disponibilidade e propriedade antes do primeiro upload. Não altere o identificador de uma ficha já publicada. PRO, Institution e Admin são painéis web.

| Aplicativo | Pacote Android proposto | Público e condição de acesso |
| --- | --- | --- |
| [FalaAtípica Kids](../../Apps/Kids/app.json) | com.falaatipica.kids | Criança com acompanhamento e convite do responsável habilitado |
| [FalaAtípica Tutors](../../Apps/Tutors/app.json) | com.falaatipica.tutors | Responsável adulto vinculado à equipe profissional |

Os dois partem de versionCode 1. Confira o número reservado no Console antes de enviar. O [controle de versões](../../scripts/ops/bump.mjs) incrementa o código local. A compilação web e o pacote Hermes não produzem AAB. Os perfis EAS de produção especificam app-bundle. A identidade do projeto EAS e as chaves de assinatura devem ficar sob controle do proprietário.

## Ficha em português do Brasil

### FalaAtípica Kids

**Descrição curta**

Jogos, histórias e figuras para explorar a comunicação em família.

**Descrição completa**

Uma história de trem, um jogo de rimas ou uma figura para pedir uma pausa. No FalaAtípica Kids, a criança escolhe como quer participar e pode brincar junto com um adulto.

Explore onze jogos de palavras, imagens, sequências e sons. Crie um avatar, escolha caminhos nas histórias e colecione medalhas. As folhas conquistadas nas atividades podem ser trocadas por molduras virtuais, sem dinheiro real.

O responsável pode ajustar sons e estímulos visuais. Algumas brincadeiras continuam sem conexão depois do acesso inicial. Para receber novas atividades e sincronizar resultados, conecte o aparelho à internet.

É preciso ter acompanhamento profissional e acesso liberado pela família. O aplicativo oferece atividades de apoio e não realiza diagnóstico nem substitui o acompanhamento profissional.

### FalaAtípica Tutors

**Descrição curta**

Organize a rotina, acompanhe as brincadeiras e consulte orientações da equipe.

**Descrição completa**

O FalaAtípica Tutors ajuda responsáveis a acompanhar as atividades da criança em casa. Consulte a agenda, confira os registros da semana e encontre as orientações compartilhadas pelos profissionais.

Planeje brincadeiras, guarde acontecimentos no calendário particular e escolha ideias para conversar em família. A área de acolhimento oferece caminhos para os dias em que a rotina precisa mudar.

O acesso depende de convite e de vínculo com a equipe profissional. Os registros das atividades descrevem o uso do aplicativo e não substituem uma avaliação profissional.

## Imagens e roteiro de revisão

Os [materiais de apresentação do Google Play](https://support.google.com/googleplay/android-developer/answer/9866151?hl=pt-BR) orientam os formatos. Cada conjunto local inclui ícone PNG RGBA de 512 × 512, destaque PNG RGB de 1024 × 500 e cinco prévias RGB de 1080 × 1920. A camada transparente primeiro-plano é para o launcher Android. Confira o recorte em máscaras circular e quadrada. Use os limites da [ficha da loja](https://support.google.com/googleplay/android-developer/answer/9859152?hl=pt-BR) ao adaptar os textos.

As prévias do conjunto inicial de 26/12 foram capturadas antes da inclusão do guia e da faixa de ambiente. Elas vêm do Expo Web em Chromium, com dados fictícios, interface real de teste e sem molduras. Refaça cada captura no Android da versão que será distribuída. Não esconda avisos da versão nem use imagens de pacientes. Revise direitos das fotos, a leitura de textos, a área da barra do sistema e a aparência em telas pequenas. Confira também os formatos exigidos para tablets se esse destino estiver habilitado.

| Ordem | Kids | Tutors |
| --- | --- | --- |
| 1 | Início com avatar | Hoje com uma atividade |
| 2 | Escolha de acessórios | Progresso semanal |
| 3 | Quero dizer | Agenda com consulta fictícia |
| 4 | Estação dos trens | Plano liberado e orientação |
| 5 | Trilha das pistas | Resumo da semana em casa |

## Antes de enviar cada aplicativo

1. Configure um ambiente de homologação isolado com HTTPS e API compatível. Use EXPO_PUBLIC_API_BASE_URL público do destino, sem segredos. Acesso local por 127.0.0.1 em um telefone aponta para o próprio aparelho. Teste convite, expiração, perda de rede, retorno e saída.
2. Confira público real, classificação, conteúdo, suporte e URLs de privacidade no Console. Para Kids, revise a [política para famílias](https://support.google.com/googleplay/android-developer/answer/9893335?hl=pt-BR), os SDKs e permissões do manifesto compilado. Avalie a [declaração de saúde](https://support.google.com/googleplay/android-developer/answer/13996367?hl=pt-BR) para cada app segundo o uso real.
3. Confronte as operações da API, bibliotecas e tráfego do build com a seção [Segurança dos dados](https://support.google.com/googleplay/android-developer/answer/10787469?hl=pt-BR). Mapeie conta e vínculos, resultados, horários, mensagens, licenças, registros de diagnóstico e feedback. Distinga dados locais dos transmitidos. Confira como pedir [exclusão de conta](https://support.google.com/googleplay/android-developer/answer/13327111?hl=pt-BR) no app e na web quando aplicável. Não presuma anonimato do feedback.
4. Prepare acesso dedicado para a [equipe de revisão](https://support.google.com/googleplay/android-developer/answer/9859455?hl=pt-BR). Mantenha uma criança fictícia vinculada, licença válida e conta adulta de ensaio. Kids deve abrir o painel e uma atividade. Tutors deve abrir agenda e orientações. Informe instruções e credenciais somente no canal privado do Console, sem usar logins de produção ou o modo de demonstração local.
5. Verifique o [nível de API exigido](https://support.google.com/googleplay/android-developer/answer/16561298?hl=pt-BR) no momento do envio, a assinatura, SDKs, manifesto e permissões efetivos no AAB. Execute o relatório de pré-lançamento. Se a conta pessoal foi criada após 13/11/2023, confira a [regra de teste fechado](https://support.google.com/googleplay/android-developer/answer/14151465?hl=pt-BR) de pelo menos 12 participantes inscritos continuamente por 14 dias antes da solicitação de produção. Os convites internos do FalaAtípica são independentes da inscrição no Google Play.
