const groups = [...document.querySelectorAll('.group')];
const navigation = [...document.querySelectorAll('[data-group]')];
function selectGroup(id) {
  for (const group of groups) group.hidden = group.id !== id;
  for (const link of navigation) {
    if (link.dataset.group === id) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
}
function followHash() {
  const target = document.getElementById(location.hash.slice(1));
  const group = target?.closest('.group');
  if (group) {
    selectGroup(group.id);
    (target === group ? document.getElementById('menu') : target).scrollIntoView();
  } else if (!groups.some(group => !group.hidden) || groups.every(group => !group.hidden)) {
    selectGroup('diner');
  }
}
for (const link of navigation) {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    followHash();
  });
}
for (const select of document.querySelectorAll('aside select')) {
  select.addEventListener('change', () => {
    if (select.value) {
      location.hash = select.value;
      document.getElementById(select.value).scrollIntoView();
      select.selectedIndex = 0;
    }
  });
}
window.addEventListener('hashchange', followHash);
followHash();

const message = document.getElementById('message');
function updateRecipients() {
  for (const link of document.querySelectorAll('.recipient')) {
    const body = message.value.trim();
    const greeting = 'Hi ' + link.dataset.name + ', here’s my feedback for Mowgley’s.';
    link.href = 'https://wa.me/' + link.dataset.number + '?text=' + encodeURIComponent(body ? greeting + '\n\n' + body : greeting);
  }
}
message.addEventListener('input', updateRecipients);
window.addEventListener('pageshow', updateRecipients);

// Read names and prices directly from the menu so the order form follows menu edits.
const catalog = new Map();
const cart = new Map();
const dishSelect = document.getElementById('order-item');
for (const section of document.querySelectorAll('.entries .section')) {
  const group = document.createElement('optgroup');
  group.label = section.querySelector('h3').textContent;
  for (const [index, row] of [...section.querySelectorAll('li .item')].entries()) {
    const id = section.id + '-' + index;
    const name = row.querySelector('h4').textContent;
    const priceLabel = row.querySelector('b').textContent.trim();
    const price = /^R\d+$/.test(priceLabel) ? Number(priceLabel.slice(1)) : null;
    catalog.set(id, { name, category: group.label, price });
    group.append(new Option(name + ' · ' + priceLabel, id));
  }
  dishSelect.append(group);
}
const picker = document.getElementById('order-picker');
const qtyField = document.getElementById('order-qty');
const basket = document.getElementById('basket');
const basketStatus = document.getElementById('basket-status');
const deliveryForm = document.getElementById('delivery-form');
const guestName = document.getElementById('delivery-name');
const address = document.getElementById('delivery-address');
const notes = document.getElementById('delivery-notes');
function orderTotals() {
  let subtotal = 0;
  let needsQuote = false;
  for (const [id, quantity] of cart) {
    const { price } = catalog.get(id);
    if (price === null) needsQuote = true;
    else subtotal += price * quantity;
  }
  return { subtotal, needsQuote };
}
function renderOrder() {
  basket.replaceChildren();
  for (const [id, quantity] of cart) {
    const { name, category, price } = catalog.get(id);
    const row = document.createElement('li');
    const item = document.createElement('strong');
    item.textContent = quantity + ' × ' + name;
    const detail = document.createElement('span');
    detail.textContent = category;
    item.append(detail);
    const amount = document.createElement('b');
    amount.textContent = price === null ? 'Price on request' : 'R' + price * quantity;
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = 'Remove';
    remove.setAttribute('aria-label', 'Remove ' + name + ' from ' + category);
    remove.addEventListener('click', () => {
      cart.delete(id);
      renderOrder();
      basketStatus.textContent = name + ' removed.';
      dishSelect.focus();
    });
    row.append(item, amount, remove);
    basket.append(row);
  }
  const { subtotal, needsQuote } = orderTotals();
  document.getElementById('empty-order').hidden = cart.size > 0;
  document.getElementById('subtotal-row').hidden = !cart.size || (needsQuote && subtotal === 0);
  document.getElementById('subtotal').textContent = 'R' + subtotal;
  document.getElementById('unpriced').hidden = !needsQuote;
  document.getElementById('open-order').disabled = !cart.size;
}
picker.addEventListener('submit', event => {
  event.preventDefault();
  const id = dishSelect.value;
  const quantity = (cart.get(id) || 0) + qtyField.valueAsNumber;
  if (!catalog.has(id) || !Number.isSafeInteger(quantity) || quantity < 1) return;
  cart.set(id, quantity);
  renderOrder();
  basketStatus.textContent = quantity + ' × ' + catalog.get(id).name + ' in your order.';
  picker.reset();
});
for (const field of [guestName, address]) {
  field.addEventListener('input', () => field.setCustomValidity(''));
}
deliveryForm.addEventListener('submit', event => {
  if (!cart.size) {
    event.preventDefault();
    dishSelect.focus();
    return;
  }
  for (const field of [guestName, address]) {
    if (!field.value.trim()) {
      event.preventDefault();
      field.setCustomValidity(field === guestName ? 'Enter your name.' : 'Enter your delivery address.');
      field.reportValidity();
      return;
    }
  }
  const lines = ['Hi Tiena, I’d like to order from Mowgley’s for delivery.', ''];
  for (const [id, quantity] of cart) {
    const { name, category, price } = catalog.get(id);
    const amount = price === null ? 'price on request' : 'R' + price * quantity;
    lines.push(quantity + ' × ' + name + ' (' + category + ') — ' + amount);
  }
  const { subtotal, needsQuote } = orderTotals();
  if (subtotal) lines.push('', 'Food & drinks subtotal: R' + subtotal + (needsQuote ? ' (priced items only)' : ''));
  lines.push('', 'Name: ' + guestName.value.trim(), 'Deliver to: ' + address.value.trim());
  if (notes.value.trim()) lines.push('Notes: ' + notes.value.trim());
  lines.push('', 'Please confirm availability, the delivery fee, total and delivery time. Thank you!');
  document.getElementById('order-message').value = lines.join('\n');
});
renderOrder();
document.getElementById('order-ticket').hidden = false;
