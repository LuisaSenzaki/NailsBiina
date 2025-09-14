document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('add-schedule-form');
    const statusMessage = document.getElementById('status-message');

    // Substitua esta URL pela URL do Webhook do seu novo fluxo do n8n
    const WEBHOOK_URL = 'http://localhost:5678/webhook/admin';

    form.addEventListener('submit', async (event) => {
        event.preventDefault();

        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());

        statusMessage.textContent = 'Adicionando horário...';
        statusMessage.style.backgroundColor = '#f0e68c';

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
                statusMessage.textContent = 'Horário adicionado com sucesso!';
                statusMessage.style.backgroundColor = '#90ee90';
                form.reset();
            } else {
                statusMessage.textContent = result.mensagem || 'Ocorreu um erro ao adicionar o horário.';
                statusMessage.style.backgroundColor = '#f08080';
            }
        } catch (error) {
            statusMessage.textContent = 'Não foi possível conectar ao servidor. Tente novamente.';
            statusMessage.style.backgroundColor = '#f08080';
        }
    });
});