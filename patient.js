// patient.js - Patient View Logic using LocalStorage

const patient = {
    currentDept: 'general',
    queueData: null,
    refreshInterval: null,

    init() {
        this.changeDepartment();
        const savedToken = localStorage.getItem(`patientToken_${this.currentDept}`);
        if (savedToken) {
            document.getElementById('patient-token-input').value = savedToken;
        }

        // Start auto-refresh polling local storage to catch admin updates
        if (this.refreshInterval) clearInterval(this.refreshInterval);
        this.refreshInterval = setInterval(() => {
            if (app.currentView === 'patient') {
                this.updateQueue();
            }
        }, 2000);
    },

    changeDepartment() {
        this.currentDept = document.getElementById('patient-dept-select').value;
        const savedToken = localStorage.getItem(`patientToken_${this.currentDept}`);
        document.getElementById('patient-token-input').value = savedToken || '';
        this.updateQueue();
    },

    updateQueue() {
        const fullData = app.loadData();
        if (fullData.departments && fullData.departments[this.currentDept]) {
            this.queueData = fullData.departments[this.currentDept];
        } else {
            this.queueData = { currentToken: 0, avgServiceTime: 10, tokens: {} };
        }
        this.updateUI();
    },

    updateUI() {
        if (!this.queueData) return;

        // Update main currently serving
        document.getElementById('patient-now-serving').textContent =
            this.queueData.currentToken > 0 ? `#${this.queueData.currentToken}` : '-';

        // Render queue grid
        const grid = document.getElementById('patient-queue-grid');
        grid.innerHTML = '';

        const tokens = Object.values(this.queueData.tokens).sort((a, b) => a.number - b.number);

        if (tokens.length === 0) {
            grid.innerHTML = '<div class="empty-state" style="grid-column: 1/-1;">No patients in queue</div>';
        } else {
            tokens.forEach(token => {
                let statusClass = 'waiting';
                if (token.number < this.queueData.currentToken || token.status === 'completed') {
                    statusClass = 'completed';
                } else if (token.number === this.queueData.currentToken) {
                    statusClass = 'serving';
                }

                const div = document.createElement('div');
                div.className = `queue-token-card ${statusClass}`;
                div.innerHTML = `
                    <div style="font-size: 1.25rem; font-weight: bold;">#${token.number}</div>
                    <div style="font-size: 0.75rem; color: var(--text-muted); text-transform: uppercase;">
                        ${statusClass === 'serving' ? 'Serving' : (statusClass === 'completed' ? 'Done' : 'Waiting')}
                    </div>
                `;
                grid.appendChild(div);
            });
        }

        // Update personalized info
        this.updatePersonalizedInfo();
    },

    updatePersonalizedInfo() {
        const tokenInput = document.getElementById('patient-token-input').value;
        const panel = document.getElementById('personalized-info-panel');
        const msgDiv = document.getElementById('patient-status-msg');

        if (!tokenInput || tokenInput.trim() === '') {
            panel.classList.add('hidden');
            return;
        }

        localStorage.setItem(`patientToken_${this.currentDept}`, tokenInput);
        const myToken = parseInt(tokenInput, 10);
        const tokens = Object.values(this.queueData.tokens);
        const tokenExists = tokens.some(t => t.number === myToken);

        panel.classList.remove('hidden');

        if (!tokenExists && myToken > this.queueData.currentToken && tokens.length > 0 && myToken > Math.max(...tokens.map(t => t.number))) {
            msgDiv.textContent = "Token not found in system.";
            msgDiv.style.background = "#fff5f5";
            msgDiv.style.color = "#c53030";
            document.getElementById('patient-people-ahead').textContent = '-';
            document.getElementById('patient-est-wait').textContent = '-';
            return;
        }

        if (myToken < this.queueData.currentToken) {
            document.getElementById('patient-people-ahead').textContent = '0';
            document.getElementById('patient-est-wait').textContent = '0 min';
            msgDiv.textContent = "Your turn has passed. Please contact the admin.";
            msgDiv.style.background = "#edf2f7";
            msgDiv.style.color = "#718096";
        } else if (myToken === this.queueData.currentToken) {
            document.getElementById('patient-people-ahead').textContent = '0';
            document.getElementById('patient-est-wait').textContent = '0 min';
            msgDiv.textContent = "It's your turn! Please proceed.";
            msgDiv.style.background = "#f0fff4";
            msgDiv.style.color = "#2f855a";
        } else {
            let peopleAhead = 0;
            if (this.queueData.currentToken === 0) {
                peopleAhead = tokens.filter(t => t.number < myToken && t.status !== 'completed').length;
            } else {
                const activeWaiting = tokens.filter(t => t.number >= this.queueData.currentToken && t.number < myToken && t.status !== 'completed').length;
                peopleAhead = activeWaiting > 0 ? activeWaiting : (myToken - this.queueData.currentToken);
            }
            if (peopleAhead < 0) peopleAhead = 0;

            const waitTimeMins = peopleAhead * (this.queueData.avgServiceTime || 10);

            document.getElementById('patient-people-ahead').textContent = peopleAhead;
            document.getElementById('patient-est-wait').textContent = app.formatWaitTime(waitTimeMins);
            msgDiv.textContent = "Please wait for your turn.";
            msgDiv.style.background = "#ebf8ff";
            msgDiv.style.color = "#2b6cb0";
        }
    }
};
