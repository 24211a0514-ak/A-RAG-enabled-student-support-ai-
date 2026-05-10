// Switch between pages (Home, Login, Dashboard)
function switchView(viewId) {
    document.querySelectorAll('.view').forEach(v => {
        v.classList.remove('active-view');
    });

    document.getElementById(viewId).classList.add('active-view');
}

// Select role
let selectedRole = "student";

function selectRole(role) {
    selectedRole = role;

    document.getElementById("btn-role-student").classList.remove("active");
    document.getElementById("btn-role-admin").classList.remove("active");

    document.getElementById("btn-role-" + role).classList.add("active");

    let authInputs = document.getElementById("auth-inputs");
    if (role === "admin") {
        if (authInputs) authInputs.style.display = "block";
        document.getElementById("userId").setAttribute("required", "true");
        document.getElementById("password").setAttribute("required", "true");
    } else {
        if (authInputs) authInputs.style.display = "none";
        document.getElementById("userId").removeAttribute("required");
        document.getElementById("password").removeAttribute("required");
    }
}

// Handle Login
function handleLogin(event) {
    event.preventDefault();

    let password = document.getElementById("password").value;

    if (selectedRole === "student") {
        switchView("student-dashboard");
        fetchDashboardData();
    } else {
        if (password === "admin123") {
            switchView("admin-dashboard");
            fetchDashboardData();
        } else {
            alert("Wrong Admin Password");
        }
    }
}

// Switch Student Dashboard Tabs
function switchDashboardTab(tab, element) {
    document.querySelectorAll(".tab-content").forEach(t => {
        t.classList.remove("active-tab");
    });

    document.getElementById("tab-" + tab).classList.add("active-tab");

    document.querySelectorAll(".sidebar-nav a").forEach(a => {
        a.classList.remove("active");
    });

    element.classList.add("active");
}

// Switch Admin Dashboard Tabs
function switchAdminTab(tab, element) {
    document.querySelectorAll("#admin-dashboard .tab-content").forEach(t => {
        t.classList.remove("active-tab");
    });

    let targetTab = document.getElementById("admin-tab-" + tab);
    if(targetTab) {
        targetTab.classList.add("active-tab");
    }

    document.querySelectorAll("#admin-dashboard .sidebar-nav a").forEach(a => {
        a.classList.remove("active");
    });

    element.classList.add("active");
}

// Chatbot Function
async function handleChatSubmit(event) {
    event.preventDefault();

    let input = document.getElementById("chat-input");
    let message = input.value;

    let department = document.getElementById("department").value;
    let year = document.getElementById("year").value;

    let chatBox = document.getElementById("chat-history");

    // Show user message
    let userDiv = document.createElement("div");
    userDiv.className = "chat-message student-message";
    userDiv.innerHTML = `<div class="message-content">${message}</div>`;
    chatBox.appendChild(userDiv);

    input.value = "";

    try {
        let response = await fetch("http://127.0.0.1:8000/query", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                question: message,
                department: department,
                year: year
            })
        });

        let data = await response.json();

        let botDiv = document.createElement("div");
        botDiv.className = "chat-message ai-message";
        botDiv.innerHTML = `<div class="message-content">${data.answer}</div>`;
        chatBox.appendChild(botDiv);

    } catch (error) {
        let botDiv = document.createElement("div");
        botDiv.className = "chat-message ai-message";
        botDiv.innerHTML = `<div class="message-content">Server not responding</div>`;
        chatBox.appendChild(botDiv);
    }
}

// --- Modal Logic ---
function openAddModal() {
    document.getElementById("add-data-modal").style.display = "block";
}

function closeAddModal() {
    document.getElementById("add-data-modal").style.display = "none";
}

// Close modal if clicked outside
window.onclick = function(event) {
    let modal = document.getElementById("add-data-modal");
    if (event.target == modal) {
        modal.style.display = "none";
    }
}

// --- Admin Data Submission ---
async function submitAdminData(event) {
    event.preventDefault();
    console.log("Button Click: Add Data / Submit Data");

    let category = document.getElementById("data-category").value;
    let title = document.getElementById("data-title").value;
    let content = document.getElementById("data-content").value;
    let dateInput = document.getElementById("data-deadline");
    let date = dateInput ? dateInput.value : "";
    let timeInput = document.getElementById("data-time");
    let time = timeInput ? timeInput.value : "";
    let urgencyInput = document.getElementById("data-urgency");
    let urgency = urgencyInput ? urgencyInput.value : "Normal";

    console.log("Submitting API Call to /add-data with payload:", { category, title, content, date, time, urgency });

    try {
        let response = await fetch("http://127.0.0.1:8000/add-data", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ category, title, content, date, time, urgency })
        });
        
        console.log("API response status:", response.status);

        if (!response.ok) {
            throw new Error(`Server returned status: ${response.status}`);
        }

        let result = await response.json();
        console.log("API response data (Admin View /add-data):", result);
        
        if (result.status === "success") {
            alert("Data added successfully!");
            document.getElementById("add-data-form").reset();
            closeAddModal();
            // Automatically refresh data after successful upload
            fetchDashboardData(); 
        } else {
            console.error("Failed to add data (API rejected):", result.message);
            alert("Error adding data: " + result.message);
        }
    } catch (error) {
        console.error("Error submitting data (Server might not be running):", error);
        alert("Failed to connect to backend. Make sure the server is running on http://127.0.0.1:8000");
    }
}

// --- Fetch and Render Data ---
async function fetchDashboardData() {
    console.log("Fetching dashboard data from API (/get-data)...");
    try {
        let response = await fetch("http://127.0.0.1:8000/get-data");
        
        console.log("Fetch data response status:", response.status);
        if (!response.ok) {
            throw new Error(`Server returned status: ${response.status}. Is it running?`);
        }

        let data = await response.json();
        
        console.log("API Response Data (Student/Admin View GET /get-data):", data);

        renderCards("announcements-container", data.announcements, "fa-bullhorn");
        renderCards("events-container", data.events, "fa-calendar-star");
        renderCards("hackathons-container", data.hackathons, "fa-code");
        renderCards("clubs-container", data.clubs, "fa-users");
        
        let allDocs = (data.documents || []).concat(data.knowledge || []);
        renderCards("documents-container", allDocs, "fa-file-pdf");

        // Also handling 'reminders' even though it's optional
        renderCards("reminders-container", data.reminders, "fa-bell");

        // Populate the unified Admin data view
        renderAdminCards("admin-data-container", data, ["announcements", "reminders", "events", "hackathons"]);
        renderAdminCards("admin-clubs-container", data, ["clubs"]);

        // Fetch uploaded files list for Admin tab
        fetchAdminDocuments();

    } catch (error) {
        console.error("Error fetching data (Server might not be running or invalid response):", error);
        alert("Failed to load dashboard data. Ensure backend is running on http://127.0.0.1:8000");
    }
}

function renderCards(containerId, items, iconValue) {
    let container = document.getElementById(containerId);
    if (!container) return;
    
    container.innerHTML = ""; // Clear existing

    if (!items || items.length === 0) {
        container.innerHTML = "<p>No entries yet.</p>";
        return;
    }

    let htmlBuffer = "";
    items.forEach(item => {
        let title = item.title || "Untitled";
        let content = item.content || item.description || "";
        let icon = item.icon || `fa-solid ${iconValue}`;
        
        // Truncate content for clean UI
        if(content.length > 300) {
            content = content.substring(0, 300) + '...';
        }
        
        let metaDetails = [];
        if (item.date) metaDetails.push(`<i class="fa-solid fa-calendar"></i> ${item.date}`);
        if (item.time) metaDetails.push(`<i class="fa-solid fa-clock"></i> ${item.time}`);
        
        let metaStr = metaDetails.length > 0 ? `<p class="mt-2 text-accent"><small>${metaDetails.join(' &nbsp; | &nbsp; ')}</small></p>` : "";
        
        let priorityStyle = "";
        let borderStyle = "";
        
        if (item.urgency === "High") {
            priorityStyle = `<span class="badge" style="background:var(--danger);color:white;margin-bottom:0.5rem;display:inline-block;">Urgent</span>`;
            borderStyle += ` border-left: 4px solid var(--danger);`;
        } else if (item.urgency === "Medium") {
            priorityStyle = `<span class="badge" style="background:#f59e0b;color:white;margin-bottom:0.5rem;display:inline-block;">Medium</span>`;
            borderStyle += ` border-left: 4px solid #f59e0b;`;
        }

        let fileLinkStr = item.fileUrl ? `<div style="margin-top:0.8rem;"><a href="${item.fileUrl}" target="_blank" class="btn" style="background:var(--primary);color:var(--bg-dark);padding:0.4rem 0.8rem;text-decoration:none;border-radius:5px;font-size:0.9rem;font-weight:600;"><i class="fa-solid fa-arrow-up-right-from-square"></i> Open PDF</a></div>` : "";

        let cardOnclick = item.fileUrl ? `onclick="window.open('${item.fileUrl}', '_blank');" style="cursor: pointer; ${borderStyle}"` : `style="${borderStyle}"`;
        
        let cardHTML = `
            <div class="info-card glass-card" ${cardOnclick}>
                <div class="card-header">
                    <h3><i class="${icon}"></i> ${title}</h3>
                </div>
                <div class="card-body">
                    ${priorityStyle}
                    <p style="white-space: pre-line;">${content}</p>
                    ${metaStr}
                    ${fileLinkStr}
                </div>
            </div>
        `;
        htmlBuffer += cardHTML;
    });
    container.innerHTML = htmlBuffer;
}

function renderAdminCards(containerId, data, categoriesFilter) {
    let container = document.getElementById(containerId);
    if (!container) return;

    container.innerHTML = "";

    // Combine requested lists for admin
    let allItems = [];
    categoriesFilter.forEach(category => {
        if (Array.isArray(data[category])) {
            data[category].forEach(item => {
                allItems.push({ ...item, category });
            });
        }
    });

    if (allItems.length === 0) {
        container.innerHTML = "<p>No data currently saved.</p>";
        return;
    }

    allItems.forEach(item => {
        let title = item.title || "Untitled";
        let content = item.content || item.description || "";
        let cat = item.category || "General";
        
        let metaDetails = [];
        if (item.date) metaDetails.push(`<i class="fa-solid fa-calendar"></i> ${item.date}`);
        if (item.time) metaDetails.push(`<i class="fa-solid fa-clock"></i> ${item.time}`);
        let metaStr = metaDetails.length > 0 ? `<p class="mt-2 text-accent"><small>${metaDetails.join(' &nbsp; | &nbsp; ')}</small></p>` : "";

        let urgencyTag = item.urgency && item.urgency !== "Normal" ? ` <span class="badge" style="background:var(--danger);color:white">${item.urgency}</span>` : "";

        // Ensure strings are safely escaped if they contain single quotes
        let safeTitle = title.replace(/'/g, "\\'");
        let safeCat = cat.replace(/'/g, "\\'");
        
        let cardHTML = `
            <div class="info-card glass-card">
                <div class="card-header" style="display: flex; justify-content: space-between; align-items: start;">
                    <div>
                        <h3><i class="fa-solid fa-file-lines"></i> ${title}${urgencyTag}</h3>
                        <span class="badge status-open">${cat}</span>
                    </div>
                    <button class="btn-sm" style="background-color: #fee2e2; color: #ef4444; border: 1px solid #fca5a5; display: flex; align-items: center; gap: 0.25rem;" onclick="deleteAdminData('${safeCat}', '${safeTitle}')" title="Delete">
                        <i class="fa-solid fa-trash"></i> Delete
                    </button>
                </div>
                <div class="card-body">
                    <p>${content}</p>
                    ${metaStr}
                </div>
            </div>
        `;
        container.innerHTML += cardHTML;
    });
}

// --- Admin Delete Option ---
async function deleteAdminData(category, identifier) {
    if (!confirm(`Are you sure you want to delete "${identifier}" from ${category}?`)) {
        return;
    }
    
    try {
        let response = await fetch("http://127.0.0.1:8000/api/admin/data", {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ category, identifier })
        });
        
        let result = await response.json();
        if (response.ok && result.status === "success") {
            alert("Deleted successfully!");
            if (category === "documents") {
                fetchDashboardData(); // Refreshes both dashboard and admin data
            } else {
                fetchDashboardData();
            }
        } else {
            alert("Failed to delete: " + (result.message || "Unknown error"));
        }
    } catch (e) {
        console.error("Delete error:", e);
        alert("Failed to connect to backend for deletion.");
    }
}

// --- Admin File Uploads ---
async function fetchAdminDocuments() {
    try {
        let response = await fetch("http://127.0.0.1:8000/api/admin/documents");
        if (response.ok) {
            let docs = await response.json();
            let tbody = document.getElementById("admin-documents-tbody");
            if (!tbody) return;
            tbody.innerHTML = "";
            if (docs.length === 0) {
                tbody.innerHTML = "<tr><td colspan='5'>No documents uploaded yet.</td></tr>";
                return;
            }
            docs.forEach(doc => {
                let iconClass = doc.name.endsWith(".pdf") ? "fa-file-pdf text-accent" : "fa-file-lines text-primary";
                let docNameHtml = doc.fileUrl ? `<a href="${doc.fileUrl}" target="_blank" style="color:var(--primary);text-decoration:underline;">${doc.name}</a>` : doc.name;
                let row = `
                    <tr>
                        <td><i class="fa-solid ${iconClass}"></i> ${docNameHtml}</td>
                        <td>${doc.category}</td>
                        <td>${doc.date}</td>
                        <td><span class="badge status-open">${doc.status}</span></td>
                        <td>
                            <button class="btn-sm" style="background-color: #fee2e2; color: #ef4444; border: 1px solid #fca5a5; display: flex; align-items: center; gap: 0.25rem; width: fit-content;" onclick="deleteAdminData('documents', '${doc.name.replace(/'/g, "\\'")}')"><i class="fa-solid fa-trash"></i> Delete</button>
                        </td>
                    </tr>
                `;
                tbody.innerHTML += row;
            });
        }
    } catch(e) {
        console.error("Failed to fetch admin docs:", e);
    }
}

async function uploadDocuments(event) {
    let files = event.target.files;
    if (!files || files.length === 0) return;

    let formData = new FormData();
    for(let i=0; i<files.length; i++) {
        formData.append("documents", files[i]);
        let fallbackDesc = prompt(`(Optional) Provide a brief summary of "${files[i].name}" so the AI can understand it if it's a scanned PDF:`, "");
        formData.append("descriptions", fallbackDesc || "");
    }

    try {
        let response = await fetch("http://127.0.0.1:8000/api/upload", {
            method: "POST",
            body: formData
        });
        
        let result = await response.json();
        if (response.ok) {
            alert(result.message);
            fetchAdminDocuments(); // refresh table
        } else {
            alert("Upload failed: " + result.message);
        }
    } catch(e) {
        console.error("Upload error:", e);
        alert("Failed to upload files. Check console.");
    }
    
    event.target.value = ""; // clear input
}