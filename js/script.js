document.addEventListener('DOMContentLoaded', () => {
    let tasks = JSON.parse(localStorage.getItem('kanbanTasks')) || {
        'to-do': [],
        'in-progress': [],
        'done': []
    };

    const columns = {
        'to-do': document.querySelector('.coluna:nth-child(1) .tarefas'),
        'in-progress': document.querySelector('.coluna:nth-child(2) .tarefas'),
        'done': document.querySelector('.coluna:nth-child(3) .tarefas')
    };

    const TITLES = {
        'to-do': 'A Fazer',
        'in-progress': 'Em Progresso',
        'done': 'Concluido'
    };
    
    const NEXT_STATUS = {
        'to-do': 'in-progress',
        'in-progress': 'done',
        'done': null 
    };


    function saveTasks() {
        localStorage.setItem('kanbanTasks', JSON.stringify(tasks));
        updateTaskCounts();
    }

    function createTaskElement(task) {
        const taskDiv = document.createElement('div');
        taskDiv.className = 'tarefa';
        taskDiv.dataset.id = task.id;
        taskDiv.dataset.priority = task.priority.toLowerCase();

        const nextStatusKey = NEXT_STATUS[task.status];
        const moveButtonHtml = nextStatusKey 
            ? `<button mover-tarefa data-id="${task.id}" title="Mover para ${TITLES[nextStatusKey]}"><i class="bi bi-arrow-right-square"></i></button>` 
            : ''; 

        taskDiv.innerHTML = `
            <div>
                <strong>${task.title}</strong>
                <p>${task.description}</p>
                <small>Prioridade: ${task.priority} | Vencimento: ${task.dueDate}</small>
            </div>
            <menu>
                <button editar-tarefa data-id="${task.id}" title="Editar"><i class="bi bi-pencil-square"></i></button>
                <button excluir-tarefa data-id="${task.id}" title="Excluir"><i class="bi bi-trash"></i></button>
                ${moveButtonHtml}
            </menu>
        `;

        taskDiv.querySelector('[editar-tarefa]').addEventListener('click', () => startEditTask(task.id, task.status));
        taskDiv.querySelector('[excluir-tarefa]').addEventListener('click', () => deleteTask(task.id, task.status));
        
        if(nextStatusKey) {
            taskDiv.querySelector('[mover-tarefa]').addEventListener('click', () => moveTaskToNextStatus(task.id, task.status));
        }

        return taskDiv;
    }

    function renderTasks() {
        Object.values(columns).forEach(col => col.innerHTML = '');

        Object.keys(tasks).forEach(status => {
            tasks[status].forEach(task => {
                columns[status].appendChild(createTaskElement(task));
            });
        });

        updateTaskCounts();
    }

    function updateTaskCounts() {
        document.querySelectorAll('.coluna-titulo h3').forEach(titleH3 => {
            const statusText = titleH3.textContent.trim();
            const statusKey = Object.keys(TITLES).find(key => TITLES[key] === statusText);

            if (statusKey && tasks[statusKey]) {
                titleH3.setAttribute('contador-tarefas', tasks[statusKey].length);
            }
        });
    }



    function createFormElement(task = null) {
        const isEditing = !!task;
        const formDiv = document.createElement('div');
        formDiv.className = 'tarefa-input';
        
        formDiv.innerHTML = `
            <div
                class="task-title"
                contenteditable="true"
                data-placeholder="Título da Tarefa"
            >${task ? task.title : ''}</div>
            <div
                class="task-desc"
                contenteditable="true"
                data-placeholder="Descrição Curta (Opcional)"
            >${task ? task.description : ''}</div>

            <select class="task-priority">
                <option value="Baixa" ${task && task.priority === 'Baixa' ? 'selected' : ''}>Baixa</option>
                <option value="Média" ${task && task.priority === 'Média' ? 'selected' : ''}>Média</option>
                <option value="Alta" ${task && task.priority === 'Alta' ? 'selected' : ''}>Alta</option>
            </select>

            <input type="date" class="task-due-date" value="${task ? task.dueDate : ''}">

            <footer>
                <button type="button" class="btn-cancelar">Cancelar</button>
                <button type="button" class="btn-confirmar">${isEditing ? 'Salvar' : 'Adicionar'}</button>
            </footer>
        `;

        const btnConfirm = formDiv.querySelector('.btn-confirmar');
        const btnCancel = formDiv.querySelector('.btn-cancelar');

        btnCancel.addEventListener('click', () => {
            formDiv.remove();
            if (isEditing) {
                renderTasks();
            }
        });

        btnConfirm.addEventListener('click', () => {
            const title = formDiv.querySelector('.task-title').textContent.trim();
            const description = formDiv.querySelector('.task-desc').textContent.trim();
            const priority = formDiv.querySelector('.task-priority').value;
            const dueDate = formDiv.querySelector('.task-due-date').value;
            const statusElement = formDiv.closest('.coluna').querySelector('.tarefas');
            const status = statusElement ? statusElement.dataset.status : (task ? task.status : 'to-do'); 

            if (title) {
                if (isEditing) {
                    editTask(task.id, task.status, title, description, priority, dueDate);
                } else {
                    addNewTask(status, title, description, priority, dueDate);
                }
                formDiv.remove();
            } else {
                alert('O título da tarefa é obrigatório.');
            }
        });

        return formDiv;
    }

    document.querySelectorAll('[adicionar-tarefa]').forEach(button => {
        button.addEventListener('click', (e) => {
            const tarefasContainer = e.target.closest('.coluna').querySelector('.tarefas');
            
            document.querySelectorAll('.tarefa-input').forEach(input => input.remove());
            
            renderTasks();

            const newForm = createFormElement();
            newForm.dataset.status = tarefasContainer.dataset.status; 
            tarefasContainer.prepend(newForm);
            newForm.querySelector('.task-title').focus();
        });
    });

    function startEditTask(id, status) {
        const taskToEdit = tasks[status].find(t => t.id === id);
        if (!taskToEdit) return;

        document.querySelectorAll('.tarefa-input').forEach(input => input.remove());
        const taskElement = document.querySelector(`.tarefa[data-id="${id}"]`);
        if (taskElement) taskElement.remove();

        const tarefasContainer = columns[status];
        const editForm = createFormElement(taskToEdit);
        tarefasContainer.prepend(editForm);
    }

    function addNewTask(status, title, description, priority, dueDate) {
        const newTask = {
            id: Date.now().toString(),
            title,
            description,
            priority,
            dueDate,
            status
        };
        tasks[status].push(newTask);
        saveTasks();
        renderTasks();
    }

    function editTask(id, status, title, description, priority, dueDate) {
        const taskIndex = tasks[status].findIndex(t => t.id === id);
        if (taskIndex !== -1) {
            tasks[status][taskIndex] = { ...tasks[status][taskIndex], title, description, priority, dueDate };
            saveTasks();
            renderTasks();
        }
    }

    function deleteTask(id, status) {
        if (confirm('Tem certeza que deseja excluir esta tarefa?')) {
            tasks[status] = tasks[status].filter(task => task.id !== id);
            saveTasks();
            renderTasks();
        }
    }


    function moveTaskToNextStatus(taskId, currentStatus) {
        const nextStatus = NEXT_STATUS[currentStatus];

        if (!nextStatus) {
            console.log("Esta tarefa já está no status final.");
            return;
        }

        const taskIndex = tasks[currentStatus].findIndex(t => t.id === taskId);
        
        if (taskIndex !== -1) {
            const [taskToMove] = tasks[currentStatus].splice(taskIndex, 1);
            
            taskToMove.status = nextStatus;
            tasks[nextStatus].push(taskToMove);
            
            saveTasks();
            renderTasks(); 
        }
    }

    Object.keys(columns).forEach(key => columns[key].dataset.status = key);
    
    renderTasks();
});