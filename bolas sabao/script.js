$(document).ready(function() {
    // Função para criar bolhas de fundo decorativas
    function createBackgroundBubbles() {
        const container = $('#menu-screen');
        container.find('.bubble-decorations').empty(); // Limpar decorações anteriores

        // Criar bolhas de fundo
        for (let i = 0; i < 15; i++) {
            const bubble = $('<div>').addClass('background-bubble');
            const size = Math.random() * 100 + 50;
            bubble.css({
                width: `${size}px`,
                height: `${size}px`,
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`
            });
            container.find('.bubble-decorations').append(bubble);
        }

        // Adicionar ícones de bolhas
        const bubbleIcons = ['🫧', '🧼', '💦'];
        bubbleIcons.forEach(icon => {
            const iconEl = $('<div>')
                .addClass('bubble-icon')
                .text(icon)
                .css({
                    left: `${Math.random() * 100}%`,
                    top: `${Math.random() * 100}%`
                });
            container.find('.bubble-decorations').append(iconEl);
        });
    }

    // Chamar função de criação de bolhas quando a página carregar
    createBackgroundBubbles();

    // Variáveis do jogo
    let score = 0;
    let gameTimer;
    let bubbleTimer;
    let timeLeft = 120;
    let playerName = '';
    let backgroundMusic = $('#background-music')[0];
    let popSound = $('#pop-sound')[0];
    let missSound = $('#miss-sound')[0];
    let winSound = $('#win-sound')[0];
    let isMusicPlaying = true;
    let difficulty = 'medium';
    let highScores = JSON.parse(localStorage.getItem('bubbleGameHighScores')) || [];
    let gameSpeedMultiplier = 1;
    let powerUpCooldown = 0;
    let missedPositiveBubbles = 0; // perder uma positiva

    // Tradução de dificuldades para português
    const difficultyTranslations = {
        'easy': 'Fácil',
        'medium': 'Médio',
        'hard': 'Difícil'
    };

    // Configurações de dificuldade
    const difficultySettings = {
        easy: { 
            bubbleSpeed: 8000, 
            bubbleFrequency: 1500,
            timeLimit: 180,
            pointMultiplier: 0.8
        },
        medium: { 
            bubbleSpeed: 7000, 
            bubbleFrequency: 1000,
            timeLimit: 180,
            pointMultiplier: 1
        },
        hard: { 
            bubbleSpeed: 6000, 
            bubbleFrequency: 700,
            timeLimit: 180,
            pointMultiplier: 1.5
        }
    };

    // Adicionar seleção de dificuldade
    $(".difficulty-btn").click(function() {
        // Remover a classe 'selected' de todos os botões
        $(".difficulty-btn").removeClass("selected");
        
        // Adicionar a classe 'selected' ao botão clicado
        $(this).addClass("selected");
        
        // Atualizar a dificuldade
        difficulty = $(this).data('level');
    });

    // Definir a dificuldade média como padrão
    $("#default-difficulty").addClass("selected");

    function formatTime(seconds) {
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        return `${minutes}:${remainingSeconds < 10 ? '0' : ''}${remainingSeconds}`;
    }

    // Nova função para acelerar o jogo
    function accelerateGame() {
        const settings = difficultySettings[difficulty];
        gameSpeedMultiplier *= 1.2; // Aumentar a velocidade em 20%
        
        // Ajustar a frequência de criação de bolhas
        clearInterval(bubbleTimer);
        bubbleTimer = setInterval(createBubble, settings.bubbleFrequency / gameSpeedMultiplier);
        
        console.log(`Jogo acelerado! Multiplicador atual: ${gameSpeedMultiplier}`);
    }

    function createBubble() {
        const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#FDCB6E', '#6C5CE7'];
        const color = colors[Math.floor(Math.random() * colors.length)];
        const size = Math.random() * 50 + 50;
        const x = Math.random() * ($("#game-container").width() - size);
    
        const startOffset = $("#game-container").height() * 0.25;
        const y = $("#game-container").height() - startOffset;
    
        const settings = difficultySettings[difficulty];
        const points = Math.floor(Math.random() * 5 * settings.pointMultiplier) + 1;
    
        const isNegativeBubble = Math.random() < 0.05; // 5% de chance
        const displayPoints = isNegativeBubble ? -Math.round(points) : Math.round(points);
    
        const $bubble = $('<div>')
            .addClass('bubble')
            .css({
                width: size + 'px',
                height: size + 'px',
                backgroundColor: isNegativeBubble ? '#FF6B6B' : color,
                left: x + 'px',
                top: y + 'px'
            })
            .text(`${isNegativeBubble ? '-' : '+'}${Math.abs(Math.round(points))}`);
            
        $bubble.click(function(event) {
            // Calcular a posição relativa dentro da bolha
            const bubbleRect = this.getBoundingClientRect();
            const containerRect = $("#game-container")[0].getBoundingClientRect();
            
            const offsetX = event.clientX - bubbleRect.left;
            const offsetY = event.clientY - bubbleRect.top;
            
            // Nova animação de explosão de bolhas com partículas
            const $explosion = $('<div>').addClass('bubble-explosion');
            
            // Criar múltiplas partículas
            for (let i = 0; i < 10; i++) {
                const $particle = $('<div>').addClass('bubble-particle')
                    .css({
                        backgroundColor: color,
                        left: `${offsetX}px`,
                        top: `${offsetY}px`
                    });
                $explosion.append($particle);
            }
        
            $explosion.css({
                position: 'absolute',
                width: `${size}px`,
                height: `${size}px`,
                left: `${bubbleRect.left - containerRect.left}px`,
                top: `${bubbleRect.top - containerRect.top}px`,
                zIndex: 10,
                pointerEvents: 'none'
            });
        
            $("#game-container").append($explosion);
            
            // Remover explosão após animação
            setTimeout(() => $explosion.remove(), 500);
        
            // Animação de pop
            $(this).addClass('pop-animation');
            
            // Tocar som
            if (isMusicPlaying) {
                popSound.currentTime = 0;
                popSound.play();
            }
        
            // Calcular pontuação (corrigido para usar pontos originais)
            score += displayPoints;
            $("#score-value").text(Math.round(score));
            
            // Remover bolha após animação
            setTimeout(() => $(this).remove(), 300);
            
            // Parar a animação da bolha para evitar que seja contada como "perdida"
            $(this).stop(true);
        });
    
        $("#game-container").append($bubble);
    
        $bubble.animate({
            top: '-=' + ($("#game-container").height() + size)
        }, {
            duration: settings.bubbleSpeed / gameSpeedMultiplier, // Corrigido - divisão em vez de multiplicação
            easing: 'linear',
            step: function(now, fx) {
                // Verificar se o balão atingiu o limite superior definido
                const topLimit = 30; // Ajuste este valor para definir o limite superior (em pixels do topo)
                
                if ($(this).position().top <= topLimit) {
                    // Parar a animação quando atingir o limite superior
                    $(this).stop(true);
                    
                    if (!isNegativeBubble) {
                        missedPositiveBubbles++;
                        if (missedPositiveBubbles >= 2) {
                            if (isMusicPlaying) {
                                missSound.play();
                            }
                            $(this).remove();
                            endGame(true);
                        } else {
                            $(this).remove();
                            showWarningMessage("Cuidado! Perdeste uma bolha!");
                        }
                    } else {
                        $(this).remove();
                    }
                }
            },
            complete: function() {
                // Este código só será executado se o código acima não interceptar
                if ($.contains(document.documentElement, this)) {
                    $(this).remove();
                }
            }
        });
    }

    function showWarningMessage(message) {
        // Mensagem de aviso
        const warningElement = $('<div>')
            .addClass('warning-message')
            .text(message)
            .css({
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                backgroundColor: 'rgba(255, 0, 0, 0.7)',
                color: 'white',
                padding: '10px',
                borderRadius: '5px',
                zIndex: 20,
                fontWeight: 'bold'
            });
        
        $("#game-container").append(warningElement);
        
        // Remove a mensagem após alguns segundos
        setTimeout(() => {
            warningElement.fadeOut(500, function() {
                $(this).remove();
            });
        }, 2000);
    }

    function updateTimer() {
        timeLeft--;
        $("#time-value").text(formatTime(timeLeft));

        // Reduzir cooldown de power-ups
        if (powerUpCooldown > 0) {
            powerUpCooldown--;
        }

        // Lógica de aceleração a cada 20 segundos após 1 minuto
        if (timeLeft > 0 && timeLeft <= 60 && timeLeft % 20 === 0) {
            accelerateGame();
        }

        if (timeLeft <= 0) {
            endGame(false);
        }
    }
        // Logica para atualizar a tabela de pontuações com LocalStorage
    function updateHighScores() {
        highScores.push({ 
            name: playerName, 
            score: Math.round(score), 
            difficulty: difficulty 
        });
        highScores.sort((a, b) => b.score - a.score);
        highScores = highScores.slice(0, 5);
        localStorage.setItem('bubbleGameHighScores', JSON.stringify(highScores));

        // Atualizar tabela de pontuações no ecrã de fim de jogo
        $("#game-over-scores-list").empty();
        highScores.forEach((entry, index) => {
            $("#game-over-scores-list").append(`
                <tr>
                    <td>${index + 1}º</td>
                    <td>${entry.name}</td>
                    <td>${entry.score}</td>
                    <td>${difficultyTranslations[entry.difficulty] || entry.difficulty}</td>
                </tr>
            `);
        });
    }

    function startGame() {
        playerName = $("#player-name").val() || "Jogador";
        
        // Configurações de dificuldade
        const settings = difficultySettings[difficulty];
        
         // Reiniciar contador de bolhas perdidas
        missedPositiveBubbles = 0;

        // Limpar jogo anterior
        $(".bubble").remove();
        score = 0;
        timeLeft = settings.timeLimit;
        gameSpeedMultiplier = 1;
        
        $("#score-value").text(score);
        $("#time-value").text(formatTime(timeLeft));
        $("#current-difficulty").text(difficulty.charAt(0).toUpperCase() + difficulty.slice(1));
        $("#game-over").hide();

        // Mudar telas
        $("#menu-screen").removeClass("active");
        $("#game-screen").addClass("active");

        // Iniciar temporizadores
        gameTimer = setInterval(updateTimer, 1000);
        bubbleTimer = setInterval(createBubble, settings.bubbleFrequency);

        // Música - Iniciar automaticamente se estiver ligada
        if (isMusicPlaying) {
            backgroundMusic.currentTime = 0; // Reiniciar do início
            backgroundMusic.play();
            $("#sound-toggle").text('🔊');
        }
        
        // Adicionar botão home após iniciar o jogo
        adicionarBotaoHome();
    }

    function endGame(missedBubble) {
        clearInterval(gameTimer);
        clearInterval(bubbleTimer);
        $(".bubble").remove();
        backgroundMusic.pause();
        backgroundMusic.currentTime = 0;
        
        $("#final-player").text(playerName);
        $("#final-score").text(Math.round(score));
        
        if (missedBubble) {
            $("#game-over h2").text("Você Perdeu!");
            if (isMusicPlaying) {
                missSound.play(); // Som de perda
            }
        } else {
            $("#game-over h2").text("Tempo Esgotado!");
            if (isMusicPlaying) {
                winSound.play(); // Som de vitória
            }
        }

        updateHighScores();
        $("#game-over").show();
    }

    // Power-ups
    function showPowerUpMessage(message) {
        const messageElement = $("#power-up-message");
        messageElement.text(message);
        messageElement.fadeIn(300).delay(1000).fadeOut(300); // Animação de fade in e fade out
    }

    $("#slow-time-powerup").click(function() {
        if (powerUpCooldown === 0) {
            gameSpeedMultiplier = 0.5; // Bolhas mais lentas (multiplicador menor para tornar mais lento)
            powerUpCooldown = 10; // Cooldown de 10 segundos
            $(this).css('opacity', 0.5); // Diminuir a opacidade para indicar uso
    
            // Animação de clique
            $(this).addClass("clicked");
            setTimeout(() => {
                $(this).removeClass("clicked"); // Remover a classe após a animação
            }, 500); // Tempo deve ser igual ao da animação no CSS
    
            // Mostrar mensagem de power-up ativado
            showPowerUpMessage("Abrandar Bolas Ativado!");
    
            // Iniciar o controle de opacidade durante o cooldown
            const originalOpacity = 0.5; // Opacidade durante o cooldown
            const interval = setInterval(() => {
                if (powerUpCooldown > 0) {
                    powerUpCooldown--;
                    const newOpacity = originalOpacity + (0.5 / 10); // Aumentar a opacidade gradualmente
                    $(this).css('opacity', newOpacity);
                } else {
                    clearInterval(interval);
                    $(this).css('opacity', 1); // Restaurar a opacidade ao final do cooldown
                }
            }, 1000); // Atualizar a cada segundo
        }
    });
    
    $("#extra-points-powerup").click(function() {
        if (powerUpCooldown === 0) {
            score *= 1.5; // Multiplicar pontuação
            $("#score-value").text(Math.round(score)); // Atualizar pontuação
            powerUpCooldown = 10; // Cooldown de 10 segundos
            $(this).css('opacity', 0.5); // Diminuir a opacidade para indicar uso
    
            // Animação de clique
            $(this).addClass("clicked");
            setTimeout(() => {
                $(this).removeClass("clicked"); // Remover a classe após a animação
            }, 500); // Tempo deve ser igual ao da animação no CSS
    
            // Mostrar mensagem de power-up ativado
            showPowerUpMessage("Pontos Extras Ativados!");
    
            // Iniciar o controle de opacidade durante o cooldown
            const originalOpacity = 0.5; // Opacidade durante o cooldown
            const interval = setInterval(() => {
                if (powerUpCooldown > 0) {
                    powerUpCooldown--;
                    const newOpacity = originalOpacity + (0.5 / 10); // Aumentar a opacidade gradualmente
                    $(this).css('opacity', newOpacity);
                } else {
                    clearInterval(interval);
                    $(this).css('opacity', 1); // Restaurar a opacidade ao final do cooldown
                }
            }, 1000); // Atualizar a cada segundo
        }
    });

    // Controle de Som
    $("#sound-toggle").click(function() {
        isMusicPlaying = !isMusicPlaying;
        
        if (isMusicPlaying) {
            backgroundMusic.play();
            $(this).text('🔊');
        } else {
            backgroundMusic.pause();
            $(this).text('🔇');
        }
    });

    $(".powerup").click(function() {
        $(this).addClass("clicked"); // Adiciona a classe de animação

        // Remover a classe após a animação
        setTimeout(() => {
            $(this).removeClass("clicked");
        }, 500); // Tempo deve ser igual ao da animação no CSS
    });

    // Botões de navegação
    $("#start-game").click(startGame);
    $("#restart-btn").click(startGame);
    $("#back-menu-btn").click(function() {
        $("#game-screen").removeClass("active");
        $("#menu-screen").addClass("active");
    });

    // Função para limpar pontuações (se necessário)
    function clearHighScores() {
        highScores = [];
        localStorage.removeItem('bubbleGameHighScores');
        $("#game-over-scores-list").empty();
    }

    // Botão de limpar pontuações
    $("#clear-scores-btn").click(clearHighScores);
    
    // Função para adicionar o botão home
    function adicionarBotaoHome() {
        // Verificar se o botão já existe para evitar duplicação
        if ($("#home-btn").length > 0) {
            return;
        }
        
        const homeButton = $('<button id="home-btn">🏠</button>');
        
        // Estilizar o botão para combinar com o botão de som
        homeButton.css({
            backgroundColor: 'rgba(255,255,255,0.2)',
            border: 'none',
            borderRadius: '50%',
            width: '35px',
            height: '35px',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            cursor: 'pointer',
            fontSize: '1rem',
            transition: 'background-color 0.3s ease',
            marginRight: '10px'  // Espaçamento à direita
        });
        
        // Adicionar hover effect
        homeButton.hover(
            function() { $(this).css('background-color', 'rgba(255,255,255,0.3)'); },
            function() { $(this).css('background-color', 'rgba(255,255,255,0.2)'); }
        );
        
        // Função para criar e mostrar o modal de confirmação
        function showConfirmationModal() {
            // Verificar se já existe um modal de confirmação para evitar duplicação
            if ($("#confirmation-modal").length > 0) {
                return;
            }
            
            // Criar o modal de confirmação
            const modal = $('<div id="confirmation-modal"></div>');
            
            // Estilizar o modal
            modal.css({
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                backgroundColor: 'rgba(0, 0, 0, 0.8)',
                borderRadius: '10px',
                padding: '20px',
                zIndex: '1000',
                textAlign: 'center',
                color: 'white',
                boxShadow: '0 0 20px rgba(0, 0, 0, 0.5)',
                minWidth: '300px'
            });
            
            // Adicionar conteúdo ao modal
            modal.html(`
                <h3>Tem certeza?</h3>
                <p>Deseja voltar ao menu principal? Seu progresso atual será perdido.</p>
                <div class="modal-buttons">
                    <button id="confirm-yes">Sim</button>
                    <button id="confirm-no">Não</button>
                </div>
            `);
            
            // Estilizar botões
            modal.find('button').css({
                margin: '10px',
                padding: '8px 15px',
                borderRadius: '5px',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 'bold',
                transition: 'background-color 0.3s'
            });
            
            modal.find('#confirm-yes').css({
                backgroundColor: '#FF6B6B',
                color: 'white'
            }).hover(
                function() { $(this).css('background-color', '#FF4545'); },
                function() { $(this).css('background-color', '#FF6B6B'); }
            );
            
            modal.find('#confirm-no').css({
                backgroundColor: '#4ECDC4',
                color: 'white'
            }).hover(
                function() { $(this).css('background-color', '#3DBDB4'); },
                function() { $(this).css('background-color', '#4ECDC4'); }
            );
            
            // Adicionar o modal ao container do jogo
            $("#game-container").append(modal);
            
            // Adicionar evento de clique ao botão "Sim"
            $("#confirm-yes").click(function() {
                // Limpar os intervalos
                clearInterval(gameTimer);
                clearInterval(bubbleTimer);
                
                // Remover bolhas
                $(".bubble").remove();
                
                // Pausar música
                backgroundMusic.pause();
                
                // Mostrar menu e esconder tela de jogo
                $("#game-screen").removeClass("active");
                $("#menu-screen").addClass("active");
                
                // Remover o modal
                modal.remove();
            });
            
            // Adicionar evento de clique ao botão "Não"
            $("#confirm-no").click(function() {
                // Apenas remover o modal
                modal.remove();
            });
        }
        
        // Função para voltar ao menu principal com confirmação
        homeButton.click(function() {
            showConfirmationModal();
        });
        
        // Verificar se já existe um container de controles
        let controlsContainer = $("#game-controls");
        if (controlsContainer.length === 0) {
            // Criar um container para os botões de controle
            controlsContainer = $('<div id="game-controls"></div>').css({
                display: 'flex',
                alignItems: 'center'
            });
            
            // Adicionar ao cabeçalho do jogo
            $("#game-header").append(controlsContainer);
        }
        
        // Adicionar o botão home ao container
        controlsContainer.prepend(homeButton);
        
        // Verificar se o controle de som está no container
        if ($("#sound-control").length > 0 && !controlsContainer.find("#sound-control").length) {
            const soundControl = $("#sound-control");
            controlsContainer.append(soundControl);
        }
    }
    
    // Adicionar o botão home quando o documento estiver pronto
    setTimeout(adicionarBotaoHome, 100);
});