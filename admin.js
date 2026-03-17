// admin.js - Admin Panel Logic using LocalStorage

const admin = {
    currentDept: 'general',
    queueData: null,

    init() {
        this.changeDepartment();
    },

    changeDepartment() {
        this.currentDept = document.getElementById('admin-dept-select').value;
        this.updateQueue();
    },

    updateQueue() {
        const fullData = app.loadData();
        if (!fullData.departments[this.currentDept]) {
            fullData.departments[this.currentDept] = { currentToken: 0, avgServiceTime: 10, tokens: {} };
            app.saveData(fullData);
        }
        this.queueData = fullData.departments[this.currentDept];
        this.updateUI();
    },

    saveCurrentDept() {
        const fullData = app.loadData();
        fullData.departments[this.currentDept] = this.queueData;
        app.saveData(fullData);
        this.updateQueue(); // Refresh UI
    },

    updateUI() {
        document.getElementById('admin-service-time').value = this.queueData.avgServiceTime;
        document.getElementById('admin-now-serving').textContent = this.queueData.currentToken > 0 ? this.queueData.currentToken : '-';

        const tbody = document.getElementById('admin-queue-list');
        tbody.innerHTML = '';

        const tokens = Object.values(this.queueData.tokens).sort((a, b) => a.number - b.number);

        // Calculate total waiting
        const waitingCount = tokens.filter(t => t.status === 'waiting' || t.number > this.queueData.currentToken).length;
        document.getElementById('admin-total-waiting').textContent = waitingCount;

        if (tokens.length === 0) {
            tbody.innerHTML = '<tr><td colspan="3" class="empty-state">No patients in queue</td></tr>';
            return;
        }

        tokens.forEach(token => {
            let status = 'waiting';
            let statusClass = 'status-waiting';
            let statusLabel = 'Waiting';

            if (token.number < this.queueData.currentToken || token.status === 'completed') {
                status = 'completed';
                statusClass = 'status-completed';
                statusLabel = 'Completed';
            } else if (token.number === this.queueData.currentToken) {
                status = 'serving';
                statusClass = 'status-serving';
                statusLabel = 'Now Serving';
            }

            // Sync computed status back to object if needed for consistency
            if (token.status !== status) {
                token.status = status;
                // We won't save here to avoid infinite loops, but it's fine for presentation
            }

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>#${token.number}</strong></td>
                <td><span class="status-badge ${statusClass}">${statusLabel}</span></td>
                <td>
                    ${status === 'waiting' ? `<button class="btn-action" onclick="admin.setNowServing(${token.number})">Serve Next</button>` : ''}
                    ${status === 'serving' ? `<button class="btn-action complete" onclick="admin.markCompleted('${token.id}')">Complete</button>` : ''}
                    <button class="btn-action delete" onclick="admin.deleteToken('${token.id}')">Delete</button>
                </td>
            `;
            tbody.appendChild(tr);
        });
    },

    addPatient() {
        this.updateQueue(); // Ensure we have latest data before modifying
        const tokens = Object.values(this.queueData.tokens);
        let nextNumber = 1;
        if (tokens.length > 0) {
            nextNumber = Math.max(...tokens.map(t => t.number)) + 1;
        }

        const id = 'token_' + Date.now();
        const newToken = {
            id: id,
            number: nextNumber,
            status: 'waiting',
            timestamp: Date.now()
        };

        this.queueData.tokens[id] = newToken;

        if (this.queueData.currentToken === 0) {
            this.queueData.currentToken = nextNumber;
            newToken.status = 'serving';
        }

        this.saveCurrentDept();
    },

    setNowServing(number) {
        this.updateQueue();
        this.queueData.currentToken = number;
        Object.values(this.queueData.tokens).forEach(t => {
            if (t.number === number) t.status = 'serving';
            else if (t.number < number) t.status = 'completed';
        });
        this.saveCurrentDept();
    },

    markCompleted(id) {
        this.updateQueue();
        if (this.queueData.tokens[id]) {
            this.queueData.tokens[id].status = 'completed';
            this.saveCurrentDept();
        }
    },

    deleteToken(id) {
        if (confirm("Are you sure you want to delete this token?")) {
            this.updateQueue();
            delete this.queueData.tokens[id];
            this.saveCurrentDept();
        }
    },

    updateServiceTime() {
        const time = parseInt(document.getElementById('admin-service-time').value, 10);
        if (isNaN(time) || time < 1) {
            alert('Please enter a valid time in minutes.');
            return;
        }
        this.updateQueue();
        this.queueData.avgServiceTime = time;
        this.saveCurrentDept();
        alert('Average service time updated.');
    },

    resetQueue() {
        if (confirm("WARNING: This will delete all current queue data for this department. Proceed?")) {
            this.updateQueue();
            const time = this.queueData.avgServiceTime;
            this.queueData = {
                currentToken: 0,
                avgServiceTime: time,
                tokens: {}
            };
            this.saveCurrentDept();
        }
    }
};
