/* ========================================
   TASKFLOW AI - SCRIPT JAVASCRIPT AVANCÉ
   Gestion complète avec recherche, catégories, & statistiques
   ======================================== */

// ========================================
// 1. INITIALISATION ET STATE
// ========================================

/**
 * Objet principal contenant l'état de l'application
 * @type {Object}
 */
const AppState = {
    tasks: [],
    filter: 'tous',
    categoryFilter: 'tous',
    searchQuery: '',
};

/**
 * Sélecteurs DOM
 * @type {Object}
 */
const DOM = {
    // Formulaire
    taskForm: document.getElementById('taskForm'),
    taskInput: document.getElementById('taskInput'),
    prioritySelect: document.getElementById('prioritySelect'),
    categorySelect: document.getElementById('categorySelect'),
    taskDate: document.getElementById('taskDate'),
    
    // Recherche
    searchInput: document.getElementById('searchInput'),
    
    // Filtres
    filterRadios: document.querySelectorAll('input[name="filter"]'),
    categoryFilterRadios: document.querySelectorAll('input[name="categoryFilter"]'),
    
    // Affichage
    tasksList: document.getElementById('tasksList'),
    emptyMessage: document.getElementById('emptyMessage'),
    
    // Progression
    progressBar: document.getElementById('progressBar'),
    progressText: document.getElementById('progressText'),
    tasksCount: document.getElementById('tasksCount'),
    
    // Statistics
    totalTasks: document.getElementById('totalTasks'),
    completedTasks: document.getElementById('completedTasks'),
    activeTasks: document.getElementById('activeTasks'),
    
    // Footer
    currentYear: document.getElementById('currentYear'),
};

// ========================================
// 2. CLASSE TASK (Modèle amélioré)
// ========================================

/**
 * Classe représentant une tâche
 */
class Task {
    constructor(text, priority = 'Normal', category = 'personal', date = '', id = null) {
        this.id = id || Date.now() + Math.random();
        this.text = text;
        this.priority = priority;
        this.category = category;
        this.date = date;
        this.completed = false;
        this.createdAt = new Date().toISOString();
    }

    /**
     * Vérifie si la tâche est en retard
     * @returns {Boolean}
     */
    isOverdue() {
        if (!this.date || this.completed) return false;
        return new Date(this.date) < new Date();
    }

    /**
     * Bascule l'état de complétude
     */
    toggleCompleted() {
        this.completed = !this.completed;
    }
}

// ========================================
// 3. GESTIONNAIRE DU STOCKAGE
// ========================================

/**
 * Classe pour gérer le localStorage
 */
class StorageManager {
    static STORAGE_KEY = 'taskflow_ai_tasks';

    /**
     * Charge les tâches depuis le localStorage
     * @returns {Array}
     */
    static loadTasks() {
        try {
            const data = localStorage.getItem(this.STORAGE_KEY);
            if (!data) return [];
            
            const tasks = JSON.parse(data);
            // Reconvertir en objets Task
            return tasks.map(t => {
                const task = new Task(t.text, t.priority, t.category, t.date, t.id);
                task.completed = t.completed;
                task.createdAt = t.createdAt;
                return task;
            });
        } catch (error) {
            console.error('Erreur localStorage:', error);
            return [];
        }
    }

    /**
     * Sauvegarde les tâches
     * @param {Array} tasks
     */
    static saveTasks(tasks) {
        try {
            localStorage.setItem(this.STORAGE_KEY, JSON.stringify(tasks));
        } catch (error) {
            console.error('Erreur sauvegarde localStorage:', error);
        }
    }
}

// ========================================
// 4. GESTIONNAIRE DES TÂCHES
// ========================================

/**
 * Classe pour gérer les opérations sur les tâches
 */
class TaskManager {
    /**
     * Ajoute une nouvelle tâche
     * @param {string} text
     * @param {string} priority
     * @param {string} category
     * @param {string} date
     * @returns {Task|null}
     */
    static addTask(text, priority, category, date) {
        if (!text || text.trim() === '') {
            this.notify('Veuillez entrer une tâche', 'warning');
            return null;
        }

        const task = new Task(text.trim(), priority, category, date);
        AppState.tasks.unshift(task);
        StorageManager.saveTasks(AppState.tasks);
        this.notify('✅ Tâche ajoutée!', 'success');
        return task;
    }

    /**
     * Supprime une tâche
     * @param {number} taskId
     */
    static deleteTask(taskId) {
        AppState.tasks = AppState.tasks.filter(task => task.id !== taskId);
        StorageManager.saveTasks(AppState.tasks);
        this.notify('❌ Tâche supprimée', 'info');
    }

    /**
     * Marque une tâche comme complétée
     * @param {number} taskId
     */
    static toggleTaskCompleted(taskId) {
        const task = AppState.tasks.find(t => t.id === taskId);
        if (task) {
            task.toggleCompleted();
            StorageManager.saveTasks(AppState.tasks);
            this.notify(task.completed ? '🎉 Tâche complétée!' : '⏮️ Marquée en cours', 'success');
        }
    }

    /**
     * Filtre et trie les tâches
     * @returns {Array}
     */
    static getFilteredTasks() {
        let filtered = AppState.tasks;

        // Filtre statut
        switch (AppState.filter) {
            case 'enCours':
                filtered = filtered.filter(task => !task.completed);
                break;
            case 'terminees':
                filtered = filtered.filter(task => task.completed);
                break;
        }

        // Filtre catégorie
        if (AppState.categoryFilter !== 'tous') {
            filtered = filtered.filter(task => task.category === AppState.categoryFilter);
        }

        // Filtre recherche
        if (AppState.searchQuery.trim()) {
            const query = AppState.searchQuery.toLowerCase();
            filtered = filtered.filter(task => 
                task.text.toLowerCase().includes(query)
            );
        }

        // Tri : en retard d'abord, puis par priorité
        return filtered.sort((a, b) => {
            if (a.isOverdue() && !b.isOverdue()) return -1;
            if (!a.isOverdue() && b.isOverdue()) return 1;
            
            const priorityOrder = { 'Urgent': 0, 'Normal': 1, 'Faible': 2 };
            return priorityOrder[a.priority] - priorityOrder[b.priority];
        });
    }

    /**
     * Calcule les statistiques
     * @returns {Object}
     */
    static getStats() {
        const total = AppState.tasks.length;
        const completed = AppState.tasks.filter(task => task.completed).length;
        const active = total - completed;
        
        return { total, completed, active };
    }

    /**
     * Affiche une notification
     * @param {string} message
     * @param {string} type
     */
    static notify(message, type = 'info') {
        console.log(`[${type.toUpperCase()}] ${message}`);
    }
}

// ========================================
// 5. RENDU DE L'INTERFACE
// ========================================

/**
 * Classe pour gérer le rendu
 */
class UIRenderer {
    /**
     * Rend la liste complète des tâches
     */
    static renderTasks() {
        const filtered = TaskManager.getFilteredTasks();
        DOM.tasksList.innerHTML = '';

        if (filtered.length === 0) {
            DOM.emptyMessage.style.display = 'block';
            DOM.tasksCount.textContent = '0';
            return;
        }

        DOM.emptyMessage.style.display = 'none';
        DOM.tasksCount.textContent = filtered.length;

        filtered.forEach(task => {
            const element = this.createTaskElement(task);
            DOM.tasksList.appendChild(element);
        });
    }

    /**
     * Crée un élément DOM pour une tâche
     * @param {Task} task
     * @returns {HTMLElement}
     */
    static createTaskElement(task) {
        const item = document.createElement('div');
        const isOverdue = task.isOverdue();
        
        item.className = `task-item ${task.completed ? 'completed' : ''} ${isOverdue ? 'task-overdue' : ''}`;
        item.dataset.taskId = task.id;

        const categoryLabel = this.getCategoryLabel(task.category);
        const dateDisplay = task.date ? this.formatDate(task.date) : 'Pas de date';
        const overdueIcon = isOverdue && !task.completed ? '<i class="fas fa-exclamation-circle text-danger"></i> ' : '';

        item.innerHTML = `
            <div class="task-content">
                <p class="task-text">${this.escapeHtml(task.text)}</p>
                <div class="task-meta">
                    <span class="badge-${task.priority.toLowerCase()}">${task.priority}</span>
                    <span class="badge-category ${task.category}">${categoryLabel}</span>
                    <div class="task-date">
                        ${overdueIcon}<i class="fas fa-calendar-alt"></i> ${dateDisplay}
                    </div>
                </div>
            </div>
            <div class="task-actions">
                <button class="btn-task btn-task-complete" data-action="complete" title="Terminer">
                    <i class="fas fa-${task.completed ? 'undo' : 'check'}"></i>
                </button>
                <button class="btn-task btn-task-delete" data-action="delete" title="Supprimer">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `;

        this.attachTaskEvents(item, task.id);
        return item;
    }

    /**
     * Récupère le label de catégorie
     * @param {string} category
     * @returns {string}
     */
    static getCategoryLabel(category) {
        const labels = {
            'work': 'Travail',
            'personal': 'Personnel',
            'studies': 'Études'
        };
        return labels[category] || category;
    }

    /**
     * Formate une date
     * @param {string} dateString
     * @returns {string}
     */
    static formatDate(dateString) {
        if (!dateString) return 'Pas de date';
        const date = new Date(dateString + 'T00:00:00');
        const options = { year: 'numeric', month: 'short', day: 'numeric' };
        return new Intl.DateTimeFormat('fr-FR', options).format(date);
    }

    /**
     * Échappe les caractères HTML
     * @param {string} text
     * @returns {string}
     */
    static escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    /**
     * Attache les événements aux boutons de tâche
     * @param {HTMLElement} item
     * @param {number} taskId
     */
    static attachTaskEvents(item, taskId) {
        const completeBtn = item.querySelector('[data-action="complete"]');
        const deleteBtn = item.querySelector('[data-action="delete"]');

        completeBtn.addEventListener('click', (e) => {
            e.preventDefault();
            TaskManager.toggleTaskCompleted(taskId);
            this.updateUI();
        });

        deleteBtn.addEventListener('click', (e) => {
            e.preventDefault();
            item.classList.add('deleting');
            setTimeout(() => {
                TaskManager.deleteTask(taskId);
                this.updateUI();
            }, 300);
        });
    }

    /**
     * Met à jour les statistiques
     */
    static updateStats() {
        const stats = TaskManager.getStats();
        DOM.totalTasks.textContent = stats.total;
        DOM.completedTasks.textContent = stats.completed;
        DOM.activeTasks.textContent = stats.active;
    }

    /**
     * Met à jour la barre de progression
     */
    static updateProgress() {
        const stats = TaskManager.getStats();
        const { completed, total } = stats;
        const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);

        DOM.progressBar.style.width = percentage + '%';
        DOM.progressText.textContent = `${completed}/${total}`;
    }

    /**
     * Met à jour toute l'interface
     */
    static updateUI() {
        this.renderTasks();
        this.updateProgress();
        this.updateStats();
    }
}

// ========================================
// 6. GESTION DES ÉVÉNEMENTS
// ========================================

/**
 * Classe pour gérer les événements
 */
class EventManager {
    /**
     * Initialise tous les événements
     */
    static init() {
        // Formulaire
        DOM.taskForm.addEventListener('submit', (e) => this.handleSubmit(e));

        // Filtres statut
        DOM.filterRadios.forEach(radio => {
            radio.addEventListener('change', (e) => this.handleFilterChange(e));
        });

        // Filtres catégorie
        DOM.categoryFilterRadios.forEach(radio => {
            radio.addEventListener('change', (e) => this.handleCategoryFilterChange(e));
        });

        // Recherche
        DOM.searchInput.addEventListener('input', (e) => this.handleSearch(e));

        // Clavier
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') DOM.taskInput.focus();
        });
    }

    /**
     * Gère la soumission du formulaire
     * @param {Event} e
     */
    static handleSubmit(e) {
        e.preventDefault();

        const text = DOM.taskInput.value;
        const priority = DOM.prioritySelect.value;
        const category = DOM.categorySelect.value;
        const date = DOM.taskDate.value;

        if (TaskManager.addTask(text, priority, category, date)) {
            DOM.taskForm.reset();
            DOM.taskInput.focus();
            UIRenderer.updateUI();
        }
    }

    /**
     * Gère le changement de filtre statut
     * @param {Event} e
     */
    static handleFilterChange(e) {
        AppState.filter = e.target.value;
        UIRenderer.updateUI();
    }

    /**
     * Gère le changement de filtre catégorie
     * @param {Event} e
     */
    static handleCategoryFilterChange(e) {
        AppState.categoryFilter = e.target.value;
        UIRenderer.updateUI();
    }

    /**
     * Gère la recherche
     * @param {Event} e
     */
    static handleSearch(e) {
        AppState.searchQuery = e.target.value;
        
        const filtered = TaskManager.getFilteredTasks();
        if (AppState.searchQuery && filtered.length === 0) {
            DOM.searchInput.classList.add('no-results');
            setTimeout(() => DOM.searchInput.classList.remove('no-results'), 400);
        }

        UIRenderer.updateUI();
    }
}

// ========================================
// 7. APPLICATION
// ========================================

/**
 * Classe principale
 */
class App {
    static init() {
        console.log('🚀 TaskFlow AI initialisation...');

        // Charger les données
        AppState.tasks = StorageManager.loadTasks();

        // Initialiser les événements
        EventManager.init();

        // Rendre l'interface
        UIRenderer.updateUI();

        // Footer
        DOM.currentYear.textContent = new Date().getFullYear();

        console.log(`✅ TaskFlow AI prêt! (${AppState.tasks.length} tâches)`);
    }
}

// ========================================
// 8. LANCEMENT
// ========================================

document.addEventListener('DOMContentLoaded', () => App.init());

if (document.readyState !== 'loading') {
    App.init();
}
