(() => {
  'use strict';
  const form = document.getElementById('bus-form');
  if (!form) return;
  const nameInput = document.getElementById('bus-name');
  const countInput = document.getElementById('bus-count');
  const submit = document.getElementById('bus-submit');
  const lookup = document.getElementById('bus-lookup');
  const status = document.getElementById('bus-status');
  const result = document.getElementById('bus-result');
  const resultName = result.querySelector('[data-bus-result-name]');
  const resultCount = result.querySelector('[data-bus-result-count]');
  // This namespace contains lookup credentials only, never a cached passenger count.
  // Browser-only prototype records are deliberately not read or imported.
  const storageKey = 'yunho-sujeong:bus-survey:remote:v1';
  const uuidPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
  const idPattern = /^r_[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
  const tokenPattern = /^t_[a-f0-9]{64}$/;
  const configured = typeof window.WEDDING_BUS_API_URL === 'string' ? window.WEDDING_BUS_API_URL.trim() : '';
  const endpoint = /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(configured) ? configured : null;
  const pendingMessage = '실제 응답 저장소 연결을 준비 중입니다. 연결 후 신청과 응답 확인을 사용할 수 있습니다.';
  const cleanName = value => value.normalize('NFC').trim().replace(/\s+/gu, ' ');
  const validName = value => typeof value === 'string' && value.length > 0 && [...value].length <= 40 && !/[\u0000-\u001f\u007f]/u.test(value);
  const validCount = value => Number.isInteger(value) && value >= 1 && value <= 50;
  let busy = false;
  form.noValidate = true;

  function tell(message, state = 'success') {
    status.textContent = message;
    status.dataset.state = state;
  }
  function hideResult() {
    result.hidden = true;
    lookup.setAttribute('aria-expanded', 'false');
  }
  function setBusy(value) {
    busy = value;
    nameInput.disabled = value;
    countInput.disabled = value;
    submit.disabled = value || !endpoint;
    lookup.disabled = value || !endpoint;
    form.setAttribute('aria-busy', String(value));
  }
  function requireName() {
    const name = cleanName(nameInput.value);
    if (!validName(name)) {
      nameInput.setAttribute('aria-invalid', 'true');
      tell('신청자 이름을 40자 이내로 입력해 주세요.', 'error');
      nameInput.focus();
      return null;
    }
    nameInput.removeAttribute('aria-invalid');
    nameInput.value = name;
    return name;
  }
  function readReceipts() {
    const serialized = localStorage.getItem(storageKey);
    if (!serialized) return [];
    const value = JSON.parse(serialized);
    if (!value || value.version !== 1 || !Array.isArray(value.receipts)) throw new Error('Receipt storage is invalid');
    if (!value.receipts.every(receipt => receipt && validName(receipt.name) && cleanName(receipt.name) === receipt.name && idPattern.test(receipt.id) && tokenPattern.test(receipt.token))) throw new Error('Receipt storage is invalid');
    return value.receipts.map(receipt => ({name: receipt.name, id: receipt.id, token: receipt.token}));
  }
  function writeReceipts(receipts) {
    localStorage.setItem(storageKey, JSON.stringify({version: 1, receipts}));
  }
  function createReceipt(name) {
    const values = [crypto.randomUUID(), crypto.randomUUID(), crypto.randomUUID()];
    if (!values.every(value => uuidPattern.test(value))) throw new Error('Secure browser identifier is unavailable');
    return {name, id: `r_${values[0]}`, token: `t_${values[1].replaceAll('-', '')}${values[2].replaceAll('-', '')}`};
  }
  function showRecord(record) {
    resultName.textContent = record.name;
    resultCount.textContent = String(record.count);
    result.hidden = false;
    lookup.setAttribute('aria-expanded', 'true');
    result.focus({preventScroll: true});
  }
  function userError(message) {
    const error = new Error(message);
    error.userFacing = true;
    return error;
  }
  async function request(action, receipt, count) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const body = {action, id: receipt.id, token: receipt.token};
      if (action === 'save') Object.assign(body, {name: receipt.name, count});
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {'Content-Type': 'text/plain;charset=utf-8'},
        body: JSON.stringify(body),
        credentials: 'omit',
        redirect: 'follow',
        signal: controller.signal,
      });
      if (!response.ok) throw userError('응답 저장소에 연결하지 못했습니다. 잠시 뒤 다시 시도해 주세요.');
      let payload;
      try { payload = await response.json(); }
      catch (error) {
        if (controller.signal.aborted || error?.name === 'AbortError') throw error;
        throw userError('응답 저장소의 연결 설정을 확인해야 합니다. 잠시 뒤 다시 시도해 주세요.');
      }
      if (payload?.ok !== true) {
        const message = typeof payload?.error === 'string' ? payload.error.trim() : '';
        throw userError(message && message.length <= 240 && !/[\u0000-\u001f\u007f]/u.test(message)
          ? message : '요청을 처리하지 못했습니다. 잠시 뒤 다시 시도해 주세요.');
      }
      const record = payload.record;
      if (!record || record.id !== receipt.id || record.name !== receipt.name || !validCount(record.count)) throw userError('신청 응답을 확인하지 못했습니다. 잠시 뒤 다시 조회해 주세요.');
      return record;
    } catch (error) {
      if (error?.userFacing) throw error;
      if (controller.signal.aborted || error?.name === 'AbortError') throw userError(action === 'save'
        ? '요청 시간이 길어졌습니다. 저장되었을 수 있으니 ‘응답 확인하기’로 확인하거나 같은 이름으로 다시 신청해 주세요.'
        : '응답 확인 시간이 길어졌습니다. 잠시 뒤 다시 확인해 주세요.');
      throw userError(action === 'save'
        ? '연결을 확인해 주세요. 저장되었을 수 있으니 ‘응답 확인하기’로 확인하거나 같은 이름으로 다시 신청해 주세요.'
        : '응답을 불러오지 못했습니다. 연결을 확인한 뒤 다시 시도해 주세요.');
    } finally {
      clearTimeout(timer);
    }
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy) return;
    hideResult();
    if (!endpoint) { tell(pendingMessage, 'pending'); return; }
    const name = requireName();
    if (!name) return;
    const count = Number(countInput.value);
    if (!countInput.value.trim() || !validCount(count)) {
      countInput.setAttribute('aria-invalid', 'true');
      tell('본인을 포함한 총 인원을 1명부터 50명 사이의 정수로 입력해 주세요.', 'error');
      countInput.focus();
      return;
    }
    countInput.removeAttribute('aria-invalid');
    let receipt;
    try {
      const receipts = readReceipts();
      receipt = receipts.find(item => item.name === name);
      if (!receipt) { receipt = createReceipt(name); receipts.push(receipt); }
      // Save before sending. A retry after timeout reuses the same server record.
      writeReceipts(receipts);
    } catch {
      tell('이 브라우저에 신청 확인 정보를 저장하지 못했습니다. 브라우저의 사이트 저장 설정을 확인한 뒤 다시 시도해 주세요.', 'error');
      return;
    }
    setBusy(true);
    tell('신청 내용을 전송하고 있습니다.', 'pending');
    try {
      await request('save', receipt, count);
      tell('신청 내용이 접수되었습니다. ‘응답 확인하기’에서 접수된 인원을 확인해 주세요.');
    } catch (error) {
      tell(error.message, 'error');
    } finally {
      setBusy(false);
    }
  });

  lookup.addEventListener('click', async () => {
    if (busy) return;
    hideResult();
    if (!endpoint) { tell(pendingMessage, 'pending'); return; }
    const name = requireName();
    if (!name) return;
    let receipt;
    try { receipt = readReceipts().find(item => item.name === name); }
    catch {
      tell('이 브라우저의 신청 확인 정보를 불러오지 못했습니다. 브라우저의 사이트 저장 설정을 확인해 주세요.', 'error');
      return;
    }
    if (!receipt) {
      tell('이 브라우저에 해당 이름의 신청 확인 정보가 없습니다. 신청했던 브라우저에서 확인하거나 먼저 신청해 주세요.', 'error');
      return;
    }
    setBusy(true);
    tell('접수된 응답을 확인하고 있습니다.', 'pending');
    try {
      const record = await request('lookup', receipt);
      showRecord(record);
      tell('저장소에 접수된 응답입니다. 입력란의 미저장 인원은 반영되지 않습니다.');
    } catch (error) {
      tell(error.message, 'error');
    } finally {
      setBusy(false);
    }
  });
  [nameInput, countInput].forEach(input => input.addEventListener('input', () => {
    hideResult();
    input.removeAttribute('aria-invalid');
    if (!busy) tell(endpoint ? '' : pendingMessage, endpoint ? 'success' : 'pending');
  }));
  hideResult();
  setBusy(false);
  if (!endpoint) tell(pendingMessage, 'pending');
})();
