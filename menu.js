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
