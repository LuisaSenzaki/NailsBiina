document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('appointment-form');
    const scheduleList = document.getElementById('schedule-list');
    const statusMessage = document.getElementById('status-message');
    const submitButton = document.getElementById('submit-button');
    const appointmentDateInput = document.getElementById('appointment-date');
    const appointmentTimeInput = document.getElementById('appointment-time');
    const dateSelect = document.getElementById('date-select');

    // Endpoints do n8n
    const GET_SCHEDULES_URL = 'http://localhost:5678/webhook/disponivel'; // Buscar horários
    const WEBHOOK_URL = 'http://localhost:5678/webhook-test/agendar'; // Enviar agendamento

    // Armazena todos os horários para evitar novas requisições
    let allAvailableSlots = {};

    // -------------------------------
    // 1. Busca horários e preenche a lista de datas
    // -------------------------------
    async function fetchAndPopulateDates() {
        scheduleList.innerHTML = 'Carregando horários...';

        try {
            const response = await fetch(GET_SCHEDULES_URL);
            if (!response.ok) {
                throw new Error('Erro ao carregar os horários.');
            }
            allAvailableSlots = await response.json();
            
            // Limpa e preenche o dropdown de datas
            dateSelect.innerHTML = '<option class="data-select-input" value=""></option>';
            Object.keys(allAvailableSlots).forEach(date => {
                const option = document.createElement('option');
                option.value = date;
                option.textContent = new Date(date).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
                dateSelect.appendChild(option);
            });
            
            // Limpa os horários da tela inicial
            scheduleList.innerHTML = '';
        } catch (error) {
            console.error('Erro ao buscar horários:', error);
            scheduleList.innerHTML = 'Não foi possível carregar os horários.';
        }
    }

    // -------------------------------
    // 2. Lida com a mudança de data e renderiza horários
    // -------------------------------
    function handleDateChange() {
        const selectedDate = dateSelect.value;
        if (selectedDate) {
            const horarios = allAvailableSlots[selectedDate];
            if (horarios) {
                renderSchedule(horarios, selectedDate);
            } else {
                scheduleList.innerHTML = 'Não há horários disponíveis para este dia.';
            }
        } else {
            scheduleList.innerHTML = ''; // Limpa se nada for selecionado
        }
    }

    // -------------------------------
    // 3. Renderiza os horários no HTML
    // -------------------------------
    function renderSchedule(horarios, selectedDate) {
        scheduleList.innerHTML = ''; // Limpa a lista existente
        
        const timeButtonsContainer = document.createElement('div');
        timeButtonsContainer.className = 'schedule-list-grid';
        
        horarios.forEach(time => {
            const button = document.createElement('button');
            button.className = 'slot-button';
            button.textContent = time;
            button.setAttribute('data-date', selectedDate);
            button.setAttribute('data-time', time);
            timeButtonsContainer.appendChild(button);
        });
        
        scheduleList.appendChild(timeButtonsContainer);
    }
    
    // -------------------------------
    // 4. Lida com a seleção de horário (clique no botão)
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
            submitButton.textContent = `Agendar para ${new Date(selectedDate).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' })} às ${selectedTime}`;

            // Remove a seleção de outros botões
            document.querySelectorAll('.slot-button').forEach(btn => btn.classList.remove('selected'));
            event.target.classList.add('selected');
        }
    });

    // -------------------------------
    // 5. Lida com o envio do formulário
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
    // 6. Inicializa a tela
    // -------------------------------
    fetchAndPopulateDates();
    dateSelect.addEventListener('change', handleDateChange);
});