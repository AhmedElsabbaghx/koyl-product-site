/*! © 2026 Ahmed Elsabbagh. All rights reserved. */
// The bag: counts per flavour, kept in localStorage. It is a demo and takes no orders.
const $ = (s) => document.querySelector(s),
  key = 'koyl-bag';
let items = {};
try {
  items = JSON.parse(localStorage.getItem(key)) || {};
} catch {}
const dlg = $('#bag'),
  list = $('#bag-list'),
  total = () => Object.values(items).reduce((a, b) => a + b, 0);
// Save the bag and redraw the counter and the list
function draw() {
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {}
  $('#bag-count').textContent = total();
  $('#bag-open').setAttribute(
    'aria-label',
    `Open bag, ${total()} ${total() === 1 ? 'can' : 'cans'}`,
  );
  list.replaceChildren(
    ...Object.entries(items)
      .filter(([, n]) => n > 0)
      .map(([name, n]) => {
        const li = document.createElement('li'),
          q = document.createElement('div'),
          s = document.createElement('span'),
          out = document.createElement('output');
        s.textContent = name;
        out.textContent = n;
        const b = (t, d) => {
          const x = document.createElement('button');
          x.type = 'button';
          x.textContent = t;
          x.setAttribute('aria-label', (d > 0 ? 'Add one ' : 'Remove one ') + name);
          x.onclick = () => {
            items[name] = Math.min(99, items[name] + d);
            if (items[name] < 1) delete items[name];
            draw();
          };
          return x;
        };
        q.append(b('−', -1), out, b('+', 1));
        li.append(s, q);
        return li;
      }),
  );
  $('#bag-empty').hidden = total() > 0;
  $('#checkout').hidden = !total();
  $('#bag-note').textContent = '';
}
$('#bag-open').onclick = () => dlg.showModal();
$('#bag-close').onclick = () => dlg.close();
dlg.addEventListener('click', (e) => {
  if (e.target === dlg) dlg.close();
});
$('#checkout').onclick = () => {
  $('#bag-note').textContent =
    'Checkout opens with the first batch. Your bag stays saved on this device.';
};
export const bag = {
  add(name) {
    items[name] = Math.min(99, (items[name] || 0) + 1);
    draw();
    dlg.showModal();
  },
};
draw();
