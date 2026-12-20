# Lume

Aventura 3D da **Thunderhill Games**. Você é Lume, um pequeno espírito de luz que vive numa lanterna e pode voar.

## O que já existe
- Abertura "Thunderhill Games apresenta" e título animado
- Apresentação do jogo com narração e cenas (caverna, floresta, vila, pântano, neve, vulcão)
- Menu com o Lume voando (toque na tela e ele vai até o seu dedo)
- 4 dificuldades: Fácil, Normal, Médio e Difícil
- Opções: dificuldade, gráficos, volume, voz do narrador e vibração
- **Mundo 3D, região 1: Caverna de Cristal** (jogo.js)
  - Caverna 3D com cristais que brilham, estalactites, cogumelos, lago e poeira de luz
  - Lume anda, pula, voa (barra de voo) e solta um pulso de luz que machuca as sombras
  - Sombras inimigas que perseguem e soltam luz de cura quando derrotadas
  - NPCs: Vovó Cogumelo (missão: acender 5 cristais apagados) e Tito, o tatu mineiro
  - Fogueiras de checkpoint, portão de runas, chefão Rei das Sombras (pulo com onda, bolas de sombra, chama ajudantes)
  - Dificuldade muda vida, dano, velocidade dos inimigos e onde você volta ao apagar
  - Modelos 3D baixados: pedras estilizadas (OndyRen, CC BY) e cristal de pedra (GenEugene, CC BY-NC) convertidos de .usdz para .glb em arte/modelos/caverna
  - Chão e paredes com textura montada a partir das pedras baixadas, e cristais saindo das paredes
  - Controles de toque (joystick, Voar, Luz, Falar) e teclado (WASD, Espaço, J, E)

- **Região 2: Floresta dos Vagalumes**
  - Trilha com as árvores baixadas (pinheiro, árvore e árvore rosa), grama, flores, arbustos, troncos e raios de sol
  - Céu de fim de tarde com sol e sombras
  - Dona Capivara (missão: soltar 5 vagalumes presos em gaiolas de espinhos) e Seu Jabuti
  - Sombras-espinho, parede de espinhos e o chefão Curupira: corre em volta, avança deixando pegadas de fogo, joga espinhos, pula e faz as raízes subirem, e cria cópias (o verdadeiro tem os pés virados para trás)
  - Depois da caverna, o botão "Ir para a Floresta" e o "Continuar" do menu levam até ela
- **Região 3: Vila do Sol Poente**
  - Casinhas coloridas com janelas que acendem à noite, bandeirinhas de festa junina, varais, poço, cercas e caixotes
  - Missão: acender 5 lampiões (dois no alto); Dona Galinha e Seu Bode; cavalos, bois, porcos, cachorros, gatos e coelhos soltos
  - Chefe: Saci-Pererê, que pula numa perna só, vira redemoinho, solta redemoinhos que roubam o voo e só leva dano quando aparece
- **Formas vivas**: encoste num bicho e solte a luz para aprender a forma dele (cachorro, gato, coelho, cavalo, boi, porco, passarinho e águia), cada uma com uma habilidade; troque em FORMA (ou T)
- **Poderes**: Luz forte (toque duas vezes em LUZ), Pisca ilumina, Impulso (Shift) e Escudo de luz (R)
- **Penas douradas**: 10 escondidas por região; liberam cores de chama (verde, dourada, roxa, rosa e arco-íris)
- **Música** feita no próprio jogo para cada região, mais calma à noite e mais forte no chefe
- **Mapa e Diário** na pausa
- **Bichos e amigos (kit 3D A Última Luz)**
  - Na floresta: bois, porcos, cachorros (seguem você), gatos e coelhos (fogem se chegar perto), passarinhos que voam quando você se aproxima e águias planando no céu; cada um com seu som
  - Borboletas de verdade na primavera e no verão
  - Brasa, a pedrinha de carvão, mora na caverna; peixinhos pulam no lago
  - Lua, a mariposa, voa com o Lume; na floresta, o Pisca (vagalume) entra no grupo depois que vocês conversam
- **Clima vivo, horários e estações**
  - Dia e noite completos: nascer do sol, manhã, meio-dia, tarde, pôr do sol, noite e madrugada; sol e sombras se movem
  - Lua com fases, estrelas piscando, Via Láctea, estrelas cadentes e aurora no inverno
  - Estações do Brasil (dezembro é verão), mudando a cada 2 dias do jogo: flores e borboletas, folhas caindo e montinhos no outono, neve no chão, nas árvores e bonecos de neve no inverno
  - Tempo: sol, nublado, chuva (poças, respingos, chão molhado, arco-íris depois), tempestade (raios e trovões), neblina e neve; nuvens que andam com o vento; grama e árvores balançando
  - Efeitos no jogo: sombras mais rápidas à noite, chuva carrega o voo mais devagar, neve escorrega, neblina esconde você, sol do meio-dia cura e raios caem em círculos amarelos
  - Sons de chuva, vento, grilos e coruja; Capivara e Jabuti comentam o tempo
  - Relógio na tela; tocando nele (ou em Pausa) dá para escolher horário, estação, tempo e duração do dia

## Próximos passos
- Próximas regiões: vila, pântano (Iara), neve, vulcão (Boitatá)
- Clima: chuva, sol, estações e todas as horas do dia

Para jogar no navegador, abra o index.html ou ative o GitHub Pages (Settings > Pages > branch main).
