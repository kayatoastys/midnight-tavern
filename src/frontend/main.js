const API = '/api';

// ── STATE ──────────────────────────────────────────────────────────────────
let currentUser = null;
let allQuests   = [];
let allItems    = [];

// ── TOAST ──────────────────────────────────────────────────────────────────
function toast(msg, type = '') {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.className = `toast show ${type}`;
  clearTimeout(el._t);
  el._t = setTimeout(() => { el.className = 'toast'; }, 3000);
}

// ── NAVIGATION ─────────────────────────────────────────────────────────────
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`page-${btn.dataset.page}`).classList.add('active');
  });
});

// ── USER SELECT ────────────────────────────────────────────────────────────
const userSelect = document.getElementById('user-select');

async function loadUsers() {
  try {
    const res = await fetch(`${API}/users`);
    const users = await res.json();
    userSelect.innerHTML = users.map(u =>
      `<option value="${u.id}">${u.username} (${u.class})</option>`
    ).join('');
    await selectUser(users[0].id);
  } catch {
    toast('Could not load users', 'error');
  }
}

userSelect.addEventListener('change', async () => {
  const targetId = Number(userSelect.value);
  const targetUsername = userSelect.options[userSelect.selectedIndex].text.split(' (')[0];

  if (targetUsername === 'guest') {
    await selectUser(targetId);
    toast('Browsing as guest', '');
    return;
  }

  const password = prompt(`Enter password for ${targetUsername}:`);

  if (password === null) {
    if (currentUser) userSelect.value = currentUser.id;
    return;
  }

  try {
    const res = await fetch(`${API}/users/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: targetUsername, password }),
    });
    const data = await res.json();

    if (!res.ok) {
      toast(data.error?.message || 'Login failed', 'error');
      if (currentUser) userSelect.value = currentUser.id;
      return;
    }

    currentUser = data;
    renderProfile();
    renderInventory();
    renderShop(document.querySelector('.shop-filter.active')?.dataset.type || '');
    renderQuests();
    toast(`Welcome back, ${currentUser.username}!`, 'success');
  } catch {
    toast('Could not log in', 'error');
    if (currentUser) userSelect.value = currentUser.id;
  }
});

async function selectUser(id) {
  try {
    const res = await fetch(`${API}/users/${id}`);
    currentUser = await res.json();
    renderProfile();
    renderInventory();
    renderShop(document.querySelector('.shop-filter.active')?.dataset.type || '');
    renderQuests();
  } catch {
    toast('Could not load user', 'error');
  }
}

// ── PROFILE ────────────────────────────────────────────────────────────────
function rankIcon(rank) {
  if (rank?.includes('Mythic'))  return '🐱‍👤';
  if (rank?.includes('Gold'))    return '🐱‍🏍';
  if (rank?.includes('Silver'))  return '🐱‍💻';
  return '🐱';
}

function xpForNextLevel(level) { return level * 100; }

function renderProfile() {
  if (!currentUser) return;
  const u = currentUser;
  const xpNeeded = xpForNextLevel(u.level);
  const xpIntoLevel = u.xp % xpNeeded;
  const xpPct = Math.min(100, Math.round((xpIntoLevel / xpNeeded) * 100));

  document.getElementById('profile-content').innerHTML = `
    <div class="rank-banner">
      <span class="rank-icon">${rankIcon(u.guildRank)}</span>
      <div>
        <div class="rank-name">${u.guildRank}</div>
        <div class="rank-class">${u.class}</div>
      </div>
    </div>
    <div class="profile-grid">
      <div class="stat-card">
        <div class="stat-label">Adventurer</div>
        <div class="stat-value">${u.username}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Level</div>
        <div class="stat-value">${u.level}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Gold</div>
        <div class="stat-value">🪙 ${u.gold}</div>
      </div>
      <div class="stat-card">
        <div class="stat-label">Total XP</div>
        <div class="stat-value">${u.xp}</div>
        <div class="stat-sub">${xpNeeded - xpIntoLevel} xp to next level</div>
      </div>
    </div>
    <div class="xp-bar-wrap">
      <div class="xp-bar-label">
        <span>Level ${u.level}</span>
        <span>${xpIntoLevel} / ${xpNeeded} XP</span>
      </div>
      <div class="xp-bar-track">
        <div class="xp-bar-fill" style="width: ${xpPct}%"></div>
      </div>
    </div>
  `;
}

// ── QUESTS ─────────────────────────────────────────────────────────────────
async function loadQuests(difficulty = '') {
  try {
    const url = difficulty ? `${API}/quests?difficulty=${difficulty}` : `${API}/quests`;
    const res = await fetch(url);
    allQuests = await res.json();
    renderQuests();
  } catch {
    toast('Could not load quests', 'error');
  }
}

async function renderQuests() {
  const container = document.getElementById('quests-list');
  if (!allQuests.length) {
    container.innerHTML = '<p class="placeholder">No quests available.</p>';
    return;
  }

  // Fetch user's quest log once, use for both sections
  let userQuestLog = [];
  if (currentUser && currentUser.username !== 'guest') {
    try {
      const res = await fetch(`${API}/quests/user/${currentUser.id}`);
      userQuestLog = await res.json();
    } catch { /* silently ignore */ }
  }

  const activeQuests = userQuestLog.filter(q => q.status === 'active');
  const takenQuestIds = new Set(userQuestLog.map(q => q.questId));

  const activeSection = activeQuests.length ? `
    <div class="active-quests-section">
      <h2 class="active-quests-title">⚔️ In Progress</h2>
      <div class="quest-grid">
        ${activeQuests.map(activeQuestCard).join('')}
      </div>
    </div>
  ` : '';

  container.innerHTML = `
    ${activeSection}
    <h2 class="active-quests-title" style="margin-bottom: 1rem;">📜 Available Quests</h2>
    <div class="quest-grid">${allQuests.map(q => questCard(q, takenQuestIds)).join('')}</div>
  `;

  container.querySelectorAll('.accept-btn').forEach(btn => {
    btn.addEventListener('click', () => acceptQuest(Number(btn.dataset.id)));
  });
  container.querySelectorAll('.complete-btn').forEach(btn => {
    btn.addEventListener('click', () => completeQuest(Number(btn.dataset.id)));
  });
}

function questCard(q, takenQuestIds = new Set()) {
  const locked = currentUser && q.requiredLevel > currentUser.level;
  const taken = takenQuestIds.has(q.id);

  if (taken) {
    return `
      <div class="quest-card quest-taken">
        <div class="quest-name">${q.questName}</div>
        <div class="quest-meta">
          <span class="diff-badge diff-${q.difficulty}">${q.difficulty}</span>
          <span class="req-level">Lv. ${q.requiredLevel}+</span>
        </div>
        <div class="quest-rewards">
          <span class="reward">⚡ ${q.xpReward} XP</span>
          <span class="reward">🪙 ${q.goldReward} Gold</span>
        </div>
        <button class="accept-btn" disabled>✅ Already accepted</button>
      </div>
    `;
  }

  return `
    <div class="quest-card">
      <div class="quest-name">${q.questName}</div>
      <div class="quest-meta">
        <span class="diff-badge diff-${q.difficulty}">${q.difficulty}</span>
        <span class="req-level">Lv. ${q.requiredLevel}+</span>
      </div>
      <div class="quest-rewards">
        <span class="reward">⚡ ${q.xpReward} XP</span>
        <span class="reward">🪙 ${q.goldReward} Gold</span>
      </div>
      <button class="accept-btn" data-id="${q.id}" ${locked ? 'disabled' : ''}>
        ${locked ? `🔒 Requires Lv. ${q.requiredLevel}` : 'Accept Quest'}
      </button>
    </div>
  `;
}

function activeQuestCard(q) {
  return `
    <div class="quest-card active-quest">
      <div class="quest-name">${q.questName}</div>
      <div class="quest-meta">
        <span class="diff-badge diff-${q.difficulty}">${q.difficulty}</span>
        <span class="req-level">Lv. ${q.requiredLevel}+</span>
      </div>
      <div class="quest-rewards">
        <span class="reward">⚡ ${q.xpReward} XP</span>
        <span class="reward">🪙 ${q.goldReward} Gold</span>
      </div>
      <button class="complete-btn" data-id="${q.questId}">
        ✅ Complete Quest
      </button>
    </div>
  `;
}

async function acceptQuest(questId) {
  if (!currentUser) return toast('Select an adventurer first', 'error');
  try {
    const res = await fetch(`${API}/quests/${questId}/accept`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: currentUser.id }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || 'Failed');
    toast(`Quest accepted! Good luck, ${currentUser.username}.`, 'success');
    await renderQuests();
  } catch (e) {
    toast(e.message, 'error');
  }
}

async function completeQuest(questId) {
  if (!currentUser) return toast('Select an adventurer first', 'error');
  try {
    const res = await fetch(`${API}/quests/${questId}/complete`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: currentUser.id }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || 'Failed');

    let msg = `✅ ${data.message} +${data.xpGained} XP, +${data.goldGained} Gold`;
    if (data.levelUp) msg += ` 🎉 Level up! Now level ${data.levelUp.newLevel}`;
    if (data.lootDrop) msg += ` 🎲 Loot: ${data.lootDrop.rarityTier} ${data.lootDrop.itemName}!`;
    toast(msg, 'success');

    await selectUser(currentUser.id);
    await renderQuests();
  } catch (e) {
    toast(e.message, 'error');
  }
}

// Quest filters
document.querySelectorAll('.filter-btn[data-diff]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn[data-diff]').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    loadQuests(btn.dataset.diff);
  });
});

// ── SHOP ───────────────────────────────────────────────────────────────────
async function loadShop() {
  try {
    const res = await fetch(`${API}/shop/items`);
    allItems = await res.json();
    renderShop('');
  } catch {
    toast('Could not load shop', 'error');
  }
}

function renderShop(type) {
  const filtered = type ? allItems.filter(i => i.itemType === type) : allItems;
  const container = document.getElementById('shop-list');
  if (!filtered.length) {
    container.innerHTML = '<p class="placeholder">No items available.</p>';
    return;
  }
  container.innerHTML = `<div class="shop-grid">${filtered.map(shopCard).join('')}</div>`;
  container.querySelectorAll('.buy-btn').forEach(btn => {
    btn.addEventListener('click', () => buyItem(Number(btn.dataset.id)));
  });
}

function shopCard(item) {
  const canAfford = currentUser && currentUser.gold >= item.price;
  return `
    <div class="shop-card">
      <div class="item-name">${item.itemName}</div>
      <span class="item-type-badge">${item.itemType}</span>
      <div class="item-stat-range">
        Stat roll: <span>${item.minStat} – ${item.maxStat}</span>
      </div>
      <div class="item-price">🪙 ${item.price}</div>
      <button class="buy-btn" data-id="${item.id}" ${!canAfford ? 'disabled' : ''}>
        ${!canAfford ? 'Not enough gold' : 'Buy'}
      </button>
    </div>
  `;
}

async function buyItem(itemId) {
  if (!currentUser) return toast('Select an adventurer first', 'error');
  try {
    const res = await fetch(`${API}/shop/buy`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId: currentUser.id, itemId }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || 'Purchase failed');
    toast(`🎲 You received a ${data.rarityTier} item with +${data.rolledStat} stat!`, 'success');
    await selectUser(currentUser.id);
    renderShop(document.querySelector('.shop-filter.active')?.dataset.type || '');
  } catch (e) {
    toast(e.message, 'error');
  }
}

// Shop filters
document.querySelectorAll('.shop-filter').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.shop-filter').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    renderShop(btn.dataset.type);
  });
});

// ── INVENTORY ──────────────────────────────────────────────────────────────
async function renderInventory(rarity = '') {
  if (!currentUser) return;
  try {
    const url = rarity
      ? `${API}/inventory/${currentUser.id}?rarity=${rarity}`
      : `${API}/inventory/${currentUser.id}`;
    const res = await fetch(url);
    const items = await res.json();
    const container = document.getElementById('inventory-list');
    if (!items.length) {
      container.innerHTML = '<p class="placeholder">No items yet — visit the shop or complete quests!</p>';
      return;
    }
    container.innerHTML = `<div class="inv-grid">${items.map(invCard).join('')}</div>`;
  } catch {
    document.getElementById('inventory-list').innerHTML = '<p class="placeholder">Could not load inventory.</p>';
  }
}

function invCard(inst) {
  return `
    <div class="inv-card ${inst.rarityTier}">
      <div class="item-name">${inst.itemName}</div>
      <span class="rarity-badge ${inst.rarityTier}">${inst.rarityTier}</span>
      <div class="inv-stat">+${inst.rolledStat}</div>
      <div class="item-type-badge">${inst.itemType}</div>
      <div class="inv-source">${inst.source === 'quest_drop' ? '⚔️ Quest drop' : '🛒 Purchased'}</div>
    </div>
  `;
}

// Inventory filters
document.querySelectorAll('.inv-filter').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.inv-filter').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    renderInventory(btn.dataset.rarity);
  });
});

// ── BOOT ───────────────────────────────────────────────────────────────────
await loadUsers();
await loadQuests();
await loadShop();