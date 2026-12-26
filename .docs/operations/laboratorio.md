# Laboratório local

[Documentação](../README.md) / [Desenvolvimento e operação](README.md)

Use um navegador com perfil descartável, portas privadas e somente informações fictícias. Os bancos destes dois modos ficam em memória por até uma hora. O navegador pode manter telas, credenciais, preferências e filas após a parada. Feche as abas e descarte o perfil ao terminar. Não publique nem encaminhe as portas. A API habitual na porta 3001 grava no banco configurado.

## Demonstração integrada

Com as dependências da [operação local](operations.md) instaladas, execute `npm run demo` na raiz em terminal privado. Defina uma senha temporária de 12 a 256 caracteres na entrada oculta. Os perfis de teste compartilham essa senha. Ctrl+C encerra o conjunto.

| Tela | Endereço local | Conta |
| --- | --- | --- |
| PRO | http://127.0.0.1:5173 | pro-1@example.invalid |
| Kids | http://127.0.0.1:8081 | kid-1@example.invalid |
| Tutors | http://127.0.0.1:8082 | tutor-1@example.invalid |
| Institution | http://127.0.0.1:5174 | manager-1@example.invalid |
| Admin | http://127.0.0.1:5175 | admin@example.invalid |
| Swagger da demonstração | http://127.0.0.1:3012/api/docs/ | API compartilhada pelas cinco telas |

O [processo de demonstração](../../Apps/api/sandbox/demo.js) inicia com 100 pacientes adicionais, unidade, sala e turma. No PRO, escolha a criança vinculada ao Kids e envie uma atividade da [Oficina](../product/studio.md). Responda no Kids e atualize os resultados do autor. No Tutors, confira a separação entre orientações compartilhadas e observações privadas. O modo usa as portas dos clientes de desenvolvimento. Encerre instâncias concorrentes antes de começar.

## Cenários no Swagger

Para testar somente a API, execute `NODE_ENV=development npm --prefix Apps/api run sandbox` e abra o [Swagger descartável](http://127.0.0.1:3011/api/docs/). Veja [autorização e reset](../api/api.md#swagger-descartável). A redefinição afeta todas as abas desse processo e requer novo login.

- Escolha zero, 100, 500 ou 1.000 pacientes adicionais. Com carga há seis atendimentos por paciente e 180 partidas de child-1. O deslocamento de datas simula a proximidade ou o vencimento da licença de pro-1 e envelhece os registros gerados. O relógio do servidor permanece intacto.
- O modo lento acrescenta 1,5 s. O instável aguarda 300 ms e devolve 503 a cada terceira operação elegível. A indisponibilidade responde 503 antes da execução. A simulação vale nas rotas v1, inclusive administrativas, exceto login. Os controles do laboratório continuam disponíveis. Não simula perda de recibo após a gravação.
- `NODE_ENV=test npm --prefix Apps/api run sandbox:load` gera uma instância própria, com 1.000 pacientes adicionais e 80 leituras em grupos de oito. Confere a identificação do sandbox. O resultado é local e depende da máquina, do banco em memória e da carga simultânea.

O Swagger de testes e a demonstração têm processos distintos. Não há parâmetro para desligar a persistência da API de produção.

## Carga contínua

Execute `NODE_ENV=test npm --prefix Apps/api run sandbox:soak` para dez minutos ou acrescente ` -- 75` para uma rodada curta de 75 segundos. O intervalo permitido é de 10 a 2.700 segundos. O processo cria o próprio sandbox local, inclui 1.000 pacientes sintéticos e consulta quatro páginas em paralelo, com pausa de dois segundos entre rodadas. Confira leituras concluídas, duração, máximo e p95 em milissegundos. A validação rejeita páginas incompletas ou deslocamentos inesperados. Esse ensaio mede paginação em memória. Escritas concorrentes, rede móvel e capacidade de uma VPS exigem medições próprias.
