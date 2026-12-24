# Jornada Matemática

Jogo educativo mobile-first (PWA estático, zero dependências e 100% offline) para desenvolver cálculo mental, decomposição numérica e fluência nas quatro operações básicas.

## Recursos Principais
- **4 fases progressivas** com desbloqueio sequencial a partir da Fase 1 (vencer com 1 ou mais estrelas libera a próxima fase):
  1. **Aquecimento (3×3):** 2 dados (1–6), `+` e `−`, números de 1 a 9.
  2. **Explorador (4×4):** 2 dados (1–6), `+` e `−`, números de 1 a 12 com repetições dos mais frequentes.
  3. **Estrategista (4×5):** 2 dados, `+`, `−`, `×` e `÷` exata, apenas resultados matematicamente alcançáveis — inclui chave opcional **Dados 1–9** para praticar a tabuada do 7, 8 e 9.
  4. **Mestre (5×5):** 3 dados (1–6) em 2 etapas visuais combinando duas operações, números de 1 a 36.
- **Sem cronômetro punitivo:** avaliação de 1 a 3 estrelas pelo número de roladas válidas.
- **Anti-travamento:** aviso sem penalidade quando não há jogadas possíveis, **Botão de Dica** e **Dado Mágico** (trava 1 dado quando restarem 2 casas ou menos).
- **Configurações (Pais):** controle de som, Modo Livre opcional (libera todas as fases) e reinício de progresso.

## Como testar localmente

Como o app usa ES Modules e Service Worker (PWA), execute com um servidor estático simples na pasta do projeto:

```powershell
python -m http.server 8080
```

Depois abra `http://localhost:8080` no navegador.

## Testes automatizados

Para rodar a suíte de testes do motor matemático, geradores de fases e desbloqueio sequencial:

```powershell
node --test tests/engine.test.mjs
```

## Como instalar no celular

Publique a pasta do projeto em qualquer hospedagem estática gratuita com HTTPS (como **GitHub Pages**, **Netlify Drop** ou **Vercel**):
- **Android (Chrome):** abra o endereço publicado e toque em **Instalar aplicativo** (ou menu `⋮` → *Adicionar à tela inicial*).
- **iPhone/iPad (Safari):** abra o endereço publicado, toque em **Compartilhar** e depois em **Adicionar à Tela de Início**.

Após a primeira abertura, o jogo funciona **100% offline** em tela cheia.
