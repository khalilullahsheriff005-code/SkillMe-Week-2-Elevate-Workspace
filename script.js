let tasks = [
  {id:1,title:"Design workspace dashboard",description:"Create a clean and professional dashboard layout.",priority:"high",status:"todo",dueDate:"2026-12-26"},
  {id:2,title:"Complete HTML structure",description:"Build the main sections and semantic page structure.",priority:"medium",status:"todo",dueDate:"2026-12-27"},
  {id:3,title:"Improve responsive layout",description:"Make the workspace look good on mobile and desktop.",priority:"low",status:"todo",dueDate:"2026-12-29"},
  {id:4,title:"Create task management UI",description:"Build task cards and the three-column Kanban board.",priority:"high",status:"progress",dueDate:"2026-12-25"},
  {id:5,title:"Style priority cards",description:"Add attractive priority colours and visual effects.",priority:"medium",status:"progress",dueDate:"2026-12-28"},
  {id:6,title:"Set up project workspace",description:"Prepare the initial workspace structure.",priority:"low",status:"done",dueDate:"2026-12-22"}
];

let nextId = Math.max(...tasks.map(task => task.id),0) + 1;
let selectedDetailsId = null;
let toastTimer;

const $ = selector => document.querySelector(selector);

const statusNames = {
  todo:"To Do",
  progress:"In Progress",
  done:"Completed"
};

const priorityNames = {
  high:"High",
  medium:"Medium",
  low:"Low"
};

function escapeHTML(value){
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"
  })[char]);
}

function formatDate(dateString){
  if(!dateString) return "No due date";
  const date = new Date(dateString + "T00:00:00");
  if(Number.isNaN(date.getTime())) return "No due date";
  return date.toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"});
}

function showToast(message){
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>toast.classList.remove("show"),2600);
}

function getCounts(){
  return {
    todo:tasks.filter(t=>t.status==="todo").length,
    progress:tasks.filter(t=>t.status==="progress").length,
    done:tasks.filter(t=>t.status==="done").length,
    high:tasks.filter(t=>t.priority==="high").length
  };
}

function renderBoard(){
  const search = $("#searchInput").value.trim().toLowerCase();
  const priorityFilter = $("#priorityFilter").value;

  const filteredTasks = tasks.filter(task=>{
    const matchesSearch = (task.title+" "+task.description).toLowerCase().includes(search);
    const matchesPriority = priorityFilter==="all" || task.priority===priorityFilter;
    return matchesSearch && matchesPriority;
  });

  ["todo","progress","done"].forEach(status=>{
    const columnTasks = filteredTasks.filter(task=>task.status===status);
    const list = $("#list-"+status);

    list.innerHTML = "";

    $("#count-"+status).textContent =
      tasks.filter(task=>task.status===status).length;

    if(columnTasks.length===0){
      list.innerHTML = `<div class="column-empty">✦ No tasks here yet</div>`;
      return;
    }

    columnTasks.forEach(task=>{
      const card = document.createElement("article");
      card.className = `task-card priority-${task.priority} ${task.status==="done"?"done-card":""}`;
      card.dataset.id = task.id;

      const leftDisabled = task.status==="todo" ? "disabled" : "";
      const rightDisabled = task.status==="done" ? "disabled" : "";

      card.innerHTML = `
        <div class="task-card-top">
          <span class="pill ${task.priority}">${priorityNames[task.priority]}</span>
          <span class="task-date">${escapeHTML(formatDate(task.dueDate))}</span>
        </div>
        <div class="task-title">${escapeHTML(task.title)}</div>
        ${task.description ? `<div class="task-description">${escapeHTML(task.description)}</div>` : ""}
        <div class="task-footer">
          <span class="muted" style="font-size:10px">${statusNames[task.status]}</span>
          <span class="muted" style="font-size:10px">#${task.id}</span>
        </div>
        <div class="task-actions">
          <button class="task-action" data-action="move-left" data-id="${task.id}" ${leftDisabled}>← Move</button>
          <button class="task-action" data-action="move-right" data-id="${task.id}" ${rightDisabled}>Move →</button>
          <button class="task-action" data-action="edit" data-id="${task.id}">Edit</button>
          <button class="task-action delete" data-action="delete" data-id="${task.id}">Delete</button>
        </div>
      `;

      list.appendChild(card);
    });
  });
}

function renderOverview(){
  const counts = getCounts();
  const total = tasks.length;
  const percentage = total ? Math.round((counts.done/total)*100) : 0;

  $("#statTotal").textContent = total;
  $("#statProgress").textContent = counts.progress;
  $("#statDone").textContent = counts.done;
  $("#statHigh").textContent = counts.high;

  $("#completionPercent").textContent = percentage+"%";
  $("#completionBar").style.width = percentage+"%";
  $("#completionText").textContent = total
    ? `${counts.done} out of ${total} tasks completed. Keep going!`
    : "Add your first task to get started.";

  const recent = [...tasks].slice(-4).reverse();
  const recentContainer = $("#recentTasks");

  if(recent.length===0){
    recentContainer.innerHTML = `<div class="empty">No tasks available. Create your first task!</div>`;
  }else{
    recentContainer.innerHTML = recent.map(task=>`
      <div class="recent-item">
        <span class="task-dot" style="background:${task.priority==="high"?"#ff8297":task.priority==="medium"?"#ffbd78":"#6ee7b7"}"></span>
        <div style="flex:1;min-width:0">
          <div class="recent-title">${escapeHTML(task.title)}</div>
          <div class="recent-meta">${escapeHTML(statusNames[task.status])}</div>
        </div>
        <span class="pill ${task.priority}">${priorityNames[task.priority]}</span>
      </div>
    `).join("");
  }
}

function renderPriority(){
  const groups = [
    {key:"high",title:"⚡ High Priority",description:"Important tasks"},
    {key:"medium",title:"✦ Medium Priority",description:"Keep these moving"},
    {key:"low",title:"◈ Low Priority",description:"When time allows"}
  ];

  $("#priorityGroups").innerHTML = groups.map(group=>{
    const groupTasks = tasks.filter(task=>task.priority===group.key);

    return `
      <div class="priority-box">
        <h3>${group.title} <span class="muted">(${groupTasks.length})</span></h3>
        <div class="muted" style="font-size:10px;margin-bottom:12px">${group.description}</div>
        ${groupTasks.length ? groupTasks.map(task=>`
          <div class="priority-row">
            <div class="priority-row-title">${escapeHTML(task.title)}</div>
            <div class="priority-row-meta">${escapeHTML(statusNames[task.status])} · ${escapeHTML(formatDate(task.dueDate))}</div>
          </div>
        `).join("") : `<div class="column-empty">No tasks in this group</div>`}
      </div>
    `;
  }).join("");
}

function makeBar(label,value,total,color){
  const percent = total ? (value/total)*100 : 0;
  return `
    <div class="bar-row">
      <div class="bar-label"><span>${label}</span><strong>${value}</strong></div>
      <div class="bar-track"><div class="bar-fill" style="width:${percent}%;background:${color}"></div></div>
    </div>
  `;
}

function renderAnalytics(){
  const counts = getCounts();
  const total = tasks.length;
  const donePercent = total ? Math.round(counts.done/total*100) : 0;

  $("#statusChart").innerHTML =
    makeBar("To Do",counts.todo,total,"#83adff")+
    makeBar("In Progress",counts.progress,total,"#bd91ff")+
    makeBar("Completed",counts.done,total,"#70e6b6");

  const high = tasks.filter(t=>t.priority==="high").length;
  const medium = tasks.filter(t=>t.priority==="medium").length;
  const low = tasks.filter(t=>t.priority==="low").length;

  $("#priorityChart").innerHTML =
    makeBar("High",high,total,"#ff8297")+
    makeBar("Medium",medium,total,"#ffbd78")+
    makeBar("Low",low,total,"#6ee7b7");

  $("#analyticsTotal").textContent = total;
  $("#analyticsDone").textContent = counts.done;
  $("#analyticsRate").textContent = donePercent+"%";
}

function render(){
  renderBoard();
  renderOverview();
  renderPriority();
  renderAnalytics();
}

function openTaskForm(task=null){
  $("#taskForm").reset();
  $("#editTaskId").value = task ? task.id : "";
  $("#formModalTitle").textContent = task ? "Edit Task" : "Create New Task";
  $("#saveTaskBtn").textContent = task ? "Save Changes" : "Create Task";

  if(task){
    $("#taskTitle").value = task.title;
    $("#taskDescription").value = task.description || "";
    $("#taskPriority").value = task.priority;
    $("#taskDueDate").value = task.dueDate || "";
  }

  openModal("taskModal");
  setTimeout(()=>$("#taskTitle").focus(),100);
}

$("#openAddModal").addEventListener("click",()=>openTaskForm());

$("#taskForm").addEventListener("submit",event=>{
  event.preventDefault();

  const title = $("#taskTitle").value.trim();
  const description = $("#taskDescription").value.trim();
  const priority = $("#taskPriority").value;
  const dueDate = $("#taskDueDate").value;
  const editId = $("#editTaskId").value;

  if(!title){
    showToast("Please enter a task title.");
    $("#taskTitle").focus();
    return;
  }

  if(editId){
    const task = tasks.find(t=>t.id===Number(editId));
    if(task){
      task.title = title;
      task.description = description;
      task.priority = priority;
      task.dueDate = dueDate;
      showToast("Task updated successfully!");
    }
  }else{
    tasks.push({
      id:nextId++,
      title,
      description,
      priority,
      status:"todo",
      dueDate
    });
    showToast("New task added successfully!");
  }

  closeModal("taskModal");
  render();
});

$("#kanbanBoard").addEventListener("click",event=>{
  const actionButton = event.target.closest("[data-action]");

  if(actionButton){
    const id = Number(actionButton.dataset.id);
    const action = actionButton.dataset.action;
    const task = tasks.find(item=>item.id===id);

    if(!task) return;

    if(action==="move-left"){
      if(task.status==="progress") task.status="todo";
      else if(task.status==="done") task.status="progress";

      render();
      showToast("Task moved to "+statusNames[task.status]+".");
      return;
    }

    if(action==="move-right"){
      if(task.status==="todo") task.status="progress";
      else if(task.status==="progress"){
        task.status="done";
        render();
        showToast("Task completed! Great work!");
        launchConfetti();
        return;
      }

      render();
      showToast("Task moved to "+statusNames[task.status]+".");
      return;
    }

    if(action==="edit"){
      openTaskForm(task);
      return;
    }

    if(action==="delete"){
      if(confirm("Are you sure you want to delete this task?")){
        tasks = tasks.filter(item=>item.id!==id);
        render();
        showToast("Task deleted.");
      }
      return;
    }
  }

  const card = event.target.closest(".task-card");
  if(card){
    const task = tasks.find(item=>item.id===Number(card.dataset.id));
    if(task) openDetails(task);
  }
});

$("#kanbanBoard").addEventListener("dblclick",event=>{
  if(event.target.closest("button")) return;
  const card = event.target.closest(".task-card");
  if(!card) return;

  const task = tasks.find(item=>item.id===Number(card.dataset.id));
  if(task) openTaskForm(task);
});

$("#searchInput").addEventListener("input",renderBoard);
$("#priorityFilter").addEventListener("change",renderBoard);

function openDetails(task){
  selectedDetailsId = task.id;

  $("#detailsContent").innerHTML = `
    <div class="eyebrow">TASK #${task.id}</div>
    <div class="detail-title">${escapeHTML(task.title)}</div>
    <div class="detail-description">${escapeHTML(task.description || "No description added for this task.")}</div>
    <div class="detail-grid">
      <div class="detail-cell"><span>Priority</span><strong>${priorityNames[task.priority]}</strong></div>
      <div class="detail-cell"><span>Status</span><strong>${statusNames[task.status]}</strong></div>
      <div class="detail-cell"><span>Due Date</span><strong>${escapeHTML(formatDate(task.dueDate))}</strong></div>
      <div class="detail-cell"><span>Task ID</span><strong>#${task.id}</strong></div>
    </div>
  `;

  openModal("detailsModal");
}

$("#detailsEditBtn").addEventListener("click",()=>{
  const task = tasks.find(item=>item.id===selectedDetailsId);
  closeModal("detailsModal");
  if(task) openTaskForm(task);
});

function openModal(id){
  $("#"+id).classList.add("show");
}

function closeModal(id){
  $("#"+id).classList.remove("show");
}

document.querySelectorAll("[data-close]").forEach(button=>{
  button.addEventListener("click",()=>closeModal(button.dataset.close));
});

document.querySelectorAll(".modal-backdrop").forEach(backdrop=>{
  backdrop.addEventListener("click",event=>{
    if(event.target===backdrop) backdrop.classList.remove("show");
  });
});

document.addEventListener("keydown",event=>{
  if(event.key==="Escape"){
    document.querySelectorAll(".modal-backdrop.show").forEach(modal=>modal.classList.remove("show"));
  }
});

function showPage(pageName){
  const page = $("#page-"+pageName);
  if(!page) return;

  document.querySelectorAll(".page").forEach(section=>section.classList.remove("active"));
  document.querySelectorAll(".nav-btn").forEach(button=>{
    button.classList.toggle("active",button.dataset.page===pageName);
  });

  page.classList.add("active");

  const activeButton = document.querySelector(`.nav-btn[data-page="${pageName}"]`);
  $("#breadcrumbPage").textContent = activeButton
    ? activeButton.querySelector(".nav-text").textContent
    : "Overview";

  window.scrollTo({top:0,behavior:"smooth"});
}

document.querySelectorAll(".nav-btn").forEach(button=>{
  button.addEventListener("click",()=>showPage(button.dataset.page));
});

document.querySelectorAll("[data-go]").forEach(button=>{
  button.addEventListener("click",()=>showPage(button.dataset.go));
});

function updateClock(){
  const now = new Date();

  $("#liveTime").textContent = now.toLocaleTimeString("en-IN",{
    hour:"2-digit",minute:"2-digit",second:"2-digit",hour12:true
  });

  $("#liveDate").textContent = now.toLocaleDateString("en-IN",{
    weekday:"short",day:"numeric",month:"short",year:"numeric"
  });
}

updateClock();
setInterval(updateClock,1000);

const confettiCanvas = $("#confettiCanvas");
const confettiCtx = confettiCanvas.getContext("2d");
let confettiPieces = [];
let confettiFrame = null;

function resizeConfetti(){
  confettiCanvas.width = window.innerWidth * devicePixelRatio;
  confettiCanvas.height = window.innerHeight * devicePixelRatio;
  confettiCtx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);
}
resizeConfetti();
window.addEventListener("resize",resizeConfetti);

function launchConfetti(){
  const colors = ["#83adff","#bd91ff","#70e6b6","#ffbd78","#ff8297","#ffffff"];

  for(let i=0;i<115;i++){
    confettiPieces.push({
      x:window.innerWidth/2 + (Math.random()-.5)*150,
      y:window.innerHeight*.38,
      vx:(Math.random()-.5)*9,
      vy:Math.random()*-9-3,
      gravity:.17+Math.random()*.1,
      size:3+Math.random()*5,
      rotation:Math.random()*6,
      spin:(Math.random()-.5)*.2,
      color:colors[Math.floor(Math.random()*colors.length)],
      life:100+Math.random()*40
    });
  }

  if(!confettiFrame) animateConfetti();
}

function animateConfetti(){
  confettiCtx.clearRect(0,0,window.innerWidth,window.innerHeight);

  confettiPieces = confettiPieces.filter(piece=>piece.life>0 && piece.y<window.innerHeight+30);

  confettiPieces.forEach(piece=>{
    piece.x += piece.vx;
    piece.y += piece.vy;
    piece.vy += piece.gravity;
    piece.rotation += piece.spin;
    piece.life--;

    confettiCtx.save();
    confettiCtx.translate(piece.x,piece.y);
    confettiCtx.rotate(piece.rotation);
    confettiCtx.fillStyle = piece.color;
    confettiCtx.fillRect(-piece.size/2,-piece.size/2,piece.size,piece.size*1.7);
    confettiCtx.restore();
  });

  if(confettiPieces.length){
    confettiFrame = requestAnimationFrame(animateConfetti);
  }else{
    confettiFrame = null;
    confettiCtx.clearRect(0,0,window.innerWidth,window.innerHeight);
  }
}

const starCanvas = $("#starCanvas");
const starCtx = starCanvas.getContext("2d");
let stars = [];

function resizeStars(){
  starCanvas.width = window.innerWidth * devicePixelRatio;
  starCanvas.height = window.innerHeight * devicePixelRatio;
  starCtx.setTransform(devicePixelRatio,0,0,devicePixelRatio,0,0);

  stars = Array.from({length:Math.min(150,Math.floor(window.innerWidth/8))},()=>({
    x:Math.random()*window.innerWidth,
    y:Math.random()*window.innerHeight,
    radius:Math.random()*1.5+.3,
    alpha:Math.random()*.7+.2,
    speed:Math.random()*.012+.003,
    phase:Math.random()*Math.PI*2
  }));
}

function animateStars(){
  starCtx.clearRect(0,0,window.innerWidth,window.innerHeight);

  stars.forEach(star=>{
    star.phase += star.speed;
    const alpha = star.alpha*(.55+.45*Math.sin(star.phase));
    starCtx.beginPath();
    starCtx.arc(star.x,star.y,star.radius,0,Math.PI*2);
    starCtx.fillStyle = `rgba(205,218,255,${alpha})`;
    starCtx.fill();
  });

  requestAnimationFrame(animateStars);
}

resizeStars();
animateStars();
window.addEventListener("resize",resizeStars);

render();