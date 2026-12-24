# Especificação de Produto: Operação Alvo (Desafio Solo)

## 1. Visão Geral e Escopo
- **Objetivo pedagógico:** Desenvolver cálculo mental, decomposição numérica e fluência nas operações básicas (incluindo tabuada) para uma criança de ~8 anos.
- **Formato:** Web app mobile-first (orientação vertical), uso pessoal e privado, sem necessidade de escalar, login ou backend.
- **Stack sugerida:** HTML, CSS e JavaScript puros em um único arquivo (ou estrutura estática mínima), sem dependências externas, pronto para ser salvo como atalho na tela inicial do celular.
- **Persistência:** `localStorage` do navegador (fases desbloqueadas, melhor marca de roladas e estrelas por fase).

## 2. Mecânica Central (Modo Solo)
1. O jogador toca em **Rolar Dados**.
2. Com os números sorteados, escolhe uma operação matemática (ou duas, na Fase 4) para formar um resultado presente no tabuleiro.
3. Toca na casa correspondente do tabuleiro para eliminá-la.
4. O objetivo é **limpar todas as casas** no menor número de roladas possível.

## 3. Progressão de Fases
| Fase | Tabuleiro | Dados e Operações | Números no Tabuleiro | Foco Pedagógico |
| :--- | :--- | :--- | :--- | :--- |
| **1. Aquecimento** | 3x3 (9 casas) | 2 dados (1–6), `+` e `-` | 1 a 9 (fixos ou embaralhados) | Confiança, soma e subtração rápidas |
| **2. Explorador** | 4x4 (16 casas) | 2 dados (1–6), `+` e `-` | 1 a 12 (com repetição dos mais frequentes, como 4, 5, 6 e 7) | Fluência mental e noção intuitiva de frequência |
| **3. Estrategista** | 4x5 (20 casas) | 2 dados (1–6), `+`, `-`, `×` e `÷` exata | Apenas resultados válidos com 2 dados de 6 lados | Introdução e consolidação da tabuada do 2 ao 6 |
| **4. Mestre** | 5x5 (25 casas) | 3 dados (1–6), combinando 2 operações (`+`, `-`, `×`, `÷`) | 1 a 36 | Planejamento, ordem das operações e flexibilidade numérica |

*Regra crítica para geração da Fase 3:* o gerador deve sortear apenas valores matematicamente alcançáveis com dois dados de 1 a 6 usando `+`, `-`, `×` ou `÷` exata (excluindo impossíveis como 13, 14, 17, 19, 21, 22, 23, 26, 27, 28, 29, 31, etc.).

## 4. Regras de Avanço e Anti-Travamento
- **Desbloqueio:** limpar o tabuleiro uma vez libera a próxima fase. Fases anteriores permanecem sempre acessíveis para repetir e bater recordes.
- **Avaliação sem cronômetro:** nenhum timer punitivo. A pontuação usa sistema de **1 a 3 estrelas** baseado no número de roladas válidas até limpar a grade.
  - Referência definida para a Fase 1 (9 casas): 3 estrelas em até 12 roladas; 2 estrelas de 13 a 16; 1 estrela a partir de 17. (Calibrar faixas proporcionais para as Fases 2, 3 e 4.)
- **Sem jogada possível:** se nenhuma combinação válida dos dados atuais atingir uma casa restante, o app informa *"Sem jogadas possíveis — role de novo"* e permite nova rolagem **sem penalizar** a contagem de estrelas.
- **Dado Mágico (fim de jogo):** quando restarem **2 casas ou menos**, habilitar a opção de travar 1 dado e girar apenas o(s) outro(s), reduzindo frustração com números raros (ex.: 36).
- **Evolução opcional prevista:** incluir uma chave/variação futura da Fase 3 com 2 dados de 1 a 9 para praticar a tabuada do 7, 8 e 9.

## 5. UX, Interface e Feedback (Mobile Vertical)
- **Topo discreto:** nome da fase, seletor de níveis, contador de roladas e botão de reiniciar/áudio.
- **Centro:** grade do tabuleiro com botões grandes, legíveis e confortáveis para toque.
- **Base (área do polegar):** exibição dos dados (com animação curta de rolagem), botões das operações liberadas (`+`, `-`, `×`, `÷`) e botão **Rolar Dados**.
- **Erro leve e educativo:** ao tocar em um número que não corresponde à operação escolhida, o botão faz um tremor sutil e mostra a expressão tentada (ex.: *"3 + 5 não dá 9"*), convidando a recalcular.
- **Botão de Dica (opcional):** destaca apenas as operações possíveis para os dados da rodada, sem apontar diretamente a casa correta.
- **Áudio leve:** efeitos curtos sintetizados via **Web Audio API** (rolagem, acerto, erro e conclusão de fase), com botão para mutar.