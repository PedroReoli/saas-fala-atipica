# Testes em navegador

[Scripts](../README.md) · [Aplicativos](../../Apps/README.md) · [Sequência da candidata](../release/verify-candidate.mjs)

Os cenários usam Playwright e Chromium. Rode a partir da raiz, em série, porque os testes de integração compartilham portas locais. Para usar um Chromium já instalado, defina CHROME com o caminho do executável.

## Jornadas por aplicativo

| Aplicativo | Cenários |
| --- | --- |
| Kids | [Jogos](kids.cjs), [avatar](avatar.cjs), [PIN dos ajustes](settings-pin.cjs) e [fila local](queue.cjs) |
| Tutors | [Família](tutors.cjs), [PIN do responsável](tutor-pin.cjs) e [acompanhamento](tutors-followup.cjs) |
| PRO | [Atendimento](pro.cjs) e [acompanhamento](pro-followup.cjs) |
| Institution | [Organização e recursos](institution.cjs) |
| Admin | [Gestão e auditoria](admin.cjs) |
| Site | [Páginas e imagens](site.cjs) |
| API | [Sandbox do Swagger](sandbox.cjs) |

## Execução e suporte

- A [jornada integrada](journey.cjs) recebe, nessa ordem, os diretórios dos builds web de Kids, Tutors e PRO. Os aplicativos devem apontar para http://127.0.0.1:18309/api.
- Os cenários individuais que usam o [ambiente compartilhado](harness.cjs) recebem a pasta do build do aplicativo. O site recebe a pasta exportada. Os testes do [protótipo](design.cjs), da fila e do sandbox dispensam esses argumentos.
- [Dados sintéticos](fixture.cjs) e [verificação de imagens](images.cjs) são auxiliares utilizados pelos cenários.
