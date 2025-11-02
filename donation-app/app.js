(function(){
  const DEFAULT_ITEMS = [
    { id: 'canned-beans', name: 'Canned Beans', category: 'Food', description: 'Protein-rich canned beans.', available: 120 },
    { id: 'rice', name: 'Rice (1kg bags)', category: 'Food', description: 'Staple grain, 1kg bags.', available: 80 },
    { id: 'blankets', name: 'Blankets', category: 'Household', description: 'Warm blankets for cold weather.', available: 35 },
    { id: 'jackets', name: 'Winter Jackets', category: 'Clothing', description: 'Adult and children sizes.', available: 22 },
    { id: 'toothpaste', name: 'Toothpaste', category: 'Hygiene', description: 'Fluoride toothpaste tubes.', available: 150 },
    { id: 'soap', name: 'Soap Bars', category: 'Hygiene', description: 'Mild, unscented preferred.', available: 95 },
  ];

  const STORAGE_KEY = 'donation-center-items.v1';

  function loadItems(){
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(DEFAULT_ITEMS);
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return structuredClone(DEFAULT_ITEMS);
      return parsed;
    } catch (e) {
      return structuredClone(DEFAULT_ITEMS);
    }
  }

  function saveItems(items){
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }

  function formatNumber(n){
    return new Intl.NumberFormat(undefined).format(n);
  }

  function debounce(fn, ms){
    let t; return (...args)=>{ clearTimeout(t); t=setTimeout(()=>fn(...args), ms); };
  }

  function createQtyTooltip(text){
    const span = document.createElement('span');
    span.className = 'tooltip';
    span.tabIndex = 0;
    span.setAttribute('aria-label', 'Tooltip: ' + text);
    span.textContent = 'ℹ';
    const tip = document.createElement('span');
    tip.className = 'tooltip-text';
    tip.textContent = text;
    span.appendChild(tip);
    return span;
  }

  function renderAvailableItems(container, items, onUpdated){
    container.innerHTML = '';
    for (const item of items){
      const card = document.createElement('article');
      card.className = 'card';

      const title = document.createElement('h4');
      title.textContent = item.name;

      const desc = document.createElement('p');
      desc.className = 'desc';
      desc.textContent = item.description || '';

      const meta = document.createElement('div');
      meta.className = 'meta';
      const left = document.createElement('span');
      left.innerHTML = `<span class="num-badge" title="Total available now">${formatNumber(item.available)}</span> available`;
      const br = document.createElement('br');

      const qtyWrap = document.createElement('div');
      qtyWrap.className = 'qty';
      const label = document.createElement('label');
      label.textContent = 'Picked up';
      label.style.color = 'var(--muted)';

      const tooltip = createQtyTooltip(`Choose a quantity up to ${item.available}.`);

      const input = document.createElement('input');
      input.type = 'number';
      input.inputMode = 'numeric';
      input.min = '1';
      input.step = '1';
      input.max = String(item.available);
      input.placeholder = 'e.g., 2';
      input.title = `Choose a quantity up to ${item.available}.`;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn primary';
      btn.textContent = 'Update';

      const note = document.createElement('small');
      note.className = 'status';

      btn.addEventListener('click', () => {
        const n = parseInt(input.value, 10);
        if (!Number.isFinite(n) || n < 1){
          note.textContent = 'Enter a valid quantity (>=1).';
          note.className = 'status error';
          return;
        }
        if (n > item.available){
          note.textContent = `Only ${item.available} available.`;
          note.className = 'status error';
          return;
        }
        item.available -= n;
        saveItems(loadItems().map(it => it.id === item.id ? { ...it, available: item.available } : it));
        note.textContent = `Subtracted ${n}.`;
        note.className = 'status success';
        if (typeof onUpdated === 'function') onUpdated();
      });

      qtyWrap.append(label, tooltip, input, btn);
      meta.append(left, br, qtyWrap);

      card.append(title, desc, meta, note);
      container.appendChild(card);
    }
  }

  function renderInventoryTable(tbody, items, { onEdit, onDelete } = {}){
    tbody.innerHTML = '';
    for (const item of items){
      const tr = document.createElement('tr');
      const tdName = document.createElement('td'); tdName.textContent = item.name;
      const tdQty = document.createElement('td'); tdQty.textContent = formatNumber(item.available); tdQty.className='num';
      const tdCat = document.createElement('td'); tdCat.textContent = item.category || '';
      const tdActions = document.createElement('td');
      const editBtn = document.createElement('button'); editBtn.type='button'; editBtn.className='btn'; editBtn.textContent='Update';
      const delBtn = document.createElement('button'); delBtn.type='button'; delBtn.className='btn'; delBtn.textContent='Delete';
      editBtn.addEventListener('click', ()=> onEdit && onEdit(item));
      delBtn.addEventListener('click', ()=> onDelete && onDelete(item));
      tdActions.append(editBtn, ' ', delBtn);
      tr.append(tdName, tdQty, tdCat, tdActions);
      tbody.appendChild(tr);
    }
  }

  // Page initializers
  window.initAvailablePage = function(){
    const container = document.getElementById('items-list');
    const search = document.getElementById('search');
    if (!container || !search) return;

    let items = loadItems();

    function refreshList(){
      const q = (search.value || '').trim().toLowerCase();
      if (!q){
        renderAvailableItems(container, items, refreshList);
        return;
      }
      const filtered = items.filter(it =>
        it.name.toLowerCase().includes(q) ||
        (it.category||'').toLowerCase().includes(q) ||
        (it.description||'').toLowerCase().includes(q)
      );
      renderAvailableItems(container, filtered, refreshList);
    }

    refreshList();

    const applyFilter = debounce(() => {
      const q = (search.value || '').trim().toLowerCase();
      refreshList();
    }, 120);

    search.addEventListener('input', applyFilter);
  };

  window.initDonorPage = function(){
    const select = document.getElementById('donate-item');
    const qty = document.getElementById('donate-qty');
    const form = document.getElementById('donate-form');
    const msg = document.getElementById('donate-msg');
    const newForm = document.getElementById('new-item-form');
    const newName = document.getElementById('new-name');
    const newCat = document.getElementById('new-category');
    const newDesc = document.getElementById('new-desc');
    const newQty = document.getElementById('new-qty');
    const newMsg = document.getElementById('new-item-msg');
    const resetBtn = document.getElementById('reset-data');
    const tbody = document.getElementById('inventory-body');
    if (!select || !qty || !form || !tbody) return;

    let items = loadItems();

    // Modal elements for Donor page
    const editForm = document.getElementById('edit-form');
    const editId = document.getElementById('edit-id');
    const editName = document.getElementById('edit-name');
    const editCat = document.getElementById('edit-category');
    const editDesc = document.getElementById('edit-desc');
    const editQty = document.getElementById('edit-qty');
    const modalEl = document.getElementById('edit-modal');

    function openModal(el){ if (el){ el.setAttribute('aria-hidden','false'); el.classList.add('is-open'); } }
    function closeModal(el){ if (el){ el.setAttribute('aria-hidden','true'); el.classList.remove('is-open'); } }
    modalEl?.addEventListener('click', (e)=>{ if (e.target?.dataset?.close){ closeModal(modalEl); } });
    editForm?.querySelectorAll('[data-close]')?.forEach(btn=> btn.addEventListener('click', ()=> closeModal(modalEl)));

    function refreshUI(){
      // populate select
      select.innerHTML = '';
      for (const it of items){
        const opt = document.createElement('option');
        opt.value = it.id; opt.textContent = it.name;
        select.appendChild(opt);
      }
      // max hint on qty
      qty.placeholder = 'e.g., 5';
      // render table
      renderInventoryTable(tbody, items, {
        onEdit: (item)=>{
          if (!modalEl) return;
          editId.value = item.id;
          editName.value = item.name;
          editCat.value = item.category || '';
          editDesc.value = item.description || '';
          editQty.value = String(item.available);
          openModal(modalEl);
        },
        onDelete: (item)=>{
          if (confirm(`Delete "${item.name}"? This cannot be undone.`)){
            items = items.filter(it => it.id !== item.id);
            saveItems(items);
            refreshUI();
            msg.textContent = `Deleted ${item.name}.`;
            msg.className = 'status success';
          }
        }
      });
    }

    refreshUI();

    form.addEventListener('submit', (e)=>{
      e.preventDefault();
      const id = select.value;
      const n = parseInt(qty.value, 10);
      if (!id || !Number.isFinite(n) || n < 1){
        msg.textContent = 'Please enter a valid quantity (1 or more).';
        msg.className = 'status error';
        return;
      }
      const item = items.find(it => it.id === id);
      if (!item){
        msg.textContent = 'Selected item not found.';
        msg.className = 'status error';
        return;
      }
      item.available += n;
      saveItems(items);
      refreshUI();
      form.reset();
      msg.textContent = `Added ${n} to ${item.name}. Thank you!`;
      msg.className = 'status success';
    });

    // Handle new item creation
    function slugify(name){
      return (name || '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    }

    newForm?.addEventListener('submit', (e)=>{
      e.preventDefault();
      const name = (newName?.value || '').trim();
      const category = (newCat?.value || '').trim();
      const description = (newDesc?.value || '').trim();
      let initial = parseInt(newQty?.value, 10);
      if (!Number.isFinite(initial) || initial < 0) initial = 0;

      if (!name || !category){
        if (newMsg){ newMsg.textContent = 'Name and category are required.'; newMsg.className = 'status error'; }
        return;
      }

      let baseId = slugify(name);
      if (!baseId) baseId = 'item';
      let id = baseId;
      let i = 2;
      while (items.some(it => it.id === id)){
        id = `${baseId}-${i++}`;
      }

      const newItem = {
        id,
        name,
        category,
        description,
        available: initial
      };

      items.push(newItem);
      saveItems(items);
      refreshUI();
      newForm.reset();
      if (newMsg){ newMsg.textContent = `Created “${name}” in ${category} with quantity ${initial}.`; newMsg.className = 'status success'; }
    });

    // Handle edit save
    editForm?.addEventListener('submit', (e)=>{
      e.preventDefault();
      const id = editId.value;
      const name = (editName.value||'').trim();
      const category = (editCat.value||'').trim();
      const description = (editDesc.value||'').trim();
      let available = parseInt(editQty.value, 10);
      if (!Number.isFinite(available) || available < 0) available = 0;
      const idx = items.findIndex(it => it.id === id);
      if (idx === -1){ closeModal(modalEl); return; }
      items[idx] = { ...items[idx], name, category, description, available };
      saveItems(items);
      refreshUI();
      closeModal(modalEl);
      msg.textContent = `Updated ${name}.`;
      msg.className = 'status success';
    });

    resetBtn?.addEventListener('click', ()=>{
      items = structuredClone(DEFAULT_ITEMS);
      saveItems(items);
      refreshUI();
      msg.textContent = 'Demo data reset.';
      msg.className = 'status';
    });
  };
})();
