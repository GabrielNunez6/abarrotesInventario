/* Sistema B+ completo (LocalStorage)
Data:
data = { products:[], entries:[], exits:[] }
*/
const STORAGE_KEY = 'inventoryApp_v2_gabo';
let data = loadData();

// utils
function uid(){ return 'id-' + Date.now() + '-' + Math.floor(Math.random()*9000); }
function saveData(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); renderAll(); }
function loadData(){ const raw = localStorage.getItem(STORAGE_KEY); if(!raw) return {products:[], entries:[], exits:[]}; try{return JSON.parse(raw)}catch(e){return {products:[], entries:[], exits:[]}} }
function formatMoney(n){ return Number(n||0).toFixed(2); }
function escapeHtml(text){ return String(text||'').replace(/[&<>"']/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;"}[s])); }

// DOM
const tbody = document.querySelector('#tblInventory tbody');
const totalProductsEl = document.getElementById('totalProducts');
const totalValueEl = document.getElementById('totalValue');
const statProducts = document.getElementById('statProducts');
const statExist = document.getElementById('statExist');
const statLow = document.getElementById('statLow');
const searchInput = document.getElementById('search');
const filterSelect = document.getElementById('filter');
const sortSelect = document.getElementById('sort');

// compute/calc
function calculateTotals(){
  const prods = data.products;
  const totalProducts = prods.length;
  let totalValue = 0;
  let totalExist = 0;
  let lowCount = 0;
  prods.forEach(p=>{ totalValue += (Number(p.buy || 0) * Number(p.stock || 0)); totalExist += Number(p.stock || 0); if(Number(p.stock || 0) < Number(p.minStock || 0)) lowCount++; });
  totalProductsEl.textContent = totalProducts;
  totalValueEl.textContent = formatMoney(totalValue);
  statProducts.textContent = totalProducts;
  statExist.textContent = totalExist;
  statLow.textContent = lowCount;
}

function renderAll(){
  const q = (searchInput.value || '').trim().toLowerCase();
  const filter = filterSelect.value;
  const sort = sortSelect.value;

  tbody.innerHTML = '';
  let list = data.products.slice();

  // filtering
  if(filter === 'below') list = list.filter(p => Number(p.stock||0) < Number(p.minStock||0));
  if(filter === 'zero') list = list.filter(p => Number(p.stock||0) <= 0);

  // search
  if(q) list = list.filter(p => p.name.toLowerCase().includes(q) || (p.id && p.id.toLowerCase().includes(q)));

  // sort
  if(sort === 'name') list.sort((a,b)=> a.name.localeCompare(b.name));
  if(sort === 'stock_desc') list.sort((a,b)=> Number(b.stock) - Number(a.stock));
  if(sort === 'stock_asc') list.sort((a,b)=> Number(a.stock) - Number(b.stock));
  if(sort === 'value_desc') list.sort((a,b)=> (Number(b.buy||0)*Number(b.stock||0)) - (Number(a.buy||0)*Number(a.stock||0)));

  list.forEach(p=>{
    const tr = document.createElement('tr');
    const val = Number(p.buy || 0) * Number(p.stock || 0);
    tr.innerHTML = `
      <td><strong>${escapeHtml(p.name)}</strong><div class="small-muted">${p.id}</div></td>
      <td class="small">$${formatMoney(p.buy)}</td>
      <td class="small">$${formatMoney(p.sell)}</td>
      <td class="small">${Number(p.stock || 0)}</td>
      <td class="small">${Number(p.minStock || 0)}</td>
      <td class="small">$${formatMoney(val)}</td>
      <td class="small actions">
        <button data-id="${p.id}" class="edit btn ghost">Editar</button>
        <button data-id="${p.id}" class="entry btn">+Entrada</button>
        <button data-id="${p.id}" class="exit btn ghost">-Salida</button>
        <button data-id="${p.id}" class="del btn danger">Eliminar</button>
      </td>
    `;
    if(Number(p.stock||0) < Number(p.minStock||0)){
      const badge = document.createElement('div'); badge.className='badge low'; badge.style.marginTop='8px'; badge.textContent='BAJO'; tr.querySelector('td').appendChild(badge);
    } else {
      const badge = document.createElement('div'); badge.className='badge ok'; badge.style.marginTop='8px'; badge.textContent='OK'; tr.querySelector('td').appendChild(badge);
    }
    tbody.appendChild(tr);
  });

  calculateTotals();
  attachRowEvents();
}

// row events
function attachRowEvents(){
  document.querySelectorAll('.edit').forEach(btn=> btn.onclick = ()=> openEditProduct(btn.dataset.id));
  document.querySelectorAll('.entry').forEach(btn=> btn.onclick = ()=> openAddEntry(btn.dataset.id));
  document.querySelectorAll('.exit').forEach(btn=> btn.onclick = ()=> openAddExit(btn.dataset.id));
  document.querySelectorAll('.del').forEach(btn=> btn.onclick = ()=> {
    if(confirm('Eliminar producto y su historial?')) {
      data.products = data.products.filter(p=> p.id !== btn.dataset.id);
      data.entries = data.entries.filter(en=> en.productId !== btn.dataset.id);
      data.exits = data.exits.filter(ex=> ex.productId !== btn.dataset.id);
      saveData();
    }
  });
}

// modal
const modal = document.getElementById('modal');
const modalBody = document.getElementById('modalBody');
const modalTitle = document.getElementById('modalTitle');
document.getElementById('modalClose').onclick = () => closeModal();
modal.onclick = (e) => { if(e.target === modal) closeModal(); }
function openModal(title, el){ modalTitle.textContent = title; modalBody.innerHTML=''; modalBody.appendChild(el); modal.style.display='flex'; }
function closeModal(){ modal.style.display='none'; }

// forms
function createProductForm(product){
  const wrap = document.createElement('div'); const form = document.createElement('form');
  form.innerHTML = `
    <label>Nombre</label><input name="name" type="text" required />
    <div class="row"><div><label>Precio compra</label><input name="buy" type="number" step="0.01" required /></div><div><label>Precio venta</label><input name="sell" type="number" step="0.01" required /></div></div>
    <div class="row"><div><label>Existencia inicial</label><input name="stock" type="number" required /></div><div><label>Stock mínimo</label><input name="minStock" type="number" value="5" required /></div></div>
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:8px"><button type="submit" class="btn">Guardar</button><button type="button" class="ghost" id="cancel">Cancelar</button></div>
  `;
  form.querySelector('#cancel').onclick = ()=> closeModal();
  if(product){ form.name.value=product.name; form.buy.value=product.buy; form.sell.value=product.sell; form.stock.value=product.stock; form.minStock.value=product.minStock; }
  form.onsubmit = (e)=>{ e.preventDefault(); const obj={ name:form.name.value.trim(), buy:Number(form.buy.value), sell:Number(form.sell.value), stock:Number(form.stock.value), minStock:Number(form.minStock.value) }; if(product){ const p = data.products.find(x=> x.id===product.id); Object.assign(p, obj); } else { data.products.push(Object.assign({id:uid(), createdAt:new Date().toISOString()}, obj)); } saveData(); closeModal(); };
  wrap.appendChild(form); return wrap;
}

function openEditProduct(id){ const p = data.products.find(x=> x.id===id); if(!p) return alert('Producto no encontrado'); openModal('Editar producto', createProductForm(p)); }
function openAddProduct(){ openModal('Nuevo producto', createProductForm(null)); }

// entries/exits
function createEntryForm(defaultProductId){
  const wrap = document.createElement('div'); const form = document.createElement('form');
  const options = data.products.map(p=> `<option value="${p.id}">${escapeHtml(p.name)}</option>`).join('');
  form.innerHTML = `
    <label>Producto</label><select name="productId" required>${options}</select>
    <div class="row"><div><label>Cantidad</label><input name="qty" type="number" step="1" min="1" required /></div><div><label>Fecha</label><input name="date" type="date" value="${new Date().toISOString().slice(0,10)}" required /></div></div>
    <label>Proveedor (opcional)</label><input name="source" type="text" />
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:8px"><button type="submit" class="btn">Registrar entrada</button><button type="button" class="ghost" id="cancel">Cancelar</button></div>
  `;
  form.querySelector('#cancel').onclick = ()=> closeModal();
  if(defaultProductId) form.productId.value = defaultProductId;
  form.onsubmit = (e)=>{ e.preventDefault(); const entry={ id:uid(), productId:form.productId.value, qty:Number(form.qty.value), date:form.date.value, source:form.source.value||'Proveedor' }; const p = data.products.find(x=> x.id===entry.productId); if(!p) return alert('Producto no encontrado'); p.stock = Number(p.stock||0) + Number(entry.qty); data.entries.push(entry); saveData(); closeModal(); };
  wrap.appendChild(form); return wrap;
}

function createExitForm(defaultProductId){
  const wrap = document.createElement('div'); const form = document.createElement('form');
  const options = data.products.map(p=> `<option value="${p.id}">${escapeHtml(p.name)}</option>`).join('');
  form.innerHTML = `
    <label>Producto</label><select name="productId" required>${options}</select>
    <div class="row"><div><label>Cantidad</label><input name="qty" type="number" step="1" min="1" required /></div><div><label>Fecha</label><input name="date" type="date" value="${new Date().toISOString().slice(0,10)}" required /></div></div>
    <label>Tipo</label><select name="type"><option value="venta">Venta</option><option value="merma">Merma</option></select>
    <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:8px"><button type="submit" class="btn">Registrar salida</button><button type="button" class="ghost" id="cancel">Cancelar</button></div>
  `;
  form.querySelector('#cancel').onclick = ()=> closeModal();
  if(defaultProductId) form.productId.value = defaultProductId;
  form.onsubmit = (e)=>{ e.preventDefault(); const ex={ id:uid(), productId:form.productId.value, qty:Number(form.qty.value), date:form.date.value, type:form.type.value }; const p = data.products.find(x=> x.id===ex.productId); if(!p) return alert('Producto no encontrado'); if(Number(p.stock||0) < ex.qty){ if(!confirm('La cantidad registrada excede la existencia. ¿Permitir existencia negativa?')) return; } p.stock = Number(p.stock||0) - Number(ex.qty); data.exits.push(ex); saveData(); closeModal(); };
  wrap.appendChild(form); return wrap;
}

function openAddEntry(defaultId){ if(data.products.length===0) return alert('Agrega un producto primero'); openModal('Registrar entrada', createEntryForm(defaultId)); }
function openAddExit(defaultId){ if(data.products.length===0) return alert('Agrega un producto primero'); openModal('Registrar salida', createExitForm(defaultId)); }

// quick actions
document.getElementById('btnAddProduct').onclick = openAddProduct;
document.getElementById('btnAddEntry').onclick = ()=> openAddEntry();
document.getElementById('btnAddExit').onclick = ()=> openAddExit();

document.getElementById('quickAddProduct').onclick = ()=>{
  const name = prompt('Nombre del producto (rápido):'); if(!name) return;
  const buy = parseFloat(prompt('Precio compra:', '10'))||0; const sell = parseFloat(prompt('Precio venta:', String(buy+5)))||buy+5;
  const stock = parseInt(prompt('Existencia inicial:', '10'))||0;
  data.products.push({id:uid(), name, buy, sell, stock, minStock:5, createdAt:new Date().toISOString()});
  saveData();
};
document.getElementById('quickAddEntry').onclick = ()=>{
  if(data.products.length===0) return alert('No hay productos');
  const product = data.products[0]; const qty = parseInt(prompt(`Cantidad de entrada para "${product.name}":`, '5'))||0;
  product.stock = Number(product.stock||0) + qty;
  data.entries.push({id:uid(), productId:product.id, qty, date:new Date().toISOString().slice(0,10), source:'rapido'}); saveData();
};
document.getElementById('quickAddExit').onclick = ()=>{
  if(data.products.length===0) return alert('No hay productos');
  const product = data.products[0]; const qty = parseInt(prompt(`Cantidad de salida para "${product.name}":`, '1'))||0;
  product.stock = Number(product.stock||0) - qty;
  data.exits.push({id:uid(), productId:product.id, qty, date:new Date().toISOString().slice(0,10), type:'venta'}); saveData();
};
document.getElementById('quickReport').onclick = ()=> window.print();

// export/import/clear
document.getElementById('btnExport').onclick = ()=>{
  const blob = new Blob([JSON.stringify(data, null, 2)], {type:'application/json'});
  const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'inventario_gabo.json'; a.click(); URL.revokeObjectURL(url);
};
document.getElementById('btnExportCSV').onclick = ()=>{
  // build CSV of products
  const rows = [['id','name','buy','sell','stock','minStock','createdAt']];
  data.products.forEach(p=> rows.push([p.id, p.name, p.buy, p.sell, p.stock, p.minStock, p.createdAt]));
  const csv = rows.map(r=> r.map(c=> '"'+String(c).replace(/"/g,'""')+'"').join(',')).join('\n');
  const blob = new Blob([csv], {type:'text/csv'}); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download='inventario_gabo.csv'; a.click(); URL.revokeObjectURL(url);
};
document.getElementById('btnImport').onclick = ()=>{
  const input = document.createElement('input'); input.type='file'; input.accept='application/json';
  input.onchange = e => { const file = e.target.files[0]; if(!file) return; const reader = new FileReader(); reader.onload = ev => { try{ const imported = JSON.parse(ev.target.result); if(!imported.products) return alert('Archivo inválido'); if(confirm('Importar reemplazará los datos actuales. ¿Continuar?')){ data = imported; saveData(); } }catch(err){ alert('Error: '+err.message) } }; reader.readAsText(file); };
  input.click();
};
document.getElementById('btnClear').onclick = ()=> { if(confirm('Eliminar todos los datos guardados localmente?')){ data={products:[], entries:[], exits:[]}; saveData(); } };

// search/filter/sort
searchInput.oninput = debounce(()=> renderAll(),300);
filterSelect.onchange = ()=> renderAll();
sortSelect.onchange = ()=> renderAll();

// helper debounce
function debounce(fn, wait=200){ let t; return (...args)=>{ clearTimeout(t); t=setTimeout(()=>fn(...args), wait); }; }

// initial sample data if empty
function ensureSampleData(){
  if(data.products.length===0){
    data.products.push(
      {id:uid(), name:'Galletas clásicas', buy:8.00, sell:12.00, stock:30, minStock:6, createdAt:new Date().toISOString()},
      {id:uid(), name:'Refresco 600ml', buy:10.50, sell:15.00, stock:18, minStock:8, createdAt:new Date().toISOString()},
      {id:uid(), name:'Arroz 1kg', buy:25.00, sell:32.00, stock:12, minStock:4, createdAt:new Date().toISOString()}
    );
    saveData();
  } else {
    renderAll();
  }
}

// render/initial
ensureSampleData();
renderAll();
