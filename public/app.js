document.addEventListener('DOMContentLoaded', () => {
    const tableBody = document.getElementById('table-body');
    const loadingState = document.getElementById('loading');
    const emptyState = document.getElementById('empty-state');
    const refreshBtn = document.getElementById('refresh-btn');
    const tableEl = document.getElementById('appointments-table');

    const fetchAppointments = async () => {
        try {
            // Mostrar loading
            loadingState.style.display = 'flex';
            tableEl.style.display = 'none';
            emptyState.style.display = 'none';
            tableBody.innerHTML = '';

            const response = await fetch('/api/appointments');
            const data = await response.json();

            loadingState.style.display = 'none';

            if (data.length === 0) {
                emptyState.style.display = 'flex';
                return;
            }

            tableEl.style.display = 'table';
            
            data.forEach(apt => {
                const tr = document.createElement('tr');
                
                tr.innerHTML = `
                    <td class="td-id">#${apt.id}</td>
                    <td class="td-phone">${apt.phone}</td>
                    <td>${apt.datetime}</td>
                    <td class="td-message">${escapeHTML(apt.message)}</td>
                    <td>
                        <button class="btn-delete" onclick="deleteAppointment(${apt.id})">
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"></path><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>
                            Eliminar
                        </button>
                    </td>
                `;
                
                tableBody.appendChild(tr);
            });
        } catch (error) {
            console.error('Error fetching appointments:', error);
            loadingState.innerHTML = '<p>Error al cargar los datos. Asegúrate de que el bot está corriendo.</p>';
        }
    };

    // Función auxiliar para evitar XSS
    function escapeHTML(str) {
        if (!str) return '';
        return str.replace(/[&<>'"]/g, 
            tag => ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                "'": '&#39;',
                '"': '&quot;'
            }[tag])
        );
    }

    refreshBtn.addEventListener('click', () => {
        const icon = refreshBtn.querySelector('svg');
        icon.style.animation = 'spin 0.5s linear';
        fetchAppointments().then(() => {
            setTimeout(() => icon.style.animation = '', 500);
        });
    });

    // Cargar datos al iniciar
    fetchAppointments();

    // Función para eliminar cita
    window.deleteAppointment = async (id) => {
        if (!confirm('¿Estás seguro de que deseas eliminar esta cita?')) return;
        
        try {
            const response = await fetch(`/api/appointments/${id}`, { method: 'DELETE' });
            if (response.ok) {
                // Recargar la tabla si se eliminó con éxito
                fetchAppointments();
            } else {
                alert('Hubo un error al intentar eliminar la cita.');
            }
        } catch (error) {
            console.error('Error eliminando cita:', error);
            alert('Hubo un error al intentar eliminar la cita.');
        }
    };
});
