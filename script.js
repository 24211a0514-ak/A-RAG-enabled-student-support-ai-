document.addEventListener('DOMContentLoaded', () => {

    // --- VIEW NAVIGATION ---
    const views = document.querySelectorAll('.view');
    
    function showView(viewId) {
        views.forEach(v => {
            v.classList.remove('active-view');
            v.classList.add('hidden-view');
        });
        const target = document.getElementById(viewId);
        if (target) {
            target.classList.remove('hidden-view');
            target.classList.add('active-view');
        }
    }

    // Home view actions
    document.getElementById('get-started-btn').addEventListener('click', () => {
        showView('login-view');
    });

    document.getElementById('back-to-home').addEventListener('click', () => {
        showView('home-view');
        // Reset form completely
        document.getElementById('login-form').reset();
        document.getElementById('login-error').classList.add('hidden-element');
    });

    // --- LOGIN LOGIC ---
    let currentRole = 'student'; // 'student' or 'admin'
    const toggleStudentBtn = document.getElementById('toggle-student');
    const toggleAdminBtn = document.getElementById('toggle-admin');
    const usernameGroup = document.getElementById('username-group');
    const passwordGroup = document.getElementById('password-group');
    const usernameInput = document.getElementById('username');
    const passwordInput = document.getElementById('password');
    const loginError = document.getElementById('login-error');
    const loginForm = document.getElementById('login-form');

    toggleStudentBtn.addEventListener('click', () => {
        currentRole = 'student';
        toggleStudentBtn.classList.add('active-toggle');
        toggleAdminBtn.classList.remove('active-toggle');
        usernameGroup.classList.add('hidden-element');
        passwordGroup.classList.add('hidden-element');
        usernameInput.removeAttribute('required');
        passwordInput.removeAttribute('required');
        loginError.classList.add('hidden-element');
    });

    toggleAdminBtn.addEventListener('click', () => {
        currentRole = 'admin';
        toggleAdminBtn.classList.add('active-toggle');
        toggleStudentBtn.classList.remove('active-toggle');
        usernameGroup.classList.add('hidden-element');
        passwordGroup.classList.remove('hidden-element');
        usernameInput.removeAttribute('required');
        passwordInput.setAttribute('required', 'true');
        loginError.classList.add('hidden-element');
    });

    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();
        
        loginError.classList.add('hidden-element');
        
        const pwd = passwordInput.value;

        if (currentRole === 'student') {
            // No strict validation required
            showView('student-view');
            if (typeof fetchAndRenderStudentData === 'function') {
                fetchAndRenderStudentData();
            }
        } else {
            // Admin role
            if (pwd === 'admin123') {
                showView('admin-view');
                if (typeof fetchAndRenderAdminData === 'function') {
                    fetchAndRenderAdminData();
                }
            } else {
                loginError.classList.remove('hidden-element');
            }
        }
        
        loginForm.reset();
    });

    // Logout logic
    document.getElementById('student-logout').addEventListener('click', () => showView('home-view'));
    document.getElementById('admin-logout').addEventListener('click', () => showView('home-view'));

    // --- DASHBOARD NAVIGATION (Student & Admin) ---
    const navItems = document.querySelectorAll('.nav-item[data-target]');
    const allSections = document.querySelectorAll('.dashboard-section, .admin-section');

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            // Remove active from nav items in the same sidebar
            const parentSidebar = item.closest('.sidebar');
            if (parentSidebar) {
                parentSidebar.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active-nav'));
            } else {
                navItems.forEach(nav => nav.classList.remove('active-nav'));
            }
            item.classList.add('active-nav');

            // Hide all sections
            allSections.forEach(section => {
                section.classList.add('hidden-section');
                section.classList.remove('active-section');
            });

            // Show target section
            const targetId = item.getAttribute('data-target');
            const targetSection = document.getElementById(targetId);
            if (targetSection) {
                targetSection.classList.remove('hidden-section');
                targetSection.classList.add('active-section');
            }
        });
    });

    // --- CHAT API LOGIC ---
    const chatForm = document.getElementById('chat-form');
    const chatInput = document.getElementById('chat-input');
    const chatMessages = document.getElementById('chat-messages');
    const departmentSelect = document.getElementById('department-select');
    const yearSelect = document.getElementById('year-select');

    function appendMessage(text, isUser = false) {
        const msgWrapper = document.createElement('div');
        msgWrapper.className = `message ${isUser ? 'user-message' : 'bot-message'}`;
        
        const bubble = document.createElement('div');
        bubble.className = 'msg-bubble';
        bubble.textContent = text;
        
        msgWrapper.appendChild(bubble);
        chatMessages.appendChild(msgWrapper);
        chatMessages.scrollTop = chatMessages.scrollHeight; // Auto-scroll
    }

    chatForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const text = chatInput.value.trim();
        if (!text) return;

        // Display User Message
        appendMessage(text, true);
        chatInput.value = '';

        const payload = {
            question: text,
            department: departmentSelect.value,
            year: yearSelect.value
        };

        // Call backend API
        try {
            const response = await fetch('http://127.0.0.1:8000/query', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const data = await response.json();
            
            // Assume the response JSON has an 'answer' field or 'response' field
            // Update this based on the exact structure of your RAG backend response
            const botResponse = data.answer || data.response || "Sorry, I couldn't process the response properly.";
            
            console.log("API Response (chat):", data);
            appendMessage(botResponse, false);

        } catch (error) {
            console.error('API Error (Server not running or invalid response):', error);
            appendMessage('Error: Unable to connect to the backend API. Make sure the server is running on http://127.0.0.1:8000', false);
        }
    });

    // --- ADMIN DATA UPLOAD LOGIC ---
    async function submitAdminForm(payload) {
        try {
            console.log("Button click: Submitting payload to backend:", payload);
            const response = await fetch('http://127.0.0.1:8000/add-data', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            
            if(!response.ok) {
                throw new Error("Invalid response from server: " + response.statusText);
            }
            
            const result = await response.json();
            console.log("API Response (/add-data):", result);
            
            if(result.status === 'success') {
                alert('Data added successfully!');
                fetchAndRenderStudentData();
                if (typeof fetchAndRenderAdminData === 'function') {
                    fetchAndRenderAdminData();
                }
            } else {
                alert('Failed to add data: ' + result.message);
                console.error("API error response:", result);
            }
        } catch(err) {
            console.error('Submission error (Server not running or invalid response):', err);
            alert('Error: Server is not running or unreachable. Please start the backend on http://127.0.0.1:8000');
        }
    }

    window.deleteAdminItem = async function(category, identifier) {
        if(!confirm("Are you sure you want to delete this document? This cannot be undone.")) return;
        
        try {
            console.log(`Deleting ${identifier} from ${category}`);
            const response = await fetch('http://127.0.0.1:8000/api/admin/data', {
                method: 'DELETE',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ category, identifier })
            });

            const result = await response.json();
            if(result.status === 'success') {
                if (typeof fetchAndRenderAdminData === 'function') fetchAndRenderAdminData();
                if (typeof fetchAndRenderStudentData === 'function') fetchAndRenderStudentData();
            } else {
                alert('Failed to delete item: ' + result.message);
            }
        } catch(err) {
            alert('Error deleting item: ' + err.message);
        }
    };

    const docForm = document.getElementById('form-manage-documents');
    if(docForm) {
        docForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            console.log("Button click: Add Document");
            
            const fileInput = document.getElementById('doc-file');
            if (fileInput && fileInput.files.length > 0) {
                const formData = new FormData();
                formData.append("documents", fileInput.files[0]);
                const descInput = document.getElementById('doc-desc');
                if (descInput && descInput.value.trim()) {
                    formData.append("descriptions", descInput.value);
                }
                
                try {
                    const response = await fetch('http://127.0.0.1:8000/api/upload', {
                        method: 'POST',
                        body: formData
                    });
                    const result = await response.json();
                    if(result.status === 'success') {
                        alert('Document uploaded successfully!');
                        fetchAndRenderStudentData();
                        if (typeof fetchAndRenderAdminData === 'function') fetchAndRenderAdminData();
                    } else {
                        alert('Upload failed: ' + result.message);
                    }
                } catch(err) {
                    alert('Error: Server is not running or unreachable.');
                }
            } else {
                // Fallback to text payload if no file
                const payload = {
                    category: 'knowledge',
                    sub_category: document.getElementById('doc-category').value,
                    title: document.getElementById('doc-name').value
                };
                submitAdminForm(payload);
            }
            docForm.reset();
        });
    }

    const eventForm = document.getElementById('form-manage-events');
    if(eventForm) {
        eventForm.addEventListener('submit', (e) => {
            e.preventDefault();
            console.log("Button click: Add Event");
            const payload = {
                category: 'events',
                title: document.getElementById('event-title').value,
                date: document.getElementById('event-date').value,
                time: document.getElementById('event-time').value
            };
            submitAdminForm(payload);
            eventForm.reset();
        });
    }

    const clubForm = document.getElementById('form-manage-clubs');
    if (clubForm) {
        clubForm.addEventListener('submit', (e) => {
            e.preventDefault();
            console.log("Button click: Add Club");
            const payload = {
                category: 'clubs',
                title: document.getElementById('club-title').value,
                desc: document.getElementById('club-desc').value,
                coordinator: document.getElementById('club-coordinator').value,
                department: document.getElementById('club-dept').value,
                mobile: document.getElementById('club-mobile').value
            };
            submitAdminForm(payload);
            clubForm.reset();
        });
    }

    const hackForm = document.getElementById('form-manage-hackathons');
    if (hackForm) {
        hackForm.addEventListener('submit', (e) => {
            e.preventDefault();
            console.log("Button click: Add Hackathon");
            const payload = {
                category: 'hackathons',
                title: document.getElementById('hack-title').value,
                date: document.getElementById('hack-date').value,
                college: document.getElementById('hack-college').value,
                department: document.getElementById('hack-dept').value
            };
            submitAdminForm(payload);
            hackForm.reset();
        });
    }

    const annForm = document.getElementById('form-manage-announcements');
    if(annForm) {
        annForm.addEventListener('submit', (e) => {
            e.preventDefault();
            console.log("Button click: Add Announcement");
            const payload = {
                category: 'announcements',
                title: document.getElementById('ann-title').value,
                content: document.getElementById('ann-desc').value,
                ann_category: document.getElementById('ann-cat').value,
                date: document.getElementById('ann-date').value
            };
            submitAdminForm(payload);
            annForm.reset();
        });
    }

    const remForm = document.getElementById('form-manage-reminders');
    if(remForm) {
        remForm.addEventListener('submit', (e) => {
            e.preventDefault();
            console.log("Button click: Add Reminder");
            const payload = {
                category: 'reminders',
                title: document.getElementById('rem-task').value,
                date: document.getElementById('rem-date').value,
                status: document.getElementById('rem-status').value
            };
            submitAdminForm(payload);
            remForm.reset();
        });
    }

    // --- STUDENT FETCH LOGIC ---
    window.fetchAndRenderStudentData = async function() {
        console.log("Fetching student data...");
        try {
            const response = await fetch('http://127.0.0.1:8000/get-data');
            
            if(!response.ok) {
                throw new Error("Invalid response from server: " + response.statusText);
            }
            
            const data = await response.json();
            console.log("API Response (Student GET /get-data):", data);
            
            renderAnnouncements(data.announcements || []);
            renderReminders(data.reminders || []);
            renderEvents(data.events || []);
            renderHackathons(data.hackathons || []);
            renderClubs(data.clubs || []);
            renderStudentDocuments((data.knowledge || []).concat(data.documents || []));
        } catch(err) {
            console.error('Fetch error (Server not running or invalid response):', err);
        }
    };

    function renderHackathons(items) {
        const list = document.querySelector('#hackathons');
        if(!list) return;
        let content = '<h2>Upcoming Hackathons</h2>';
        if(items.length === 0) {
            content += '<p>No hackathons currently available.</p>';
        } else {
            items.forEach(item => {
                let details = [];
                if (item.date) details.push(`Date: ${item.date}`);
                if (item.college) details.push(`College: ${item.college}`);
                if (item.department) details.push(`Dept: ${item.department}`);
                let detailsStr = details.length > 0 ? `<p class="mt-1 opacity-75" style="font-size:0.9rem;">${details.join(' | ')}</p>` : '';
                
                content += `
                    <div class="info-card glass-panel" style="margin-top:1rem; padding:1rem; background: rgba(255,255,255,0.05);">
                        <h4><ion-icon name="code-slash-outline"></ion-icon> ${item.title || 'Untitled Hackathon'}</h4>
                        ${detailsStr}
                    </div>
                `;
            });
        }
        list.innerHTML = content;
    }

    function renderClubs(items) {
        const list = document.querySelector('#clubs');
        if(!list) return;
        let content = '<h2>Student Clubs</h2>';
        if(items.length === 0) {
            content += '<p>Join a club to connect with peers!</p>';
        } else {
            items.forEach(item => {
                let coordStr = item.coordinator ? `<br><strong>Coordinator:</strong> ${item.coordinator}` : '';
                let deptStr = item.department ? ` | <strong>Dept:</strong> ${item.department}` : '';
                let mobileStr = item.mobile ? ` | <strong>Mobile:</strong> ${item.mobile}` : '';
                
                content += `
                    <div class="info-card glass-panel" style="margin-top:1rem; padding:1rem; background: rgba(255,255,255,0.05);">
                        <h4><ion-icon name="people-outline"></ion-icon> ${item.title || 'Untitled Club'}</h4>
                        <p>${item.desc || ''}</p>
                        <p class="mt-1 opacity-75" style="font-size:0.9rem;">${coordStr}${deptStr}${mobileStr}</p>
                    </div>
                `;
            });
        }
        list.innerHTML = content;
    }

    function renderAnnouncements(items) {
        const list = document.querySelector('#announcements .card-list');
        if(!list) return;
        list.innerHTML = '';
        if(items.length === 0) list.innerHTML = '<p style="padding-top:1rem;">No announcements.</p>';
        items.forEach(item => {
            const badgeClass = item.ann_category === 'Exam' ? 'badge-exam' : (item.ann_category === 'Fee' ? 'badge-fee' : 'badge-general');
            list.innerHTML += `
                <div class="info-card">
                    <div class="card-header">
                        <h4>${item.title || 'Untitled'}</h4>
                        <span class="badge ${badgeClass}">${item.ann_category || 'General'}</span>
                    </div>
                    <p>${item.content || ''}</p>
                    <small class="card-date">${item.date || ''}</small>
                </div>
            `;
        });
    }

    function renderReminders(items) {
        const list = document.querySelector('#reminders .card-list');
        if(!list) return;
        list.innerHTML = '';
        if(items.length === 0) list.innerHTML = '<p style="padding-top:1rem;">No reminders.</p>';
        items.forEach(item => {
            const statusClass = item.status === 'Completed' ? 'badge-completed' : 'badge-upcoming';
            const extraClass = item.status === 'Completed' ? 'opacity-50' : (item.status === 'Urgent' ? 'reminder-urgent' : '');
            list.innerHTML += `
                <div class="info-card ${extraClass}">
                    <div class="card-header">
                        <h4>${item.title || 'Untitled'}</h4>
                        <span class="badge ${statusClass}">${item.status || 'Upcoming'}</span>
                    </div>
                    <p>Deadline: ${item.date || ''}</p>
                </div>
            `;
        });
    }

    function renderEvents(items) {
        const list = document.querySelector('#events');
        if(!list) return;
        let content = '<h2>Campus Events</h2>';
        if(items.length === 0) {
            content += '<p>No events registered for this month.</p>';
        } else {
            items.forEach(item => {
                let meta = [];
                if (item.date) meta.push(`Date: ${item.date}`);
                if (item.time) meta.push(`Time: ${item.time}`);
                let metaStr = meta.length > 0 ? `<p class="mt-1 opacity-75" style="font-size:0.9rem;">${meta.join(' | ')}</p>` : '';
                content += `
                    <div class="info-card glass-panel" style="margin-top:1rem; padding:1rem; background: rgba(255,255,255,0.05);">
                        <h4><ion-icon name="calendar-outline"></ion-icon> ${item.title || 'Untitled event'}</h4>
                        ${metaStr}
                    </div>
                `;
            });
        }
        list.innerHTML = content;
    }

    function renderStudentDocuments(items) {
        const list = document.querySelector('#documents .card-list');
        if(!list) return;
        
        list.innerHTML = '';
        if(items.length === 0) {
            list.innerHTML = '<p style="padding-top:1rem;">No documents uploaded yet.</p>';
            return;
        }
        
        let htmlBuffer = "";
        items.forEach(item => {
            let actionBtn = '';
            let fileIcon = '<ion-icon name="document-text-outline"></ion-icon>';
            
            if (item.fileUrl) {
                actionBtn = `<div style="margin-top:0.8rem;"><a href="${item.fileUrl}" target="_blank" class="btn primary-btn" style="display:inline-block; text-decoration:none; font-size:0.85rem; padding:0.4rem 0.8rem; border-radius:4px; font-weight:bold;">Open Document &rarr;</a></div>`;
            } else {
                actionBtn = `<div style="margin-top:0.8rem; font-size:0.8rem; color:var(--text-muted);">Text Content Only</div>`;
            }

            htmlBuffer += `
                <div class="info-card" style="margin-top: 10px;">
                    <div class="card-header">
                        <h4>${fileIcon} ${item.title || 'Untitled Document'}</h4>
                        <span class="badge badge-general">${item.sub_category || 'Knowledge Base'}</span>
                    </div>
                    ${actionBtn}
                </div>
            `;
        });
        list.innerHTML = htmlBuffer;
    }

    // --- ADMIN FETCH LOGIC ---
    window.fetchAndRenderAdminData = async function() {
        console.log("Fetching admin data...");
        try {
            const response = await fetch('http://127.0.0.1:8000/get-data');
            
            if(!response.ok) {
                throw new Error("Invalid response from server: " + response.statusText);
            }
            
            const data = await response.json();
            console.log("API Response (Admin GET /get-data):", data);
            
            // Render Documents
            const docsTbody = document.getElementById('admin-docs-tbody');
            if(docsTbody) {
                docsTbody.innerHTML = '';
                const docs = (data.knowledge || []).concat(data.documents || []);
                if(docs.length === 0) docsTbody.innerHTML = '<tr><td colspan="4" style="text-align:center;">No documents uploaded</td></tr>';
                docs.forEach(item => {
                    let titleHtml = item.fileUrl ? `<a href="${item.fileUrl}" target="_blank" style="color:var(--primary-color); text-decoration:underline;">${item.title || 'Untitled'}</a>` : (item.title || 'Untitled');
                    let dateStr = item.uploadedAt ? new Date(item.uploadedAt).toISOString().split('T')[0] : new Date().toISOString().split('T')[0];
                    let deleteBtn = `<button onclick="deleteAdminItem('${item.fileName ? 'documents' : 'knowledge'}', '${item.fileName ? item.fileName : item.title}')" class="btn" style="background: transparent; color: red; font-weight: bold; border: none; padding: 0.2rem 0.6rem; font-size: 1rem; margin-left: 10px;">X</button>`;
                    
                    docsTbody.innerHTML += `
                        <tr>
                            <td>${titleHtml} ${deleteBtn}</td>
                            <td>${item.sub_category || 'Knowledge Base'}</td>
                            <td>${dateStr}</td>
                            <td><span class="badge badge-completed">Processed</span></td>
                        </tr>
                    `;
                });
            }

            // Render Events
            const eventsTbody = document.getElementById('admin-events-tbody');
            if(eventsTbody) {
                eventsTbody.innerHTML = '';
                const evts = data.events || [];
                if(evts.length === 0) eventsTbody.innerHTML = '<tr><td colspan="1" style="text-align:center;">No events</td></tr>';
                evts.forEach(item => {
                    let deleteBtn = `<button onclick="deleteAdminItem('events', '${item.title ? item.title.replace(/'/g, "\\'") : ''}')" class="btn" style="background: transparent; color: red; font-weight: bold; border: none; padding: 0.2rem 0.6rem; font-size: 1rem; margin-left: 10px;">X</button>`;
                    eventsTbody.innerHTML += `
                        <tr>
                            <td>${item.title || 'Untitled'} ${deleteBtn}</td>
                        </tr>
                    `;
                });
            }

            // Render Hackathons
            const hacksTbody = document.getElementById('admin-hackathons-tbody');
            if(hacksTbody) {
                hacksTbody.innerHTML = '';
                const hacks = data.hackathons || [];
                if(hacks.length === 0) hacksTbody.innerHTML = '<tr><td colspan="3" style="text-align:center;">No hackathons</td></tr>';
                hacks.forEach(item => {
                    let deleteBtn = `<button onclick="deleteAdminItem('hackathons', '${item.title ? item.title.replace(/'/g, "\\'") : ''}')" class="btn" style="background: transparent; color: red; font-weight: bold; border: none; padding: 0.2rem 0.6rem; font-size: 1rem; margin-left: 10px;">X</button>`;
                    hacksTbody.innerHTML += `
                        <tr>
                            <td>${item.title || 'Untitled'} ${deleteBtn}</td>
                            <td>${item.date || ''}</td>
                            <td>${item.college || ''}</td>
                        </tr>
                    `;
                });
            }

            // Render Clubs
            const clubsTbody = document.getElementById('admin-clubs-tbody');
            if(clubsTbody) {
                clubsTbody.innerHTML = '';
                const clubs = data.clubs || [];
                if(clubs.length === 0) clubsTbody.innerHTML = '<tr><td colspan="3" style="text-align:center;">No clubs</td></tr>';
                clubs.forEach(item => {
                    let deleteBtn = `<button onclick="deleteAdminItem('clubs', '${item.title ? item.title.replace(/'/g, "\\'") : ''}')" class="btn" style="background: transparent; color: red; font-weight: bold; border: none; padding: 0.2rem 0.6rem; font-size: 1rem; margin-left: 10px;">X</button>`;
                    clubsTbody.innerHTML += `
                        <tr>
                            <td>${item.title || 'Untitled'} ${deleteBtn}</td>
                            <td>${item.coordinator || ''}</td>
                            <td>${item.department || ''}</td>
                        </tr>
                    `;
                });
            }

            // Render Announcements
            const annsTbody = document.getElementById('admin-anns-tbody');
            if(annsTbody) {
                annsTbody.innerHTML = '';
                const anns = data.announcements || [];
                if(anns.length === 0) annsTbody.innerHTML = '<tr><td colspan="3" style="text-align:center;">No announcements</td></tr>';
                anns.forEach(item => {
                    let deleteBtn = `<button onclick="deleteAdminItem('announcements', '${item.title ? item.title.replace(/'/g, "\\'") : ''}')" class="btn" style="background: transparent; color: red; font-weight: bold; border: none; padding: 0.2rem 0.6rem; font-size: 1rem; margin-left: 10px;">X</button>`;
                    annsTbody.innerHTML += `
                        <tr>
                            <td>${item.title || 'Untitled'} ${deleteBtn}</td>
                            <td>${item.ann_category || 'General'}</td>
                            <td>${item.date || ''}</td>
                        </tr>
                    `;
                });
            }

            // Render Reminders
            const remsTbody = document.getElementById('admin-rems-tbody');
            if(remsTbody) {
                remsTbody.innerHTML = '';
                const rems = data.reminders || [];
                if(rems.length === 0) remsTbody.innerHTML = '<tr><td colspan="3" style="text-align:center;">No reminders</td></tr>';
                rems.forEach(item => {
                    let deleteBtn = `<button onclick="deleteAdminItem('reminders', '${item.title ? item.title.replace(/'/g, "\\'") : ''}')" class="btn" style="background: transparent; color: red; font-weight: bold; border: none; padding: 0.2rem 0.6rem; font-size: 1rem; margin-left: 10px;">X</button>`;
                    const statusClass = item.status === 'Completed' ? 'badge-completed' : 'badge-upcoming';
                    remsTbody.innerHTML += `
                        <tr>
                            <td>${item.title || 'Untitled'} ${deleteBtn}</td>
                            <td>${item.date || ''}</td>
                            <td><span class="badge ${statusClass}">${item.status || 'Upcoming'}</span></td>
                        </tr>
                    `;
                });
            }
        } catch(err) {
            console.error('Fetch error:', err);
        }
    };
});
