(() => {
  'use strict';
  const form = document.getElementById('bus-form');
  if (!form) return;
  const nameInput = document.getElementById('bus-name');
  const countInput = document.getElementById('bus-count');
  const returnYes = document.getElementById('bus-return-yes');
  const returnNo = document.getElementById('bus-return-no');
  const returnCountInput = document.getElementById('bus-return-count');
  const submit = document.getElementById('bus-submit');
  const lookup = document.getElementById('bus-lookup');
  const status = document.getElementById('bus-status');
  const result = document.getElementById('bus-result');
  const resultName = result.querySelector('[data-bus-result-name]');
  const resultCount = result.querySelector('[data-bus-result-count]');
  const resultReturnCount = result.querySelector('[data-bus-result-return-count]');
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
  const validReturn = record => record.returnNeeded === null && record.returnCount === null
    || record.returnNeeded === true && validCount(record.returnCount)
    || record.returnNeeded === false && record.returnCount === 0;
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
    const checking = form.dataset.mode === 'lookup';
    returnYes.disabled = value || checking;
    returnNo.disabled = value || checking;
    returnCountInput.disabled = value || checking || !returnYes.checked;
    submit.disabled = value || !endpoint;
    lookup.disabled = value || !endpoint;
    form.setAttribute('aria-busy', String(value));
    notifyReturnState();
  }
  function notifyReturnState() {
    form.dispatchEvent(new Event('bus:return-state'));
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
    countInput.value = String(record.count);
    returnYes.checked = record.returnNeeded === true;
    returnNo.checked = record.returnNeeded === false;
    returnCountInput.value = record.returnNeeded === true ? String(record.returnCount) : '1';
    [returnYes, returnNo, returnCountInput].forEach(input => input.removeAttribute('aria-invalid'));
    notifyReturnState();
    resultName.textContent = record.name;
    resultCount.textContent = String(record.count);
    resultReturnCount.textContent = record.returnNeeded === null ? '미응답'
      : record.returnNeeded ? `${record.returnCount}명` : '이용 안 함';
    result.hidden = false;
    lookup.setAttribute('aria-expanded', 'true');
    result.focus({preventScroll: true});
  }
  function userError(message) {
    const error = new Error(message);
    error.userFacing = true;
    return error;
  }
  async function request(action, receipt, counts) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const body = {action, id: receipt.id, token: receipt.token};
      if (action === 'save') Object.assign(body, {name: receipt.name, ...counts});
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
      if (!record || record.id !== receipt.id || record.name !== receipt.name || !validCount(record.count) || !validReturn(record)) throw userError('신청 응답을 확인하지 못했습니다. 잠시 뒤 다시 조회해 주세요.');
      if (action === 'save' && (record.count !== counts.count || record.returnNeeded !== counts.returnNeeded || record.returnCount !== counts.returnCount)) throw userError('신청 인원이 올바르게 저장되었는지 확인하지 못했습니다. ‘응답 확인하기’로 다시 확인해 주세요.');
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
    if (returnYes.checked === returnNo.checked) {
      returnYes.setAttribute('aria-invalid', 'true');
      returnNo.setAttribute('aria-invalid', 'true');
      tell('돌아오는 버스 이용 여부를 선택해 주세요.', 'error');
      returnYes.focus();
      return;
    }
    returnYes.removeAttribute('aria-invalid');
    returnNo.removeAttribute('aria-invalid');
    const returnNeeded = returnYes.checked;
    const returnCount = returnNeeded ? Number(returnCountInput.value) : 0;
    if (returnNeeded && (!returnCountInput.value.trim() || !validCount(returnCount))) {
      returnCountInput.setAttribute('aria-invalid', 'true');
      tell('돌아오는 버스의 본인 포함 총 인원을 1명부터 50명 사이의 정수로 입력해 주세요.', 'error');
      returnCountInput.focus();
      return;
    }
    returnCountInput.removeAttribute('aria-invalid');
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
      await request('save', receipt, {count, returnNeeded, returnCount});
      tell('신청 내용이 접수되었습니다. 인원을 바꿔 다시 신청하면 수정할 수 있습니다.');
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
      tell('접수된 신청 내역을 불러왔습니다.');
    } catch (error) {
      tell(error.message, 'error');
    } finally {
      setBusy(false);
    }
  });
  [nameInput, countInput, returnCountInput].forEach(input => input.addEventListener('input', () => {
    hideResult();
    input.removeAttribute('aria-invalid');
    if (!busy) tell(endpoint ? '' : pendingMessage, endpoint ? 'success' : 'pending');
  }));
  [returnYes, returnNo].forEach(input => input.addEventListener('change', () => {
    hideResult();
    [returnYes, returnNo, returnCountInput].forEach(field => field.removeAttribute('aria-invalid'));
    returnCountInput.disabled = busy || form.dataset.mode === 'lookup' || !returnYes.checked;
    notifyReturnState();
    if (!busy) tell(endpoint ? '' : pendingMessage, endpoint ? 'success' : 'pending');
  }));
  hideResult();
  setBusy(false);
  if (!endpoint) tell(pendingMessage, 'pending');
})();
