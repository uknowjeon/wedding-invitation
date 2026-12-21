(() => {
  'use strict';
  const form = document.getElementById('bus-form');
  if (!form) return;
  const nameInput = document.getElementById('bus-name');
  const countInput = document.getElementById('bus-count');
  const lookup = document.getElementById('bus-lookup');
  const status = document.getElementById('bus-status');
  const result = document.getElementById('bus-result');
  const resultName = result.querySelector('[data-bus-result-name]');
  const resultCount = result.querySelector('[data-bus-result-count]');
  const storageKey = 'yunho-sujeong:bus-survey:test:v1';
  const cleanName = value => value.normalize('NFC').trim().replace(/\s+/gu, ' ');
  const validName = value => value.length > 0 && [...value].length <= 40 && !/[\u0000-\u001f\u007f]/u.test(value);
  const validCount = value => Number.isInteger(value) && value >= 1 && value <= 50;
  form.noValidate = true;

  function tell(message, error = false) {
    status.textContent = message;
    status.dataset.state = error ? 'error' : 'success';
  }
  function hideResult() {
    result.hidden = true;
    lookup.setAttribute('aria-expanded', 'false');
  }
  function showRecord(record) {
    // User input is always rendered as text, including in lookup results.
    resultName.textContent = record.name;
    resultCount.textContent = String(record.count);
    result.hidden = false;
    lookup.setAttribute('aria-expanded', 'true');
  }
  function readRecords() {
    const serialized = localStorage.getItem(storageKey);
    if (!serialized) return [];
    const parsed = JSON.parse(serialized);
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.records)) throw new Error('Invalid saved format');
    return parsed.records.filter(record => record && typeof record.name === 'string' && validName(record.name) && cleanName(record.name) === record.name && validCount(record.count));
  }
  function requireName() {
    const name = cleanName(nameInput.value);
    const valid = validName(name);
    nameInput.setAttribute('aria-invalid', String(!valid));
    if (!valid) {
      tell('신청자 이름을 40자 이내로 입력해 주세요.', true);
      nameInput.focus();
      return null;
    }
    nameInput.value = name;
    return name;
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    hideResult();
    const name = requireName();
    if (!name) return;
    const count = Number(countInput.value);
    if (!countInput.value.trim() || !validCount(count)) {
      countInput.setAttribute('aria-invalid', 'true');
      tell('본인을 포함한 총 인원을 1명부터 50명 사이의 정수로 입력해 주세요.', true);
      countInput.focus();
      return;
    }
    countInput.removeAttribute('aria-invalid');
    try {
      const records = readRecords();
      const existing = records.findIndex(record => record.name === name);
      const record = {name, count};
      if (existing === -1) records.push(record);
      else records[existing] = record;
      localStorage.setItem(storageKey, JSON.stringify({version: 1, records}));
      tell(existing === -1
        ? '테스트 응답을 저장했습니다. ‘응답 확인하기’에서 신청 인원을 확인해 주세요.'
        : '테스트 신청 인원을 수정했습니다. ‘응답 확인하기’에서 다시 확인해 주세요.');
    } catch {
      tell('이 브라우저에 테스트 응답을 저장하지 못했습니다. 브라우저의 사이트 저장 설정을 확인해 주세요.', true);
    }
  });

  lookup.addEventListener('click', () => {
    hideResult();
    const name = requireName();
    if (!name) return;
    try {
      const record = readRecords().find(item => item.name === name);
      if (!record) {
        tell('이 브라우저에 해당 이름으로 저장된 테스트 응답이 없습니다. 이름을 확인하거나 먼저 신청해 주세요.', true);
        return;
      }
      showRecord(record);
      tell('저장된 테스트 응답입니다. 입력란의 미저장 인원은 반영되지 않습니다.');
      result.focus({preventScroll: true});
    } catch {
      tell('이 브라우저의 테스트 응답을 불러오지 못했습니다. 브라우저의 사이트 저장 설정을 확인해 주세요.', true);
    }
  });
  nameInput.addEventListener('input', () => {
    hideResult();
    nameInput.removeAttribute('aria-invalid');
    tell('');
  });
  countInput.addEventListener('input', () => {
    hideResult();
    countInput.removeAttribute('aria-invalid');
    tell('');
  });
})();
