// app.js - Core application logic and data management

const app = {
    currentView: 'landing',

    init() {
        // Handle initial routing based on hash
        const hash = window.location.hash.replace('#', '');
        if (['admin', 'patient'].includes(hash)) {
            this.navigateTo(hash);
        } else {
            this.navigateTo('landing');
        }
    },

    navigateTo(viewId) {
        document.querySelectorAll('.view').forEach(view => {
            view.classList.remove('active');
            view.classList.add('hidden');
        });

        const targetView = document.getElementById(`${viewId}-view`);
        if (targetView) {
            targetView.classList.remove('hidden');
            targetView.classList.add('active');
            this.currentView = viewId;
            window.location.hash = viewId;

            if (viewId === 'admin' && window.admin) {
                admin.init();
            } else if (viewId === 'patient' && window.patient) {
                patient.init();
            }
        }
    },

    formatWaitTime(minutes) {
        if (minutes <= 0) return "0 min";
        if (minutes < 60) return `${minutes} min`;
        const hours = Math.floor(minutes / 60);
        const mins = minutes % 60;
        return mins > 0 ? `${hours} hr ${mins} min` : `${hours} hr`;
    },

    // --- Local Storage Data Management ---
    getStorageKey() {
        return 'hospital_queue_data';
    },

    loadData() {
        const json = localStorage.getItem(this.getStorageKey());
        if (json) {
            return JSON.parse(json);
        }
        // Default clean state
        return {
            departments: {
                general: { currentToken: 0, avgServiceTime: 10, tokens: {} },
                op: { currentToken: 0, avgServiceTime: 10, tokens: {} },
                pharmacy: { currentToken: 0, avgServiceTime: 10, tokens: {} },
                lab: { currentToken: 0, avgServiceTime: 10, tokens: {} }
            }
        };
    },

    saveData(data) {
        localStorage.setItem(this.getStorageKey(), JSON.stringify(data));
    }
};
