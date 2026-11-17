// Toast Notification System (overriding alert)
window.alert = function (message) {
  showToast(message);
};

function showToast(message) {
  let toastContainer = document.getElementById('toast-container');
  if (!toastContainer) {
    toastContainer = document.createElement('div');
    toastContainer.id = 'toast-container';
    toastContainer.className = 'fixed top-4 right-4 z-[9999] flex flex-col gap-2';
    document.body.appendChild(toastContainer);
  }

  const isError = message.toLowerCase().includes('error') || message.toLowerCase().includes('fail') || message.includes('⚠️') || message.includes('❌');
  
  const toast = document.createElement('div');
  toast.className = `glass px-4 py-3 rounded-xl shadow-lg border-l-4 transition-all duration-300 transform translate-x-full opacity-0 flex items-center gap-3 min-w-[250px]
    ${isError ? 'border-red-500 text-white' : 'border-[#00FF9F] text-white'}`;
  
  toast.innerHTML = `
    <i class="fa-solid ${isError ? 'fa-circle-exclamation text-red-500' : 'fa-circle-check text-[#00FF9F]'}"></i>
    <span class="text-sm font-medium">${message}</span>
  `;

  toastContainer.appendChild(toast);

  // Animate in
  setTimeout(() => {
    toast.classList.remove('translate-x-full', 'opacity-0');
  }, 10);

  // Animate out and remove
  setTimeout(() => {
    toast.classList.add('translate-x-full', 'opacity-0');
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 3000);
}

// Custom Confirm Modal
window.showConfirmModal = function(message) {
  return new Promise((resolve) => {
    const overlay = document.createElement('div');
    overlay.className = 'fixed inset-0 bg-black/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 opacity-0 transition-opacity duration-300';
    
    const modal = document.createElement('div');
    modal.className = 'glass rounded-2xl p-6 max-w-sm w-full transform scale-95 transition-transform duration-300';
    
    modal.innerHTML = `
      <div class="flex items-center justify-center w-12 h-12 rounded-full bg-red-500/20 text-red-500 mb-4 mx-auto">
        <i class="fa-solid fa-triangle-exclamation text-xl"></i>
      </div>
      <h3 class="text-lg font-bold text-center text-white mb-2">Are you sure?</h3>
      <p class="text-gray-300 text-sm text-center mb-6">${message}</p>
      <div class="flex gap-3">
        <button id="confirm-cancel" class="flex-1 py-2 px-4 rounded-xl border border-gray-600 text-gray-300 hover:bg-gray-800 transition-colors text-sm font-medium">Cancel</button>
        <button id="confirm-ok" class="flex-1 py-2 px-4 rounded-xl bg-red-500 hover:bg-red-600 text-white transition-colors text-sm font-medium shadow-[0_0_15px_rgba(239,68,68,0.3)]">Confirm</button>
      </div>
    `;

    overlay.appendChild(modal);
    document.body.appendChild(overlay);

    // Animate in
    setTimeout(() => {
      overlay.classList.remove('opacity-0');
      modal.classList.remove('scale-95');
    }, 10);

    const close = (result) => {
      overlay.classList.add('opacity-0');
      modal.classList.add('scale-95');
      setTimeout(() => overlay.remove(), 300);
      resolve(result);
    };

    modal.querySelector('#confirm-cancel').onclick = () => close(false);
    modal.querySelector('#confirm-ok').onclick = () => close(true);
  });
};

// Global Floating Quick Action Button (only on internal dashboard pages)
window.addEventListener('DOMContentLoaded', () => {
  const p = window.location.pathname.toLowerCase();
  const isInternalUserPage = p.includes('user_home_page') || 
                             p.includes('user_team_details') || 
                             p.includes('user_expense_list') || 
                             p.includes('user_create_team');
  
  if (isInternalUserPage) {
    const fab = document.createElement('a');
    fab.href = './add_expense_page.html';
    fab.className = 'fixed bottom-6 right-6 w-14 h-14 bg-[#00FF9F] text-[#0B0F14] rounded-full flex items-center justify-center text-2xl shadow-[0_0_20px_rgba(0,255,159,0.4)] hover:scale-110 transition-transform duration-300 z-50 group';
    fab.innerHTML = `
      <i class="fa-solid fa-plus"></i>
      <div class="absolute right-16 bg-[#151C26] text-white text-sm px-3 py-1 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none border border-gray-700">Add Expense</div>
    `;
    document.body.appendChild(fab);
  }
});
