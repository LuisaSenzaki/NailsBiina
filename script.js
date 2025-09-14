document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('appointment-form');
    const scheduleList = document.getElementById('schedule-list');
    const statusMessage = document.getElementById('status-message');
    const submitButton = document.getElementById('submit-button');
    const appointmentDateInput = document.getElementById('appointment-date');
    const appointmentTimeInput = document.getElementById('appointment-time');

    // Endpoints do n8n
    const GET_SCHEDULES_URL = 'http://localhost:5678/webhook-test/disponivel'; // Buscar horários
    const WEBHOOK_URL = 'http://localhost:5678/webhook-test/agendar'; // Enviar agendamento

    // -------------------------------
    // Função para buscar horários do n8n e renderizar
    // -------------------------------
    async function fetchAndRenderSchedules() {
        scheduleList.innerHTML = 'Carregando horários...';

        try {
            const response = await fetch(GET_SCHEDULES_URL);
            if (!response.ok) {
                throw new Error('Erro ao carregar os horários.');
            }
            const availableSlotsByDate = await response.json();
            renderSchedule(availableSlotsByDate);
        } catch (error) {
            console.error('Erro ao buscar horários:', error);
            scheduleList.innerHTML = 'Não foi possível carregar os horários.';
        }
    }

    // -------------------------------
    // Renderiza os horários no HTML
    // -------------------------------
    function renderSchedule(availableSlotsByDate) {
        scheduleList.innerHTML = ''; // Limpa a lista existente

        for (const date in availableSlotsByDate) {
            if (availableSlotsByDate.hasOwnProperty(date)) {
                // Contêiner da data
                const dateContainer = document.createElement('div');
                dateContainer.className = 'date-container';

                // Cabeçalho da data
                const dateHeader = document.createElement('h4');
                dateHeader.textContent = new Date(date).toLocaleDateString('pt-BR', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long'
                });
                dateContainer.appendChild(dateHeader);

                // Contêiner para os horários
                const timeButtonsContainer = document.createElement('div');
                timeButtonsContainer.className = 'schedule-list-grid';

                // Cria os botões de horário
                availableSlotsByDate[date].forEach(time => {
                    const button = document.createElement('button');
                    button.className = 'slot-button';
                    button.textContent = time;
                    button.setAttribute('data-date', date);
                    button.setAttribute('data-time', time);
                    timeButtonsContainer.appendChild(button);
                });

                dateContainer.appendChild(timeButtonsContainer);
                scheduleList.appendChild(dateContainer);
            }
        }
    }

    // -------------------------------
    // Clique em horário → seleciona
    // -------------------------------
    scheduleList.addEventListener('click', (event) => {
        if (event.target.classList.contains('slot-button')) {
            const selectedDate = event.target.getAttribute('data-date');
            const selectedTime = event.target.getAttribute('data-time');
            
            // Atualiza os campos do formulário
            appointmentDateInput.value = selectedDate;
            appointmentTimeInput.value = selectedTime;
            
            // Habilita o botão de enviar
            submitButton.disabled = false;
            submitButton.textContent = `Agendar para ${selectedDate} às ${selectedTime}`;

            // Remove seleção de outros botões
            document.querySelectorAll('.slot-button').forEach(btn => btn.classList.remove('selected'));
            event.target.classList.add('selected');
        }
    });

    // -------------------------------
    // Envio do formulário para o n8n
    // -------------------------------
    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        
        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());

        // Mensagem de carregamento
        statusMessage.textContent = 'Enviando agendamento...';
        statusMessage.className = 'loading';
        submitButton.disabled = true;

        try {
            const response = await fetch(WEBHOOK_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (result.status === 'sucesso') {
                statusMessage.textContent = 'Agendamento confirmado! Entraremos em contato via WhatsApp.';
                statusMessage.className = 'success';
                form.reset();
                submitButton.textContent = 'Agendar';
                submitButton.disabled = true;
            } else {
                statusMessage.textContent = result.mensagem || 'Ocorreu um erro ao agendar. Tente novamente.';
                statusMessage.className = 'error';
            }
        } catch (error) {
            statusMessage.textContent = 'Houve um problema de conexão. Tente novamente mais tarde.';
            statusMessage.className = 'error';
        } finally {
            submitButton.disabled = false;
        }
    });

    // -------------------------------
    // Inicializa a tela
    // -------------------------------
    fetchAndRenderSchedules();
});
