(() => {
  'use strict';
  const dialog = document.getElementById('bus-dialog');
  const form = document.getElementById('bus-form');
  if (!dialog || !form) return;
  const triggers = [...document.querySelectorAll('[data-bus-open]')];
  const closeButton = dialog.querySelector('[data-bus-close]');
  const name = document.getElementById('bus-name');
  const count = document.getElementById('bus-count');
  const countField = dialog.querySelector('[data-bus-count-field]');
  const returnFields = dialog.querySelector('[data-bus-return-fields]');
  const returnYes = document.getElementById('bus-return-yes');
  const returnNo = document.getElementById('bus-return-no');
  const returnCount = document.getElementById('bus-return-count');
  const returnCountField = dialog.querySelector('[data-bus-return-count-field]');
  const submit = document.getElementById('bus-submit');
  const lookup = document.getElementById('bus-lookup');
  const result = document.getElementById('bus-result');
  const status = document.getElementById('bus-status');
  let opener;

  function syncReturnFields() {
    const checking = form.dataset.mode === 'lookup';
    const busy = form.getAttribute('aria-busy') === 'true';
    const usingReturn = returnYes.checked;
    returnFields.hidden = checking;
    returnYes.required = !checking;
    returnNo.required = !checking;
    returnYes.disabled = busy || checking;
    returnNo.disabled = busy || checking;
    returnCountField.hidden = checking || !usingReturn;
    returnCount.required = !checking && usingReturn;
    returnCount.disabled = busy || checking || !usingReturn;
  }

  function open(mode, trigger) {
    opener = trigger;
    // Keep a request already in progress in its original mode if reopened.
    if (form.getAttribute('aria-busy') !== 'true') {
      const checking = mode === 'lookup';
      form.dataset.mode = checking ? 'lookup' : 'apply';
      dialog.dataset.mode = form.dataset.mode;
      document.getElementById('bus-dialog-title').textContent = checking ? '신청 내역 확인' : '버스 탑승 신청';
      document.getElementById('bus-dialog-intro').textContent = checking
        ? '신청하셨던 이름을 입력해 주세요.'
        : '갈 때와 돌아올 때의 탑승 인원을 알려주세요.';
      countField.hidden = checking;
      dialog.querySelectorAll('[data-bus-apply-only]').forEach(element => { element.hidden = checking; });
      submit.hidden = checking;
      lookup.hidden = !checking;
      result.hidden = true;
      lookup.setAttribute('aria-expanded', 'false');
      status.textContent = '';
      name.removeAttribute('aria-invalid');
      count.removeAttribute('aria-invalid');
      returnYes.removeAttribute('aria-invalid');
      returnNo.removeAttribute('aria-invalid');
      returnCount.removeAttribute('aria-invalid');
    }
    syncReturnFields();
    triggers.forEach(button => button.setAttribute('aria-expanded', String(button === trigger)));
    document.documentElement.classList.add('bus-dialog-open');
    if (!dialog.open) dialog.showModal();
    if (!name.disabled) name.focus({preventScroll: true});
  }

  triggers.forEach(button => button.addEventListener('click', () => open(button.dataset.busOpen, button)));
  [returnYes, returnNo].forEach(input => input.addEventListener('change', syncReturnFields));
  form.addEventListener('bus:return-state', syncReturnFields);
  closeButton.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    document.documentElement.classList.remove('bus-dialog-open');
    triggers.forEach(button => button.setAttribute('aria-expanded', 'false'));
    opener?.focus({preventScroll: true});
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });

  // Enter in lookup mode must read the saved response, never submit a new count.
  form.addEventListener('submit', event => {
    if (form.dataset.mode !== 'lookup') return;
    event.preventDefault();
    event.stopImmediatePropagation();
    lookup.click();
  }, true);
  form.addEventListener('keydown', event => {
    if (form.dataset.mode !== 'lookup' || event.key !== 'Enter' || event.isComposing || event.target.tagName !== 'INPUT') return;
    event.preventDefault();
    lookup.click();
  });
  syncReturnFields();
})();
