/* Typeform-style "list your car free" flow.
   One question per screen. New ads go through ListingStore.create().
   Edits pass opts.draft and opts.submitLabel and save with ListingStore.update().
   BB-146: edits render as a sectioned page (jump menu, Save per section via opts.save, Update now for the whole ad via opts.publish).
   New ads keep an unfinished draft in localStorage. Edits never touch it. */
function openDraftResume(opts) {
  document.querySelectorAll('dialog.draft-resume-dialog').forEach(node => node.remove());
  const draft = (opts && opts.draft) || {};
  const flow = (opts && opts.flow) || 'Create an ad';
  const escText = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const car = [draft.year, draft.make, draft.model].map(v => String(v || '').trim()).filter(Boolean).join(' ');
  const lanes = {daily:'Daily','4x4':'4x4 Off-road',performance:'Performance',prestige:'Euro Prestige',supercars:'Supercar',bikes:'Bikes'};
  const lane = lanes[draft.sec] || '';
  const summary = car ? car + ' · ' + flow : (lane ? lane + ' · ' + flow : flow);
  const dlg = document.createElement('dialog');
  dlg.className = 'draft-resume-dialog';
  dlg.setAttribute('tabindex', '-1');
  dlg.innerHTML = `<p class="draft-resume-eyebrow">Saved draft</p><h2>Oh Hey!</h2><p class="draft-resume-msg">Do you want to start over or pick up from where you left off?</p><p class="draft-resume-meta"><span class="draft-resume-meta-dot" aria-hidden="true"></span><span>${escText(summary)}</span></p><div class="draft-resume-actions"><button type="button" class="btn solid" data-resume>Pick up where I left off</button><button type="button" class="btn outline" data-restart>Start over</button></div>`;
  document.body.appendChild(dlg);
  let settled = false;
  const onHash = () => { settled = true; window.removeEventListener('hashchange', onHash); dlg.remove(); };
  window.addEventListener('hashchange', onHash);
  const finish = resume => {
    if (settled) return;
    settled = true;
    window.removeEventListener('hashchange', onHash);
    if (dlg.open && dlg.close) dlg.close();
    dlg.remove();
    if (resume) { if (opts && opts.onResume) opts.onResume(); }
    else if (opts && opts.onRestart) opts.onRestart();
  };
  dlg.querySelector('[data-resume]').onclick = () => finish(true);
  dlg.querySelector('[data-restart]').onclick = () => finish(false);
  dlg.addEventListener('cancel', e => { e.preventDefault(); finish(true); });
  if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  const focusDialog = () => { if (dlg.isConnected) dlg.focus(); };
  focusDialog();
  requestAnimationFrame(focusDialog);
}
const ListFlow = (() => {
  const SECS = [['daily','Daily','The every-day cars'],['4x4','4x4 Off-road','Air down, send it.'],['performance','Performance','The fun ones'],['prestige','Euro Prestige','Foreign badge. Boss energy.'],['supercars','Supercar','The loud ones'],['bikes','Bikes','Two wheels, full send.']];
  const YEAR_MIN = 1950, YEAR_MAX = 2027, KM_MAX = 2000000, PRICE_MAX = 20000000, PHOTO_MAX = 8;

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const digits = s => String(s ?? '').replace(/[^\d]/g, '');
  const suggested = d => [d.year, d.make, d.model].map(v => String(v || '').trim()).filter(Boolean).join(' ');
  let suburbLoad = null;
  function loadSuburbs() {
    if (typeof Suburbs !== 'undefined' && Suburbs.ready) return Suburbs.ready();
    if (!suburbLoad) {
      suburbLoad = fetch('data/suburbs.json?v=2').then(res => {
        if (!res.ok) throw new Error('load');
        return res.json();
      }).catch(err => { suburbLoad = null; throw err; });
    }
    return suburbLoad;
  }
  let catalogLoad = null;
  function loadCatalog() {
    if (!catalogLoad) {
      catalogLoad = (typeof VehicleNames !== 'undefined' ? VehicleNames.ready() : Promise.resolve()).catch(err => { catalogLoad = null; throw err; });
    }
    return catalogLoad;
  }
  function foldName(s) {
    return String(s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
  }
  function titleName(raw) {
    return String(raw || '').trim().replace(/\s+/g, ' ').split(' ').map(word => word.split('-').map(part => {
      if (!part) return part;
      const lower = part.toLowerCase();
      if (/^mc[a-z]/.test(lower) && lower.length > 3) return 'Mc' + lower.charAt(2).toUpperCase() + lower.slice(3);
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    }).join('-')).join(' ');
  }
  function namesFor(kind, make) {
    if (typeof VehicleNames !== 'undefined') return kind === 'make' ? VehicleNames.makes() : VehicleNames.models(make);
    return [];
  }
  function canonicalName(list, raw) {
    const key = foldName(raw);
    if (!key) return '';
    return list.find(m => foldName(m) === key) || (typeof VehicleNames !== 'undefined' && VehicleNames.display(raw)) || titleName(raw);
  }
  function rankNames(list, q) {
    return list.filter(m => foldName(m).includes(q)).sort((a, b) => {
      const as = foldName(a).startsWith(q) ? 0 : 1;
      const bs = foldName(b).startsWith(q) ? 0 : 1;
      return as - bs || a.localeCompare(b, 'en', { sensitivity: 'base' });
    }).slice(0, 8);
  }
  function placeLabel(row) { return row[0] + ' ' + row[1] + ' ' + row[2]; }
  function searchPlaces(rows, raw) {
    const q = String(raw || '').trim().toLowerCase();
    if (!q || !rows) return [];
    if (/^\d+$/.test(q)) {
      const hits = [];
      for (const row of rows) {
        const pc = row[2];
        if (pc.startsWith(q) || (pc.startsWith('0') && !q.startsWith('0') && pc.slice(1).startsWith(q))) hits.push(row);
        if (hits.length === 8) break;
      }
      return hits;
    }
    const prefix = [], contains = [];
    for (const row of rows) {
      const name = row[0].toLowerCase();
      if (name.startsWith(q)) prefix.push(row);
      else if (name.includes(q)) contains.push(row);
      if (prefix.length >= 8) break;
    }
    return prefix.concat(contains).slice(0, 8);
  }
  // Accepts 12000, 12,000, "12 000 km", "$189000". Rejects negatives and words.
  function parseLoose(raw, suffix) {
    let t = String(raw ?? '').trim().toLowerCase().replace(/,/g, '').replace(/\s+/g, '');
    if (suffix && t.endsWith(suffix)) t = t.slice(0, -suffix.length);
    if (t.startsWith('$')) t = t.slice(1);
    if (!/^\d+$/.test(t)) return null;
    return Number(t);
  }

  function compress(file) {
    return preparePhoto(file);
  }

  function field(id, opts) {
    const o = opts || {};
    return `<input class="ask-input" id="${id}" data-autofocus ${o.extra || ''} aria-labelledby="ask-q" aria-describedby="ask-hint ask-err" value="${esc(o.value)}" placeholder="${esc(o.placeholder || '')}" autocomplete="${o.auto || 'off'}" inputmode="${o.mode || 'text'}" enterkeyhint="next" ${o.maxlength ? `maxlength="${o.maxlength}"` : ''}>`;
  }

  const LIST_KEY = 'imdrivn_list_draft';
  function blankList() {
    return {sec:'', make:'', model:'', year:'', km:'', condition:'', price:'', suburb:'', state:'', postcode:'', lat:null, lng:null, tagline:'', heading:'', desc:'', engine:'', cylinders:'', transmission:'', induction:'', rego:'', vin:'', photos:[], name:'', phone:'', email:''};
  }
  function listFilled(value) { return String(value == null ? '' : value).trim() !== ''; }
  function listHasSavedProgress(saved) {
    if (!saved || typeof saved !== 'object') return false;
    if (typeof saved.step === 'number' && saved.step > 0) return true;
    const keys = ['sec','make','model','year','km','condition','price','tagline','heading','desc','engine','cylinders','transmission','induction','rego','vin'];
    if (keys.some(key => listFilled(saved[key]))) return true;
    return Array.isArray(saved.photos) && saved.photos.length > 0;
  }
  function loadListDraft() {
    try {
      const raw = JSON.parse(localStorage.getItem(LIST_KEY) || 'null');
      if (!raw || typeof raw !== 'object') return null;
      return raw;
    } catch (e) { return null; }
  }

  function start(root, opts) {
    const isEdit = Boolean(opts && opts.draft);
    const saved = isEdit ? null : loadListDraft();
    const resume = !isEdit && listHasSavedProgress(saved);
    const seed = isEdit ? ((opts && opts.draft) || {}) : (resume ? saved : {});
    const draft = blankList();
    Object.keys(draft).forEach(key => { if (seed[key] !== undefined && seed[key] !== null) draft[key] = seed[key]; });
    draft.photos = Array.isArray(draft.photos) ? draft.photos.slice(0, PHOTO_MAX) : [];
    draft.year = draft.year == null ? '' : String(draft.year);
    draft.km = draft.km == null ? '' : String(draft.km);
    draft.price = draft.price == null ? '' : String(draft.price);
    const submitLabel = (opts && opts.submitLabel) || 'Post it';
    const editing = !!(opts && opts.editing);
    // BB-146: edit mode shows one scrolling page of sections (jump menu + a Save per section). opts.sections===false keeps the old step flow.
    const sectioned = editing && !(opts && opts.sections === false);
    let errHost = null, onCategory = null;
    const photoNudge = 'Ads with photos sell a lot quicker. Photos are important, so add some now.';
    let i = 0, busy = false, suggestOn = false, steps = [];
    function clearListDraft() {
      if (isEdit) return;
      try { localStorage.removeItem(LIST_KEY); } catch (e) {}
    }
    function saveListDraft(current, step) {
      if (isEdit) return;
      const payload = Object.assign({}, current, {photos: (current.photos || []).slice(), step});
      if (!listHasSavedProgress(payload)) { clearListDraft(); return; }
      try { localStorage.setItem(LIST_KEY, JSON.stringify(payload)); }
      catch (e) {
        try { localStorage.setItem(LIST_KEY, JSON.stringify(Object.assign({}, payload, {photos: [], photosDropped: true}))); } catch (err) {}
      }
    }
    async function prefillAccount() {
      if (isEdit) return;
      try { await Auth.ready; } catch (e) { return; }
      if (typeof Auth === 'undefined' || !Auth.user) return;
      if (!draft.email && Auth.user.email) draft.email = Auth.user.email;
      if (!draft.name) {
        try { const mine = await PrivateDetails.prefill(); if (mine.name && !draft.name) draft.name = mine.name; } catch (e) {}
      }
      if (!draft.suburb && Auth.location && Auth.location.suburb) {
        draft.suburb = Auth.location.suburb;
        draft.state = Auth.location.state || '';
        draft.postcode = Auth.location.postcode ? String(Auth.location.postcode) : '';
        if (Number.isFinite(+Auth.location.lat)) draft.lat = +Auth.location.lat;
        if (Number.isFinite(+Auth.location.lng)) draft.lng = +Auth.location.lng;
      }
      try {
        const settings = await AccountSettings.get();
        if (settings && !draft.phone && settings.phone) draft.phone = settings.phone;
        if (settings && !draft.email && settings.email) draft.email = settings.email;
      } catch (e) {}
      const step = steps[i];
      const onContact = step && step.question === 'Your email and mobile';
      const onPlace = step && step.question && step.question.startsWith("Where's the car");
      if ((onContact || onPlace) && document.querySelector('.ask')) render(0);
    }
    function boosted() { return draft.sec === 'performance' || draft.sec === 'supercars'; }
    function clearHiddenPower() {
      if (boosted()) return;
      draft.cylinders = '';
      draft.induction = '';
    }
    function conditionChoices() {
      return typeof listingConditionsFor === 'function' ? listingConditionsFor(draft.sec) : LISTING_CONDITIONS;
    }
    function clearHiddenCondition() {
      if (draft.sec === 'supercars') return;
      if (typeof SUPERCAR_ONLY_CONDITIONS !== 'undefined' && SUPERCAR_ONLY_CONDITIONS.includes(draft.condition)) draft.condition = '';
    }
    function rebuildSteps() {
      clearHiddenPower();
      clearHiddenCondition();
      steps = allSteps.filter(step => (!step.boost || boosted()) && !(editing && step.id === 'post'));
      if (i >= steps.length) i = Math.max(0, steps.length - 1);
    }
    function mountPicks(body, spec) {
      const cur = spec.get();
      body.innerHTML = `<div class="ask-states ask-picks" role="group" aria-labelledby="ask-q">${spec.options.map(([v, label]) =>
        `<button type="button" data-choice="${spec.choice}" data-value="${esc(v)}" aria-pressed="${String(cur) === String(v)}">${esc(label)}</button>`).join('')}</div>`;
      const current = body.querySelector('[aria-pressed="true"]');
      if (current) current.setAttribute('data-autofocus', '');
      body.querySelectorAll('button').forEach(btn => {
        btn.onclick = () => {
          spec.set(btn.dataset.value);
          body.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === btn));
          if (sectioned) return;
          setTimeout(() => { if (steps[i] && steps[i].id === spec.id && !busy) go(1); }, 140);
        };
      });
    }

    const allSteps = [
      {
        id: 'section',
        question: 'Which category?',
        hint: 'This is where the ad is shown. Not whichever tab you had open.',
        mount(body) {
          body.innerHTML = `<div class="ask-choices sec-pick" role="group" aria-labelledby="ask-q">${SECS.map(([v, label, sub]) =>
            `<button type="button" class="ask-choice sec-${v}" data-choice="sec" data-value="${v}" aria-pressed="${draft.sec === v}"><span class="ask-choice-k">${label}</span><span class="ask-choice-s">${sub}</span></button>`).join('')}</div>`;
          const current = body.querySelector('[aria-pressed="true"]');
          if (current) { body.querySelector('[data-autofocus]')?.removeAttribute('data-autofocus'); current.setAttribute('data-autofocus',''); }
          body.querySelectorAll('[data-choice="sec"]').forEach(btn => {
            btn.onclick = () => {
              draft.sec = btn.dataset.value;
              rebuildSteps();
              body.querySelectorAll('[data-choice="sec"]').forEach(b => b.setAttribute('aria-pressed', b === btn));
              if (sectioned) { if (typeof onCategory === 'function') onCategory(); return; }
              setTimeout(() => { if (steps[i] && steps[i].id === 'section' && !busy) go(1); }, 140);
            };
          });
        },
        read() {
          const on = root.querySelector('[data-choice="sec"][aria-pressed="true"]');
          if (on) draft.sec = on.dataset.value;
          rebuildSteps();
        },
        validate: () => ['daily','4x4','performance','prestige','supercars','bikes'].includes(draft.sec) ? '' : 'Pick a lane first. Daily, 4x4 Off-road, Performance, Euro Prestige, Supercar, or Bikes.'
      },
      {
        id: 'make',
        question: "What's the make?",
        hint: 'Start typing. Pick a make, or choose Use if yours is not listed.',
        mount: body => mountName(body, {id:'ask-make', listId:'ask-makes', kind:'make', value: draft.make, placeholder:'e.g. Porsche', min:2}),
        read() {
          const el = document.getElementById('ask-make');
          if (!el) return;
          const next = canonicalName(namesFor('make'), el.value);
          if (foldName(next) !== foldName(draft.make)) draft.model = '';
          draft.make = next;
          el.value = next;
        },
        validate() {
          if (draft.make.length < 2) return draft.make ? 'Make needs at least 2 letters.' : "What's the make? Even a weird badge counts.";
          return '';
        }
      },
      {
        id: 'model',
        question: 'Now tell me the model?',
        hint: 'The model name, not the badge. Civic, not Civic Type R. Type your own if it is not listed.',
        mount: body => mountName(body, {id:'ask-model', listId:'ask-models', kind:'model', value: draft.model, placeholder:'e.g. Civic', min:1}),
        read() {
          const el = document.getElementById('ask-model');
          if (!el) return;
          draft.model = canonicalName(namesFor('model', draft.make), el.value);
          el.value = draft.model;
        },
        validate: () => draft.model ? '' : 'Add the model. Civic, CX-5, 720S…'
      },
      {
        id: 'year',
        question: 'What year?',
        hint: 'The year it was built.',
        mount: body => { body.innerHTML = field('ask-year', {value: draft.year, placeholder: '2019', mode: 'numeric', maxlength: 4, extra: 'spellcheck="false"'}); },
        read() { const el = document.getElementById('ask-year'); if (el) draft.year = digits(el.value).slice(0, 4); },
        validate() {
          if (!/^\d{4}$/.test(draft.year)) return 'Year has to be 4 digits, like 2021.';
          const y = +draft.year;
          if (y < YEAR_MIN || y > YEAR_MAX) return `That year is outside ${YEAR_MIN}-${YEAR_MAX}. Try again.`;
          return '';
        }
      },
      {
        id: 'transmission',
        question: 'Auto or manual?',
        hint: 'Tap one. No typing.',
        mount(body) {
          mountPicks(body, {
            id: 'transmission', choice: 'trans',
            options: [['Auto','Auto'],['Manual','Manual']],
            get: () => draft.transmission,
            set(v) { draft.transmission = v; }
          });
        },
        read() {
          const on = root.querySelector('[data-choice="trans"][aria-pressed="true"]');
          if (on) draft.transmission = on.dataset.value;
        },
        validate: () => draft.transmission === 'Auto' || draft.transmission === 'Manual' ? '' : 'Tap Auto or Manual.'
      },
      {
        id: 'cylinders',
        boost: true,
        question: 'How many cylinders?',
        hint: 'Number only.',
        mount(body) { body.innerHTML = field('ask-cyl', {value: draft.cylinders, placeholder: '6', mode: 'numeric', maxlength: 2, extra: 'spellcheck="false"'}); },
        read() { const el = document.getElementById('ask-cyl'); if (el) draft.cylinders = digits(el.value).slice(0, 2); },
        validate() {
          if (!/^\d+$/.test(draft.cylinders)) return 'Cylinders need to be a number.';
          const n = +draft.cylinders;
          if (n < 1 || n > 16) return 'Use a whole number from 1 to 16.';
          draft.cylinders = String(n);
          return '';
        }
      },
      {
        id: 'induction',
        boost: true,
        question: 'What induction?',
        hint: 'N/A means naturally aspirated. Tap one.',
        mount(body) {
          mountPicks(body, {
            id: 'induction', choice: 'induct',
            options: [['N/A','N/A'],['Turbo','Turbo'],['Supercharged','Supercharged']],
            get: () => draft.induction,
            set(v) { draft.induction = v; }
          });
        },
        read() {
          const on = root.querySelector('[data-choice="induct"][aria-pressed="true"]');
          if (on) draft.induction = on.dataset.value;
        },
        validate: () => draft.induction === 'N/A' || draft.induction === 'Turbo' || draft.induction === 'Supercharged' ? '' : 'Tap N/A, Turbo, or Supercharged.'
      },
      {
        id: 'km',
        question: 'How many kms?',
        hint: 'Odometer reading. A rough number is fine.',
        mount: body => { body.innerHTML = `<div class="ask-affix"><input class="ask-input" id="ask-km" data-autofocus aria-labelledby="ask-q" aria-describedby="ask-hint ask-err" value="${esc(draft.km)}" placeholder="45000" inputmode="numeric" enterkeyhint="next" autocomplete="off" spellcheck="false"><span class="ask-suffix">km</span></div>`; },
        read() { const el = document.getElementById('ask-km'); if (el) draft.km = el.value.trim(); },
        validate() {
          const n = parseLoose(draft.km, 'km');
          if (n == null) return 'Kms need to be a number. Zero is allowed if it is literally new.';
          if (n > KM_MAX) return 'That odometer is giving fictional. Check it?';
          draft.km = String(n);
          return '';
        }
      },
      {
        id: 'condition',
        question: "What's the condition?",
        hint: 'Tap one. Be straight about it.',
        mount(body) {
          mountPicks(body, {
            id: 'condition', choice: 'condition',
            options: conditionChoices().map(v => [v, v]),
            get: () => draft.condition,
            set(v) { draft.condition = v; }
          });
          const picks = body.querySelector('.ask-picks');
          if (picks) picks.classList.add('is-condition-grid');
        },
        read() {
          const on = root.querySelector('[data-choice="condition"][aria-pressed="true"]');
          if (on) draft.condition = on.dataset.value;
        },
        validate: () => conditionChoices().includes(draft.condition) ? '' : 'Tap a condition.'
      },
      {
        id: 'price',
        question: "What's your asking price?",
        hint: 'What you actually want for it. Aussie dollars.',
        mount: body => { body.innerHTML = `<div class="ask-affix"><span class="ask-prefix">$</span><input class="ask-input" id="ask-price" data-autofocus aria-labelledby="ask-q" aria-describedby="ask-hint ask-err" value="${esc(draft.price)}" placeholder="67900" inputmode="numeric" enterkeyhint="next" autocomplete="off" spellcheck="false"></div>`; },
        read() { const el = document.getElementById('ask-price'); if (el) draft.price = el.value.trim(); },
        validate() {
          const n = parseLoose(draft.price);
          if (n == null || n < 1) return 'Price has to be more than $0.';
          if (n > PRICE_MAX) return 'That price looks like a typo. Dial it back?';
          draft.price = String(n);
          return '';
        }
      },
      {
        id: 'place',
        question: "Where's the car located?",
        hint: 'Suburb or postcode. Pick one from the list. No street address.',
        mount(body) { mountPlace(body); },
        read() {
          const el = document.getElementById('ask-place');
          const label = draft.suburb && draft.state && draft.postcode ? draft.suburb + ' ' + draft.state + ' ' + draft.postcode : '';
          if (el && el.value.trim() !== label) { draft.suburb = ''; draft.state = ''; draft.postcode = ''; draft.lat = null; draft.lng = null; }
        },
        validate() {
          if (!draft.suburb || !draft.state || !draft.postcode) return 'Pick a suburb from the list. Street addresses do not count.';
          return '';
        }
      },
      {
        id: 'identity',
        question: 'Rego and VIN?',
        hint: 'Optional. Leave both blank and the ad says On request.',
        mount(body) {
          body.innerHTML = `<div class="ask-stack">
            <label class="ask-lab">Registration${field('ask-rego', {value: draft.rego, placeholder: 'ABC123', maxlength: 12, extra: 'spellcheck="false" autocapitalize="characters"'})}</label>
            <label class="ask-lab">VIN${field('ask-vin', {value: draft.vin, placeholder: '17 characters', maxlength: 17, extra: 'spellcheck="false" autocapitalize="characters"'})}</label>
            <p class="ask-private">Adding your VIN helps buyers request a VIN report through IM DRIVN to check for money owing and whether the vehicle is recorded as stolen or written off.</p>
          </div>`;
          document.getElementById('ask-vin').removeAttribute('data-autofocus');
        },
        read() {
          const rego = document.getElementById('ask-rego');
          const vin = document.getElementById('ask-vin');
          if (rego) draft.rego = rego.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
          if (vin) draft.vin = vin.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 17);
        },
        validate: () => ''
      },
      {
        id: 'heading',
        question: 'What should the heading be?',
        hint: 'The car name stays put. Add a tagline if you want.',
        mount(body) { mountHeading(body); },
        read() {
          const el = document.getElementById('ask-tagline');
          if (el) draft.tagline = el.value.trim().slice(0, 60);
          const prefix = suggested(draft);
          draft.heading = draft.tagline ? prefix + ' ' + draft.tagline : prefix;
        },
        validate() {
          if (!suggested(draft)) return 'Need the year, make and model before a heading.';
          if ((draft.tagline || '').length > 60) return 'Keep the tagline to 60 characters.';
          return '';
        }
      },
      {
        id: 'desc',
        question: 'Give me a brief description',
        hint: 'One or two real sentences. History, mods, why it is for sale.',
        mount(body) {
          body.innerHTML = `<textarea class="ask-input ask-area" id="ask-desc" data-autofocus aria-labelledby="ask-q" aria-describedby="ask-hint ask-err" rows="4" maxlength="800" enterkeyhint="enter" placeholder="One owner, full service history, always garaged.">${esc(draft.desc)}</textarea>`;
        },
        read() { const el = document.getElementById('ask-desc'); if (el) draft.desc = el.value.trim(); },
        validate() {
          if (draft.desc.length < 12) return draft.desc ? 'Give it a proper sentence. Buyers scroll past one-word captions.' : 'Write a sentence or two. Buyers can tell when it is empty.';
          return '';
        }
      },
      {
        id: 'photos',
        question: 'Add your photos',
        hint: 'First photo is the cover. Drag to reorder. Space adds more, Enter continues.',
        mount: body => mountPhotos(body),
        validate: () => draft.photos.length > PHOTO_MAX ? '8 is the max.' : ''
      },
      {
        id: 'contact',
        question: 'Your email and mobile',
        hint: 'Both are required. We filled in the email on your account if we have it.',
        mount(body) {
          if (!draft.email && typeof Auth !== 'undefined' && Auth.user && Auth.user.email) draft.email = Auth.user.email;
          body.innerHTML = `<div class="ask-stack">
            <label class="ask-lab">Name${field('ask-name', {value: draft.name, placeholder: 'Your name', auto: 'name'})}</label>
            <label class="ask-lab">Email${field('ask-email', {value: draft.email, placeholder: 'you@email.com', auto: 'email', mode: 'email'})}</label>
            <label class="ask-lab">Mobile${field('ask-phone', {value: draft.phone, placeholder: '0412 345 678', auto: 'tel', mode: 'tel'})}</label>
          </div>
          <p class="ask-private">Kept private. Buyers contact you through IM DRIVN messages.</p>`;
          const name = document.getElementById('ask-name');
          name.setAttribute('data-autofocus','');
          document.getElementById('ask-email').removeAttribute('data-autofocus');
          document.getElementById('ask-phone').removeAttribute('data-autofocus');
        },
        read() {
          const name = document.getElementById('ask-name');
          const phone = document.getElementById('ask-phone');
          const email = document.getElementById('ask-email');
          if (name) draft.name = name.value.trim();
          if (email) draft.email = email.value.trim();
          if (phone) {
            const norm = auMobile(phone.value);
            draft.phone = norm || phone.value.trim();
            if (norm) phone.value = norm;
          }
        },
        validate() {
          if (draft.name.length < 2) return 'What should people call you?';
          if (!draft.email) return 'Add your email. Buyers will not see it.';
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email)) return 'That email looks off. Mind checking it?';
          if (!draft.phone) return 'Add your mobile. Buyers will not see it.';
          if (!auMobile(draft.phone)) return 'Use an Australian mobile, like 0412 345 678 or +61 412 345 678.';
          draft.phone = auMobile(draft.phone);
          return '';
        },
        invalid() {
          if (draft.name.length < 2) document.getElementById('ask-name')?.focus();
          else if (!draft.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email)) document.getElementById('ask-email')?.focus();
          else document.getElementById('ask-phone')?.focus();
        }
      },
      {
        question: "How's this looking?",
        hint: 'This is the card people will scroll past. Or stop on.',
        focusOk: true,
        mount(body) {
          const handle = (draft.name || 'you').trim().toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.|\.$/g, '') || 'you';
          const listing = {
            id: 'preview', sec: draft.sec, year: +draft.year, make: draft.make, model: draft.model,
            heading: draft.heading, price: +draft.price, suburb: draft.suburb, state: draft.state,
            engine: draft.engine, cylinders: draft.cylinders ? +draft.cylinders : null,
            induction: draft.induction, turbo: draft.induction === 'Turbo', supercharged: draft.induction === 'Supercharged',
            trans: draft.transmission, rego: draft.rego, vin: draft.vin,
            handle, photos: draft.photos.slice(), likes: 0, ago: 0
          };
          body.innerHTML = `<div class="feed ask-preview">${post(listing)}</div>`;
        }
      },
      {
        id: 'post',
        question: 'Ready to go live?',
        hint: 'Last step · Your ad is ready to post',
        focusOk: true,
        mount() {}
      }
    ];

    function syncPlaceNext() {
      const ok = document.getElementById('ask-ok');
      if (ok && steps[i] && steps[i].question.startsWith("Where's the car")) ok.disabled = !(draft.suburb && draft.state && draft.postcode);
    }
    function mountPlace(body) {
      const picked = draft.suburb && draft.state && draft.postcode ? draft.suburb + ' ' + draft.state + ' ' + draft.postcode : '';
      body.innerHTML = `<div class="ask-combo"><input class="ask-input" id="ask-place" data-autofocus role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="ask-places" aria-labelledby="ask-q" aria-describedby="ask-hint ask-err" value="${esc(picked)}" placeholder="Loading suburbs…" autocomplete="off" enterkeyhint="next" disabled><ul class="ask-list" id="ask-places" role="listbox" hidden></ul></div>`;
      const input = document.getElementById('ask-place');
      const list = document.getElementById('ask-places');
      let rows = null, items = [], active = -1;
      const close = () => { suggestOn = false; active = -1; list.hidden = true; list.innerHTML = ''; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); };
      const paint = () => {
        list.querySelectorAll('button').forEach((btn, n) => btn.setAttribute('aria-selected', n === active));
        if (active >= 0) input.setAttribute('aria-activedescendant', 'ask-opt-' + active);
        const current = list.querySelector('[aria-selected="true"]');
        if (current) current.scrollIntoView({ block: 'nearest' });
      };
      const choose = n => {
        const row = items[n];
        if (!row) return;
        draft.suburb = row[0]; draft.state = row[1]; draft.postcode = row[2];
        draft.lat = Number.isFinite(+row[3]) ? +row[3] : null; draft.lng = Number.isFinite(+row[4]) ? +row[4] : null;
        input.value = placeLabel(row);
        close();
        syncPlaceNext();
        input.focus();
      };
      const open = matches => {
        items = matches;
        active = matches.length ? 0 : -1;
        suggestOn = matches.length > 0;
        list.hidden = !suggestOn;
        input.setAttribute('aria-expanded', suggestOn ? 'true' : 'false');
        list.innerHTML = matches.map((row, n) => `<li role="presentation"><button type="button" role="option" id="ask-opt-${n}" aria-selected="${n === active}">${esc(placeLabel(row))}</button></li>`).join('');
        if (active >= 0) input.setAttribute('aria-activedescendant', 'ask-opt-' + active);
        list.querySelectorAll('button').forEach((btn, n) => { btn.onmousedown = ev => ev.preventDefault(); btn.onclick = () => choose(n); });
      };
      const refresh = () => {
        if (!rows) return;
        const label = draft.suburb && draft.state && draft.postcode ? draft.suburb + ' ' + draft.state + ' ' + draft.postcode : '';
        if (label && input.value.trim() === label) { close(); return; }
        const matches = searchPlaces(rows, input.value);
        if (!matches.length) { close(); return; }
        open(matches);
      };
      input.addEventListener('input', () => {
        const label = draft.suburb && draft.state && draft.postcode ? draft.suburb + ' ' + draft.state + ' ' + draft.postcode : '';
        if (input.value.trim() !== label) { draft.suburb = ''; draft.state = ''; draft.postcode = ''; draft.lat = null; draft.lng = null; syncPlaceNext(); }
        refresh();
      });
      input.addEventListener('focus', refresh);
      input.addEventListener('blur', () => setTimeout(close, 180));
      input.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          if (!suggestOn) return;
          e.preventDefault(); e.stopPropagation();
          active = e.key === 'ArrowDown' ? (active + 1) % items.length : (active - 1 + items.length) % items.length;
          paint();
        } else if (e.key === 'Enter' && suggestOn && active >= 0) {
          e.preventDefault(); e.stopPropagation();
          choose(active);
        } else if (e.key === 'Escape') {
          if (!suggestOn) return;
          e.preventDefault(); e.stopPropagation();
          close();
        }
      });
      syncPlaceNext();
      loadSuburbs().then(data => {
        if (!input.isConnected) return;
        rows = data;
        input.disabled = false;
        input.placeholder = 'Paddington or 4064';
        if (!sectioned) input.focus();
      }).catch(() => { if (input.isConnected) setErr('Could not load the suburb list. Check your connection and try again.'); });
    }
    function mountHeading(body) {
      const prefix = suggested(draft);
      body.innerHTML = `<div class="ask-headfield"><span class="ask-prefix-chip" id="ask-prefix"></span><input class="ask-input" id="ask-tagline" data-autofocus maxlength="60" aria-labelledby="ask-q" aria-describedby="ask-hint ask-err" placeholder="GR | Low kms | Full history" autocomplete="off" enterkeyhint="next" value="${esc(draft.tagline || '')}"></div><p class="ask-live-label">On the card</p><article class="post ask-card-preview"><div class="b"><span class="ttl" id="ask-head-live"></span><div class="price" id="ask-head-price"></div><div class="row"><span class="loc" id="ask-head-loc"></span></div></div></article>`;
      const chip = document.getElementById('ask-prefix');
      const input = document.getElementById('ask-tagline');
      const live = document.getElementById('ask-head-live');
      chip.textContent = prefix;
      document.getElementById('ask-head-price').textContent = draft.price ? '$' + Number(draft.price).toLocaleString('en-AU') : '';
      document.getElementById('ask-head-loc').textContent = [draft.suburb, draft.state].filter(Boolean).join(' ');
      const paint = () => {
        const tag = input.value.trim().slice(0, 60);
        live.textContent = tag ? prefix + ' ' + tag : prefix;
      };
      input.addEventListener('input', () => { if (input.value.length > 60) input.value = input.value.slice(0, 60); draft.tagline = input.value; paint(); });
      paint();
    }

    function mountName(body, opts) {
      body.innerHTML = `<div class="ask-combo">${field(opts.id, {value: opts.value, placeholder: 'Loading…', extra: 'disabled'})}<ul class="ask-list" id="${opts.listId}" role="listbox" hidden></ul></div>`;
      const input = document.getElementById(opts.id);
      const list = document.getElementById(opts.listId);
      let items = [], active = -1, justChose = false;
      const close = () => { suggestOn = false; active = -1; list.hidden = true; list.innerHTML = ''; input.setAttribute('aria-expanded','false'); input.removeAttribute('aria-activedescendant'); };
      const open = rows => {
        items = rows;
        active = rows.length ? 0 : -1;
        suggestOn = rows.length > 0;
        list.hidden = !suggestOn;
        input.setAttribute('aria-expanded', suggestOn ? 'true' : 'false');
        list.innerHTML = rows.map((row, n) => `<li role="presentation"><button type="button" role="option" id="ask-opt-${n}" class="${row.custom ? 'is-custom' : ''}" aria-selected="${n === active}">${esc(row.label)}</button></li>`).join('');
        if (active >= 0) input.setAttribute('aria-activedescendant', 'ask-opt-' + active);
        list.querySelectorAll('button').forEach((btn, n) => { btn.onmousedown = ev => ev.preventDefault(); btn.onclick = () => choose(n); });
      };
      const paint = () => {
        list.querySelectorAll('button').forEach((btn, n) => btn.setAttribute('aria-selected', n === active));
        if (active >= 0) input.setAttribute('aria-activedescendant', 'ask-opt-' + active);
        const current = list.querySelector('[aria-selected="true"]');
        if (current) current.scrollIntoView({ block: 'nearest' });
      };
      const choose = n => {
        const row = items[n];
        if (!row) return;
        input.value = row.value;
        justChose = true;
        close();
        input.focus();
      };
      const refresh = () => {
        const raw = input.value.trim();
        const q = foldName(raw);
        if (!q) { close(); return; }
        const options = opts.kind === 'make' ? namesFor('make') : namesFor('model', draft.make);
        const exact = options.find(m => foldName(m) === q);
        const rows = rankNames(options, q).map(m => ({label: m, value: m}));
        if (!exact && foldName(raw).length >= opts.min) {
          const custom = canonicalName(options, raw);
          rows.push({label: 'Use "' + custom + '"', value: custom, custom: true});
        }
        if (!rows.length) { close(); return; }
        open(rows);
      };
      input.setAttribute('role','combobox');
      input.setAttribute('aria-autocomplete','list');
      input.setAttribute('aria-expanded','false');
      input.setAttribute('aria-controls', opts.listId);
      input.addEventListener('input', () => { justChose = false; refresh(); });
      input.addEventListener('focus', () => { if (justChose) { justChose = false; return; } refresh(); });
      input.addEventListener('blur', () => setTimeout(close, 150));
      input.addEventListener('keydown', e => {
        if (!suggestOn) return;
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault(); e.stopPropagation();
          active = e.key === 'ArrowDown' ? (active + 1) % items.length : (active - 1 + items.length) % items.length;
          paint();
        } else if (e.key === 'Enter' && active >= 0) {
          e.preventDefault(); e.stopPropagation();
          choose(active);
        } else if (e.key === 'Escape') {
          e.preventDefault(); e.stopPropagation();
          close();
        }
      });
      const ready = () => {
        if (!input.isConnected) return;
        input.disabled = false;
        input.placeholder = opts.placeholder;
        if (input.value) refresh();
        if (!sectioned) input.focus();
      };
      if (typeof VehicleNames !== 'undefined' && VehicleNames.makes().length) ready();
      else loadCatalog().then(ready).catch(() => { if (input.isConnected) { input.disabled = false; input.placeholder = opts.placeholder; setErr('Could not load the list. You can still type your own.'); input.focus(); } });
    }

    function mountPhotos(body) {
      body.innerHTML = `<p class="ask-tip">Vehicles sell better with good photos. Don't chop your car off, let us see it!</p>
        <p class="ask-photo-count" id="ask-photo-count" aria-live="polite">0/${PHOTO_MAX}</p>
        <button type="button" class="ask-drop" id="ask-drop" data-autofocus>Add photos</button>
        <input class="ask-file" id="ask-files" type="file" accept="image/*" multiple tabindex="-1" aria-hidden="true">
        <p class="ask-photo-note" id="ask-photo-note"></p>
        <div class="ask-photos" id="ask-photos"></div>`;
      const host = document.getElementById('ask-photos');
      const input = document.getElementById('ask-files');
      if (input) { input.required = false; input.removeAttribute('required'); }
      const drop = document.getElementById('ask-drop');
      const countEl = document.getElementById('ask-photo-count');
      const noteEl = document.getElementById('ask-photo-note');
      let drag = null;

      const draw = () => {
        const full = draft.photos.length >= PHOTO_MAX;
        if (countEl) countEl.textContent = draft.photos.length + '/' + PHOTO_MAX;
        if (drop) { drop.hidden = full; drop.disabled = full; }
        if (input) input.disabled = full;
        if (noteEl && !full) noteEl.textContent = draft.photos.length ? '' : photoNudge;
        const ok = document.getElementById('ask-ok');
        if (ok && !ok.classList.contains('rev-wrap')) { ok.disabled = false; ok.textContent = draft.photos.length ? 'OK' : 'Continue'; }
        if (!isEdit) saveListDraft(draft, i);
        host.innerHTML = draft.photos.map((src, n) => `<div class="ask-photo shot${n === 0 ? ' is-cover' : ''}" data-i="${n}" tabindex="0" role="group" aria-label="${n === 0 ? 'Cover photo' : 'Photo ' + (n + 1)}. Use arrow keys to reorder">
          <img src="${src}" alt="">${photoMark()}
          ${n === 0 ? '<span class="ask-cover">Cover</span>' : ''}
          <button type="button" class="ask-x" data-remove="${n}" aria-label="Remove photo ${n + 1}">×</button>
        </div>`).join('');
      };
      const move = (from, to) => {
        if (to < 0 || to >= draft.photos.length || from === to) return;
        const [item] = draft.photos.splice(from, 1);
        draft.photos.splice(to, 0, item);
        draw();
        host.querySelector(`[data-i="${to}"]`)?.focus();
      };
      const add = async files => {
        const images = [...files].filter(f => /^image\//.test(f.type));
        const room = PHOTO_MAX - draft.photos.length;
        if (!images.length) { setErr('Those files are not giving photo. Use a JPG or PNG.'); return; }
        if (room <= 0) { if (noteEl) noteEl.textContent = '8 is the max.'; setErr(''); return; }
        const keep = images.slice(0, room);
        const truncated = images.length > room;
        setErr('');
        for (const file of keep) {
          try { draft.photos.push(await compress(file)); }
          catch (e) { setErr('One of those would not load. Try a JPG or PNG.'); }
        }
        if (draft.photos.length > PHOTO_MAX) draft.photos.length = PHOTO_MAX;
        draw();
        saveListDraft(draft, i);
        if (noteEl && truncated) noteEl.textContent = '8 is the max. Kept the first photos that fit.';
      };

      drop.onclick = () => input.click();
      input.onchange = () => { add(input.files); input.value = ''; };
      body.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('is-over'); });
      body.addEventListener('dragleave', () => drop.classList.remove('is-over'));
      body.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('is-over'); if (e.dataTransfer?.files) add(e.dataTransfer.files); });
      host.addEventListener('click', e => {
        const btn = e.target.closest('[data-remove]');
        if (!btn) return;
        draft.photos.splice(+btn.dataset.remove, 1);
        draw();
      });
      host.addEventListener('keydown', e => {
        const photo = e.target.closest('.ask-photo');
        if (!photo) return;
        const n = +photo.dataset.i;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); move(n, n - 1); }
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); move(n, n + 1); }
        if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); draft.photos.splice(n, 1); draw(); }
      });
      host.addEventListener('pointerdown', e => {
        const photo = e.target.closest('.ask-photo');
        if (!photo || e.target.closest('.ask-x')) return;
        drag = {from: +photo.dataset.i, x: e.clientX, y: e.clientY, moved: false, id: e.pointerId};
        host.setPointerCapture(e.pointerId);
      });
      host.addEventListener('pointermove', e => {
        if (!drag || e.pointerId !== drag.id) return;
        if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
        drag.moved = true;
        host.querySelector(`[data-i="${drag.from}"]`)?.classList.add('is-dragging');
        let to = -1;
        host.querySelectorAll('.ask-photo').forEach(el => {
          if (+el.dataset.i === drag.from) return;
          const r = el.getBoundingClientRect();
          if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) to = +el.dataset.i;
        });
        if (to < 0 || to === drag.from) return;
        const [item] = draft.photos.splice(drag.from, 1);
        draft.photos.splice(to, 0, item);
        drag.from = to;
        draw();
        host.querySelector(`[data-i="${to}"]`)?.classList.add('is-dragging');
      });
      host.addEventListener('pointerup', e => {
        if (!drag || e.pointerId !== drag.id) return;
        drag = null;
        host.querySelectorAll('.is-dragging').forEach(el => el.classList.remove('is-dragging'));
      });
      host.addEventListener('pointercancel', () => { drag = null; });
      draw();
    }

    function setErr(msg) {
      if (sectioned) {
        const host = errHost || root.querySelector('.es-sec');
        const out = host && host.querySelector('.es-err');
        if (out) out.textContent = msg || '';
        if (host) host.querySelectorAll('[data-es-field]').forEach(el => el.setAttribute('aria-invalid', msg ? 'true' : 'false'));
        return;
      }
      const el = document.getElementById('ask-err');
      if (el) el.textContent = msg || '';
      document.querySelectorAll('.ask [aria-labelledby="ask-q"]').forEach(el => el.setAttribute('aria-invalid', msg ? 'true' : 'false'));
    }

    let revState = 'idle', revRpm = 0, revRaf = 0, revStamp = 0, revRedline = false, revHeld = false, revHaptic, revHapticAt = 0;
    const REV_AT = 8000, REV_CLIMB_MS = 3200, REV_FLASH_MS = 400;
    const REV_GOLD = '#D9A441';
    function reducedMotion(){
      try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
      catch (e) { return false; }
    }
    function hapticOn(){
      try { return !reducedMotion() && window.matchMedia('(hover: none) and (pointer: coarse)').matches; }
      catch (e) { return false; }
    }
    function appleTouch(){
      try {
        const ua = navigator.userAgent || '';
        if (/iPhone|iPad|iPod/i.test(ua)) return true;
        return navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
      } catch (e) { return false; }
    }
    function hapticSwitch(){
      try {
        if (revHaptic && revHaptic.isConnected) return revHaptic;
        const label = document.createElement('label');
        label.className = 'rev-haptic';
        label.htmlFor = 'rev-haptic-switch';
        label.setAttribute('aria-hidden', 'true');
        const input = document.createElement('input');
        input.type = 'checkbox';
        input.id = 'rev-haptic-switch';
        input.setAttribute('switch', '');
        input.tabIndex = -1;
        input.setAttribute('aria-hidden', 'true');
        label.appendChild(input);
        document.body.appendChild(label);
        revHaptic = label;
        return label;
      } catch (e) { return null; }
    }
    function hapticPulse(strong){
      try {
        if (!hapticOn()) return;
        if (!appleTouch() && typeof navigator.vibrate === 'function') {
          let used = false;
          try { used = navigator.vibrate(strong ? [28, 20, 36, 20, 64] : 12) !== false; } catch (e) { used = false; }
          if (used) return;
        }
        const label = hapticSwitch();
        if (!label) return;
        const hits = strong ? 4 : 1;
        for (let n = 0; n < hits; n++) window.setTimeout(() => { try { label.click(); } catch (e) {} }, n * 32);
      } catch (e) {}
    }
    function revFeel(rpm, now){
      try {
        if (!revHeld || revRedline) return;
        const p = Math.max(0, Math.min(1, rpm / REV_AT));
        const gap = 210 - p * 160;
        if (!revHapticAt || now - revHapticAt >= gap) {
          revHapticAt = now;
          hapticPulse(false);
        }
      } catch (e) {}
    }
    function clearShake(){
      document.body.classList.remove('is-rev-shake');
      document.body.style.transform = '';
    }
    function paintShake(rpm, now){
      if (!revHeld || revRedline || reducedMotion()) { clearShake(); return; }
      const p = Math.max(0, Math.min(1, rpm / REV_AT));
      const amp = 0.5 + p * 3.2;
      const freq = 8 + p * 20;
      const t = now / 1000;
      const x = Math.sin(t * freq * Math.PI * 2) * amp;
      const y = Math.sin(t * freq * Math.PI * 2 * 1.31 + 0.7) * amp * 0.7;
      document.body.classList.add('is-rev-shake');
      document.body.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0)';
    }
    function revButton(){ return !editing && steps[i] && steps[i].id === 'post'; }
    function tachPolar(cx, cy, r, deg){ const a = deg * Math.PI / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; }
    function tachArc(cx, cy, r, start, end){
      const [x1, y1] = tachPolar(cx, cy, r, start);
      const [x2, y2] = tachPolar(cx, cy, r, end);
      const delta = ((end - start) % 360 + 360) % 360;
      const large = delta > 180 ? 1 : 0;
      return 'M ' + x1 + ' ' + y1 + ' A ' + r + ' ' + r + ' 0 ' + large + ' 1 ' + x2 + ' ' + y2;
    }
    function buildTach(svg){
      if (!svg || svg.dataset.built === '1') return;
      const cx = 130, cy = 125, r = 96;
      const ns = 'http://www.w3.org/2000/svg';
      const add = (name, attrs) => { const el = document.createElementNS(ns, name); for (const k in attrs) el.setAttribute(k, attrs[k]); svg.appendChild(el); return el; };
      add('circle', { cx, cy, r: 104, fill: '#0C0C0C', stroke: '#1C1C1C', 'stroke-width': 1 });
      for (let n = 0; n <= 16; n++) {
        const p = n / 16;
        const ang = (135 + 270 * p) * Math.PI / 180;
        const major = n % 2 === 0;
        const r1 = major ? r - 14 : r - 8;
        const r2 = r;
        add('line', { x1: cx + Math.cos(ang) * r1, y1: cy + Math.sin(ang) * r1, x2: cx + Math.cos(ang) * r2, y2: cy + Math.sin(ang) * r2, stroke: n >= 13 ? '#E5242B' : '#8A8A8A', 'stroke-width': major ? 2 : 1 });
        if (major) {
          const t = add('text', { x: cx + Math.cos(ang) * (r - 26), y: cy + Math.sin(ang) * (r - 26), fill: n >= 13 ? '#E5242B' : '#CFCFCF', 'font-family': 'Barlow Condensed, sans-serif', 'font-style': 'italic', 'font-weight': '800', 'font-size': '13', 'text-anchor': 'middle', 'dominant-baseline': 'middle' });
          t.textContent = String(n / 2);
        }
      }
      const arcD = tachArc(cx, cy, 78, 135, 405);
      add('path', { d: arcD, fill: 'none', stroke: '#222', 'stroke-width': 8, 'stroke-linecap': 'round' });
      add('path', { d: arcD, fill: 'none', stroke: REV_GOLD, 'stroke-width': 8, 'stroke-linecap': 'round', pathLength: '100', 'stroke-dasharray': '100', 'stroke-dashoffset': '100', 'data-el': 'arc' });
      add('path', { d: arcD, fill: 'none', stroke: '#E5242B', 'stroke-width': 16, 'stroke-linecap': 'round', pathLength: '100', 'stroke-dasharray': '100', 'stroke-dashoffset': '100', opacity: '0', 'data-el': 'glow', filter: 'blur(6px)' });
      const g = add('g', { 'data-el': 'needle', transform: 'rotate(225 130 125)' });
      const needle = document.createElementNS(ns, 'polygon');
      needle.setAttribute('points', '130,125 126,125 130,36 134,125');
      needle.setAttribute('fill', REV_GOLD);
      g.appendChild(needle);
      const hub = document.createElementNS(ns, 'circle');
      hub.setAttribute('cx', String(cx)); hub.setAttribute('cy', String(cy)); hub.setAttribute('r', '6'); hub.setAttribute('fill', REV_GOLD);
      g.appendChild(hub);
      svg.dataset.built = '1';
    }
    function revMarkup(){
      return `<svg viewBox="0 0 260 230" data-el="svg" aria-hidden="true"></svg><div class="rev-hub"><div class="rev-word">Hold<br>to post</div><div class="rev-sub">RPM × 1000</div></div>`;
    }
    function paintRev(rpm, flash){
      const btn = document.getElementById('ask-ok');
      if (!btn) return;
      const progress = Math.max(0, Math.min(REV_AT, rpm)) / REV_AT;
      const off = String(100 * (1 - progress));
      const arc = btn.querySelector('[data-el="arc"]');
      const glow = btn.querySelector('[data-el="glow"]');
      const needle = btn.querySelector('[data-el="needle"]');
      if (arc) { arc.setAttribute('stroke-dashoffset', off); arc.setAttribute('stroke', progress > 0.78 ? '#E5242B' : REV_GOLD); }
      if (glow) { glow.setAttribute('stroke-dashoffset', off); glow.style.opacity = String(flash || 0); }
      if (needle) needle.setAttribute('transform', 'rotate(' + (225 + 270 * progress) + ' 130 125)');
      btn.dataset.rpm = String(Math.round(rpm));
      btn.classList.toggle('is-revving', rpm > 6500 && revState === 'run');
    }
    function stopRevLoop(){ if (revRaf) cancelAnimationFrame(revRaf); revRaf = 0; }
    function revFrame(now){
      const btn = document.getElementById('ask-ok');
      if (!btn || revState !== 'run') return;
      const stamp = Number(btn.dataset.revStamp || 0);
      if (!stamp) { revRaf = requestAnimationFrame(revFrame); return; }
      const elapsed = now - stamp;
      const base = Math.min(REV_AT, (elapsed / REV_CLIMB_MS) * REV_AT);
      let flash = 0;
      if (elapsed >= REV_CLIMB_MS && elapsed < REV_CLIMB_MS + REV_FLASH_MS) {
        const ms = elapsed - REV_CLIMB_MS;
        flash = (Math.sin(ms / 40) * 0.5 + 0.5) * 0.9;
      }
      revRpm = base;
      paintRev(base, flash);
      paintShake(base, now);
      revFeel(base, now);
      if (base >= REV_AT && !revRedline) {
        revRedline = true;
        clearShake();
        hapticPulse(true);
      }
      if (elapsed < REV_CLIMB_MS + REV_FLASH_MS) revRaf = requestAnimationFrame(revFrame);
    }
    function postReady(){
      const step = steps[i];
      if (step && step.read) step.read();
      for (let n = 0; n < steps.length; n++) {
        const msg = steps[n].validate ? steps[n].validate() : '';
        if (msg) {
          setErr(msg);
          const bad = steps[n].invalid || (() => document.querySelector('.ask [data-autofocus]')?.focus());
          bad();
          return false;
        }
      }
      setErr('');
      return true;
    }
    function startHold(){
      if (!revButton() || revState !== 'idle') return;
      if (!postReady()) { revHeld = false; clearShake(); return; }
      hapticSwitch();
      revState = 'run';
      revHeld = true;
      revHapticAt = performance.now();
      revRedline = false;
      hapticPulse(false);
      stopRevLoop();
      const btn = document.getElementById('ask-ok');
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      busy = true;
      clearHiddenPower();
      if (btn) btn.disabled = true;
      if (!reduced && btn) {
        btn.dataset.revCommit = '1';
        btn.dataset.revDefer = '1';
        btn.dataset.revSync = '1';
        const road = document.getElementById('post-road');
        if (road) road.classList.add('is-burning');
        loadBurnout().then(() => {
          if (!btn.isConnected || !window.playBurnout || revState !== 'run') return;
          revStamp = performance.now();
          revRaf = requestAnimationFrame(revFrame);
          const cancel = playBurnout(burnoutLane(draft.sec), btn, () => {
            btn._revBurnoutDone = true;
            if (typeof btn._revGo === 'function') btn._revGo();
          });
          if (typeof cancel === 'function') btn._revCancel = cancel;
        }).catch(() => {});
      }
      opts.publish({...draft, photos: draft.photos.slice()}).then(() => { if (!isEdit) clearListDraft(); }).catch(e => {
        busy = false;
        revState = 'idle';
        revRpm = 0;
        revHeld = false;
        revHapticAt = 0;
        revRedline = false;
        stopRevLoop();
        clearShake();
        if (btn) {
          btn.disabled = false;
          if (typeof btn._dropGarage === 'function') btn._dropGarage();
          btn.dataset.revCommit = '';
          btn.dataset.revDefer = '';
          btn.dataset.revSync = '';
          btn.classList.remove('is-revving', 'is-out', 'is-live');
          const road = document.getElementById('post-road');
          if (road) road.classList.remove('is-burning');
          const stage = document.querySelector('.post-live');
          if (stage) {
            stage.classList.remove('is-clear');
            stage.querySelectorAll('.post-back, .post-title, .post-sub, .post-road').forEach(n => n.removeAttribute('aria-hidden'));
          }
          if (typeof btn._revCancel === 'function') { try { btn._revCancel(false); } catch (err) {} }
          const overlay = document.getElementById('imdrivn-burnout-overlay');
          if (overlay) overlay.remove();
          const prev = btn.getAttribute('data-imdrivn-burnout-html');
          if (prev) {
            btn.innerHTML = prev;
            btn.removeAttribute('data-imdrivn-burnout-prev');
            btn.removeAttribute('data-imdrivn-burnout-html');
          }
          btn.style.transform = '';
          btn.style.boxShadow = '';
          btn.setAttribute('aria-label', 'Post ad (hold or tap)');
          const svg = btn.querySelector('[data-el="svg"]');
          if (svg) { svg.dataset.built = ''; svg.replaceChildren(); buildTach(svg); }
          paintRev(0, 0);
          wireRev(btn);
        }
        setErr(e && e.message ? e.message : 'Could not save that. Try again in a moment.');
      });
    }
    function releaseHold(){
      revHeld = false;
      clearShake();
    }
    function wireRev(btn){
      if (!btn) return;
      const stopGesture = e => { if (e.cancelable) e.preventDefault(); };
      if (btn._revTouch) btn.removeEventListener('touchstart', btn._revTouch);
      btn._revTouch = stopGesture;
      btn.addEventListener('touchstart', stopGesture, {passive: false});
      btn.onpointerdown = e => {
        if (e.button != null && e.button !== 0) return;
        if (e.cancelable) e.preventDefault();
        try { btn.setPointerCapture(e.pointerId); } catch (err) {}
        startHold();
      };
      btn.onpointerup = () => releaseHold();
      btn.onpointercancel = () => releaseHold();
      btn.onpointerleave = () => { if (revState === 'hold') releaseHold(); };
      btn.oncontextmenu = e => { e.preventDefault(); };
      btn.onselectstart = e => { e.preventDefault(); };
      btn.onclick = e => { e.preventDefault(); };
      const live = btn.closest('.post-live');
      if (live && !live.dataset.revGuard) {
        live.dataset.revGuard = '1';
        live.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('#ask-ok')) e.preventDefault(); });
        live.addEventListener('selectstart', e => { if (e.target.closest && e.target.closest('#ask-ok')) e.preventDefault(); });
        live.addEventListener('touchstart', e => { if (e.target.closest && e.target.closest('#ask-ok') && e.cancelable) e.preventDefault(); }, {passive: false});
      }
      if (ListFlow._revRelease) {
        document.removeEventListener('pointerup', ListFlow._revRelease);
        document.removeEventListener('pointercancel', ListFlow._revRelease);
      }
      ListFlow._revRelease = releaseHold;
      document.addEventListener('pointerup', releaseHold);
      document.addEventListener('pointercancel', releaseHold);
    }
    function postScreen(dir){
      const lane = burnoutLane(draft.sec);
      return `<div class="ask-slide post-slide${dir > 0 ? ' from-right' : dir < 0 ? ' from-left' : ''}" role="group" aria-labelledby="ask-q"><div class="post-live">
        <button type="button" class="post-back" id="ask-back">Back</button>
        <h2 class="post-title" id="ask-q">Ready to go live?</h2>
        <p class="post-sub">Last step · Your ad is ready to post</p>
        <div class="post-road" id="post-road" data-lane="${esc(lane)}"></div>
        <button type="button" class="rev-wrap post-go" id="ask-ok" aria-label="Post ad (hold or tap)">${revMarkup()}</button>
        <p class="ask-err" id="ask-err" role="alert"></p>
      </div></div>`;
    }
    function render(dir) {
      const step = steps[i];
      const bar = root.querySelector('.ask-bar');
      bar.setAttribute('aria-valuenow', String(i + 1));
      bar.setAttribute('aria-valuemax', String(steps.length));
      bar.setAttribute('aria-valuetext', `Step ${i + 1} of ${steps.length}`);
      bar.firstElementChild.style.width = ((i + 1) / steps.length * 100) + '%';
      const stage = root.querySelector('.ask-stage');
      if (step.id === 'post') {
        stage.innerHTML = postScreen(dir);
        const road = document.getElementById('post-road');
        loadBurnout().then(() => { if (window.playBurnout && playBurnout.warm) playBurnout.warm(burnoutLane(draft.sec)); }).catch(() => {});
        stopRevLoop();
        if (revState !== 'posting') revState = 'idle';
        const okBtn = document.getElementById('ask-ok');
        buildTach(okBtn.querySelector('[data-el="svg"]'));
        paintRev(0, 0);
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) { wireRev(okBtn); }
        else okBtn.onclick = () => { ok(); };
        document.getElementById('ask-back').onclick = () => { back(); };
        okBtn.focus({preventScroll: true});
        return;
      }
      stage.innerHTML = `<div class="ask-slide${dir > 0 ? ' from-right' : dir < 0 ? ' from-left' : ''}" role="group" aria-labelledby="ask-q">
        <p class="ask-count">Step ${i + 1} of ${steps.length}</p>
        <h2 class="ask-q" id="ask-q">${step.question}</h2>
        <p class="ask-hint" id="ask-hint">${step.hint || ''}</p>
        <div class="ask-body" id="ask-body"></div>
        <p class="ask-err" id="ask-err" role="alert"></p>
        <div class="ask-nav">
          <button type="button" class="btn" id="ask-back" ${i === 0 ? 'hidden' : ''}>Back</button>
          <button type="button" class="btn solid${i === steps.length - 1 && !editing ? ' rev-post' : ''}" id="ask-ok"${i === steps.length - 1 && !editing ? ' aria-label="Post ad (hold or tap)"' : ''}>${i === steps.length - 1 && !editing ? revMarkup() : (i === steps.length - 1 ? submitLabel : 'OK')}</button>
        </div>
        ${i === steps.length - 1 ? '' : '<p class="ask-key">Enter ↵</p>'}
      </div>`;
      step.mount(document.getElementById('ask-body'));
      stopRevLoop();
      if (revState !== 'posting') revState = 'idle';
      const okBtn = document.getElementById('ask-ok');
      if (revButton() && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) { wireRev(okBtn); loadBurnout(); }
      else okBtn.onclick = () => { ok(); };
      document.getElementById('ask-back').onclick = () => { back(); };
      const focusEl = step.focusOk ? document.getElementById('ask-ok') : stage.querySelector('[data-autofocus]');
      if (focusEl) {
        focusEl.focus({preventScroll: true});
        if (typeof focusEl.setSelectionRange === 'function' && focusEl.value) {
          const n = focusEl.value.length;
          try { focusEl.setSelectionRange(n, n); } catch (e) {}
        }
      }
    }

    function back() {
      if (busy || i === 0) return;
      steps[i].read?.();
      go(-1);
    }

    function go(delta) {
      const next = i + delta;
      if (next < 0 || next >= steps.length) return;
      i = next;
      if (!isEdit) saveListDraft(draft, i);
      render(delta);
    }

    async function ok() {
      if (busy) return;
      const step = steps[i];
      step.read?.();
      const msg = step.validate ? step.validate() : '';
      if (msg) { setErr(msg); (step.invalid || (() => document.querySelector('.ask [data-autofocus]')?.focus()))(); return; }
      setErr('');
      if (i < steps.length - 1) { go(1); return; }
      clearHiddenPower();
      busy = true;
      const btn = document.getElementById('ask-ok');
      if (btn) btn.disabled = true;
      try {
        await opts.publish({...draft, photos: draft.photos.slice()});
        if (!isEdit) clearListDraft();
      } catch (e) {
        busy = false;
        if (btn) btn.disabled = false;
        setErr(e && e.message ? e.message : 'Could not save that. Try again in a moment.');
      }
    }

    function onKey(e) {
      if (sectioned) return;
      if (e.target.closest && e.target.closest('.draft-resume-dialog')) return;
      const ask = document.querySelector('.ask');
      if (!ask || !ask.isConnected || e.key !== 'Enter' || e.shiftKey || e.altKey || e.isComposing || e.repeat) return;
      if (!e.target.closest || !e.target.closest('.ask')) return;
      // BB-142: Enter in the description starts a new line (phone, iPad and desktop). The OK button moves on.
      if (e.target.id === 'ask-desc') return;
      if (e.target.id === 'ask-rego') { e.preventDefault(); document.getElementById('ask-vin')?.focus(); return; }
      if (e.target.closest('#ask-back') || e.target.closest('[data-choice="sec"]') || e.target.closest('[data-choice="trans"]') || e.target.closest('[data-choice="induct"]') || e.target.closest('[data-choice="condition"]')) return;
      if (e.target.closest('#ask-makes') || e.target.closest('#ask-models') || e.target.closest('#ask-places')) return;
      const stateBtn = e.target.closest('[data-choice="state"]');
      if (stateBtn) stateBtn.parentElement.querySelectorAll('[data-choice="state"]').forEach(b => b.setAttribute('aria-pressed', b === stateBtn));
      e.preventDefault();
      if (revButton() && !window.matchMedia('(prefers-reduced-motion: reduce)').matches && (e.key === 'Enter' || e.key === ' ')) { if (!e.repeat) startHold(); return; }
      ok();
    }
    function onKeyUp(e){
      if (e.key !== 'Enter' && e.key !== ' ') return;
      releaseHold();
    }

    if (ListFlow._key) document.removeEventListener('keydown', ListFlow._key);
    if (ListFlow._keyUp) document.removeEventListener('keyup', ListFlow._keyUp);
    ListFlow._key = onKey;
    ListFlow._keyUp = onKeyUp;
    document.addEventListener('keydown', onKey);
    document.addEventListener('keyup', onKeyUp);

    rebuildSteps();
    if (!isEdit && resume && !(opts && (opts.startAt === 'photos' || opts.startAt === 'post'))) {
      const next = typeof saved.step === 'number' && saved.step > 0 ? Math.floor(saved.step) : 0;
      i = next < 0 ? 0 : next;
      if (i >= steps.length) i = Math.max(0, steps.length - 1);
    }
    if (opts && (opts.startAt === 'photos' || opts.startAt === 'post')) {
      const at = steps.findIndex(step => step.id === opts.startAt);
      if (at >= 0) i = at;
    }
    function startSections() {
      const DEFS = [
        {key: 'photos', label: 'Photos', btn: 'Save photos', steps: ['photos'], fields: ['photos']},
        {key: 'vehicle', label: 'Vehicle and specs', btn: 'Save vehicle and specs', steps: ['section', 'make', 'model', 'year', 'transmission', 'cylinders', 'induction', 'km', 'condition'], fields: ['sec', 'make', 'model', 'year', 'transmission', 'cylinders', 'induction', 'km', 'condition']},
        // Joe: price and location are one section
        {key: 'price', label: 'Price and location', btn: 'Save price and location', steps: ['price', 'place'], fields: ['price', 'suburb', 'state', 'postcode', 'lat', 'lng']},
        {key: 'details', label: 'Heading and description', btn: 'Save heading and description', steps: ['heading', 'desc'], fields: ['tagline', 'heading', 'desc']},
        {key: 'identity', label: 'Rego and VIN', btn: 'Save rego and VIN', steps: ['identity'], fields: ['rego', 'vin']},
        {key: 'contact', label: 'Contact details', btn: 'Save contact details', steps: ['contact'], fields: ['name', 'email', 'phone']}
      ];
      // What the server holds right now. A section save sends this plus ONLY that section's fields, so other sections can never be wiped or half saved.
      const baseline = Object.assign({}, draft, {photos: draft.photos.slice()});
      const stepFor = id => allSteps.find(s => s.id === id);
      const live = def => def.steps.map(stepFor).filter(s => s && steps.includes(s));
      const secEl = key => root.querySelector('[data-es="' + key + '"]');
      const reduced = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
      const clean = s => String(s || '').replace(/\s+/g, ' ').trim();
      let sectionBusy = false, current = DEFS[0].key, statusTimer = {};

      function mountSection(def) {
        const sec = secEl(def.key);
        const body = sec.querySelector('.es-body');
        const list = live(def);
        body.innerHTML = list.map((s, n) => '<div class="es-block">' +
          (list.length > 1 ? '<p class="es-q" id="es-' + def.key + '-q' + n + '">' + s.question + '</p>' : '') +
          (s.hint ? '<p class="es-hint" id="es-' + def.key + '-h' + n + '">' + (def.key === 'photos' ? 'First photo is the cover. Drag to reorder. Up to 8.' : s.hint) + '</p>' : '') +
          '<div class="ask-body es-fields"></div></div>').join('');
        list.forEach((s, n) => {
          const host = body.querySelectorAll('.es-fields')[n];
          s.mount(host);
          const label = list.length > 1 ? 'es-' + def.key + '-q' + n : 'es-' + def.key + '-h';
          host.querySelectorAll('[aria-labelledby="ask-q"]').forEach(el => {
            el.setAttribute('aria-labelledby', label);
            el.setAttribute('aria-describedby', (s.hint ? 'es-' + def.key + '-h' + n + ' ' : '') + 'es-' + def.key + '-err');
            if (el.matches('input,textarea')) { el.setAttribute('data-es-field', ''); el.removeAttribute('data-autofocus'); }
          });
        });
      }

      function setStatus(key, text, kind) {
        const el = secEl(key).querySelector('.es-status');
        clearTimeout(statusTimer[key]);
        el.textContent = text || '';
        el.className = 'es-status' + (kind ? ' is-' + kind : '');
        if (kind === 'ok' || kind === 'note') statusTimer[key] = setTimeout(() => { el.textContent = ''; el.className = 'es-status'; }, 6000);
      }

      // Round 3: one section on screen at a time. The others stay mounted (so typed values survive) but hidden.
      function showSection(key, o) {
        const sec = secEl(key);
        if (!sec) return;
        DEFS.forEach(d => { const el = secEl(d.key); if (el) el.hidden = d.key !== key; });
        setCurrent(key);
        const at = DEFS.findIndex(d => d.key === key);
        sec.querySelectorAll('[data-prev]').forEach(b => { b.hidden = at <= 0; });
        sec.querySelectorAll('[data-next]').forEach(b => { b.hidden = at >= DEFS.length - 1; });
        if (!(o && o.noScroll)) {
          try { window.scrollTo({top: 0, behavior: reduced() ? 'instant' : 'smooth'}); } catch (e) { window.scrollTo(0, 0); }
        }
        setTimeout(() => { try { sec.focus({preventScroll: true}); } catch (e) {} }, 60);
      }
      function setCurrent(key) {
        current = key;
        const def = DEFS.find(d => d.key === key);
        const cur = root.querySelector('.es-dd-cur');
        if (cur && def) cur.textContent = def.label;
        root.querySelectorAll('.es-dd-list [data-go]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.go === key)));
      }
      // Menu, Previous and Next all come through here: save what changed first, stay put if that fails.
      async function switchTo(key) {
        if (key === current) return;
        if (touchedSecs.size) {
          const r = await persist({host: current, quiet: true});
          if (!r.ok) { flash(r.error || 'Could not save that. Try again in a moment.', 'error'); return; }
          if (!r.none) flash('Saved');
        }
        showSection(key);
      }

      function paintTitle() {
        const t = root.querySelector('.es-title');
        if (t) t.textContent = suggested(baseline) || 'Your ad';
      }

      // ---- Saving (BB-146 v2): every Save sends ONE update holding only the fields that changed, across all sections ----
      const touchedSecs = new Set();
      let allowLeave = false, lastHash = location.hash;
      const same = (a, b) => Array.isArray(a) || Array.isArray(b) ? (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, n) => x === b[n])) : String(a == null ? '' : a) === String(b == null ? '' : b);
      const boostedSec = s => s === 'performance' || s === 'supercars';
      function flash(text, kind) {
        if (typeof toast !== 'function') return;
        toast(text, kind);
        const tel = document.getElementById('toast');
        if (tel) tel.classList.add('es-toast'); // bottom of the screen above the bottom bar, never over a heading
        clearTimeout(toast._t);
        toast._t = setTimeout(() => { const el = document.getElementById('toast'); if (el && el.isConnected) el.remove(); }, kind === 'error' ? 5000 : 2200);
      }
      function paintUnsaved() {
        const chip = root.querySelector('.es-unsaved');
        if (chip) chip.hidden = !touchedSecs.size;
      }
      // Reads the sections the member touched, validates them, and works out exactly which fields differ from what is saved.
      function collect() {
        const defs = DEFS.filter(d => touchedSecs.has(d.key));
        defs.forEach(d => live(d).forEach(s => { try { if (s.read) s.read(); } catch (e) {} }));
        for (const d of defs) {
          for (const s of live(d)) {
            const msg = s.validate ? s.validate() : '';
            if (msg) return {error: msg, def: d, step: s};
          }
        }
        const merged = Object.assign({}, baseline, {photos: baseline.photos.slice()});
        const changed = [];
        defs.forEach(d => d.fields.forEach(k => {
          if (k === 'tagline' || k === 'heading') return;
          const v = k === 'photos' ? draft.photos.slice() : draft[k];
          if (!same(v, baseline[k])) { merged[k] = v; changed.push(k); }
        }));
        if (!boostedSec(merged.sec)) {
          ['cylinders', 'induction'].forEach(k => { if (merged[k] !== '' && !changed.includes(k) && changed.includes('sec')) { merged[k] = ''; changed.push(k); } });
        }
        const tagChanged = touchedSecs.has('details') && !same(draft.tagline, baseline.tagline);
        if (tagChanged) merged.tagline = draft.tagline;
        if (tagChanged || suggested(merged) !== suggested(baseline)) {
          merged.heading = clean(suggested(merged) + (merged.tagline ? ' ' + merged.tagline : ''));
          if (merged.heading !== baseline.heading) changed.push('heading');
        }
        const secs = DEFS.filter(d => d.fields.some(k => changed.includes(k) || (k === 'tagline' && tagChanged)));
        return {error: '', merged, changed, secs, defs};
      }
      function unsavedNow() {
        if (!touchedSecs.size) return false;
        const c = collect();
        return !!c.error || c.changed.length > 0;
      }
      function lockSaves(on, label, activeKey) {
        root.querySelectorAll('.es-save, .es-all').forEach(b => {
          b.disabled = on;
          if (b.classList.contains('es-save')) { const d = DEFS.find(x => x.key === b.dataset.save); b.textContent = on && d.key === activeKey ? label : d.btn; }
        });
      }
      // opts: {host: section key to show server errors in, quiet: do not move focus/scroll}. Returns {ok, none, error, def}.
      async function persist(o) {
        o = o || {};
        if (sectionBusy || busy) return {ok: false, error: 'Still saving.'};
        root.querySelectorAll('.es-err').forEach(e => { e.textContent = ''; });
        const c = collect();
        if (c.error) {
          errHost = secEl(c.def.key);
          setErr(c.error);
          if (!o.quiet) (c.step.invalid || (() => errHost.querySelector('[data-es-field]')?.focus()))();
          return {ok: false, error: c.error, def: c.def};
        }
        if (!c.changed.length) {
          touchedSecs.clear();
          DEFS.forEach(d => { if (!statusTimer[d.key]) setStatus(d.key, '', ''); });
          paintUnsaved();
          return {ok: true, none: true};
        }
        sectionBusy = true;
        lockSaves(true, 'Saving...', o.host);
        try {
          const res = await opts.save(c.merged, c.changed.slice());
          c.changed.forEach(k => { baseline[k] = k === 'photos' ? c.merged.photos.slice() : c.merged[k]; });
          if (c.merged.tagline !== undefined) baseline.tagline = c.merged.tagline;
          baseline.heading = c.merged.heading;
          draft.heading = c.merged.heading;
          if (c.changed.includes('photos') && res && Array.isArray(res.photos)) {
            draft.photos = res.photos.slice(0, PHOTO_MAX);
            baseline.photos = draft.photos.slice();
            mountSection(DEFS[0]);
          }
          if (c.changed.includes('year') || c.changed.includes('make') || c.changed.includes('model')) {
            // the heading chip shows the vehicle name, so redraw that section, keeping whatever is typed in it
            const dets = DEFS.find(d => d.key === 'details');
            live(dets).forEach(st => { try { if (st.read) st.read(); } catch (e) {} });
            mountSection(dets);
          }
          const was = new Set(touchedSecs);
          touchedSecs.clear();
          DEFS.forEach(d => { if (c.secs.includes(d) || d.key === o.host) setStatus(d.key, 'Saved', 'ok'); else if (was.has(d.key)) setStatus(d.key, '', ''); });
          paintTitle();
          paintUnsaved();
          return {ok: true, changed: c.changed, secs: c.secs};
        } catch (e) {
          let msg = e && e.message ? e.message : 'Could not save that. Try again in a moment.';
          // The server checks the whole ad. If the problem sits in another section, say where to fix it.
          const where = /condition|auto or manual|pick auto|cylinders|lane/i.test(msg) && !touchedSecs.has('vehicle') ? 'Vehicle and specs' : (/email|mobile/i.test(msg) && !touchedSecs.has('contact') ? 'Contact details' : '');
          if (where) msg += ' Fix it in ' + where + ' and save again.';
          errHost = secEl(o.host && secEl(o.host) ? o.host : (c.secs[0] ? c.secs[0].key : DEFS[0].key));
          setErr(msg);
          return {ok: false, error: msg};
        } finally {
          sectionBusy = false;
          lockSaves(false);
        }
      }
      async function onSave(key) {
        const r = await persist({host: key});
        if (r.ok && r.none) setStatus(key, 'No changes to save', 'note');
        else if (!r.ok && r.def) showSection(r.def.key);
      }
      async function finish() {
        const r = await persist({host: 'all'});
        if (!r.ok) { if (r.def) showSection(r.def.key); return; }
        allowLeave = true;
        if (typeof opts.finish === 'function') opts.finish();
      }
      function askLeave(target) {
        if (document.querySelector('.es-dialog')) return;
        const dlg = document.createElement('div');
        dlg.className = 'es-dialog';
        dlg.setAttribute('role', 'alertdialog');
        dlg.setAttribute('aria-modal', 'true');
        dlg.setAttribute('aria-labelledby', 'es-dlg-t');
        dlg.innerHTML = '<div class="es-dialog-card"><h2 id="es-dlg-t">You have unsaved changes</h2><p>Leave this page and they are lost. Or save them first.</p>' +
          '<p class="es-err" id="es-dlg-err" role="alert"></p>' +
          '<div class="es-dialog-acts"><button type="button" class="btn es-save" data-d="save">Save and leave</button><button type="button" class="btn" data-d="leave">Leave without saving</button><button type="button" class="btn" data-d="stay">Stay and keep editing</button></div></div>';
        document.body.appendChild(dlg);
        const out = () => { dlg.remove(); document.removeEventListener('keydown', esc); };
        const esc = e => { if (e.key === 'Escape') { e.preventDefault(); out(); } };
        document.addEventListener('keydown', esc);
        dlg.querySelector('[data-d="stay"]').onclick = out;
        dlg.querySelector('[data-d="leave"]').onclick = () => { allowLeave = true; out(); if (pending && pending.go) pending.go(); else location.hash = target; };
        dlg.querySelector('[data-d="save"]').onclick = async () => {
          const r = await persist({host: DEFS[0].key, quiet: true});
          if (r.ok) { allowLeave = true; out(); if (pending && pending.go) pending.go(); else location.hash = target; }
          else { dlg.querySelector('#es-dlg-err').textContent = r.error || 'Could not save.'; }
        };
        dlg.querySelector('[data-d="stay"]').focus();
      }
      // Round 4: every way of leaving the edit page (links, logo, bottom bar, View ad, any route change, browser Back) is caught here.
      let pending = null;
      const pageAlive = () => root.isConnected && !!root.querySelector('[data-es-page]');
      window.__leaveGuard = () => {
        if (!pageAlive()) { window.__leaveGuard = null; return false; }
        if (allowLeave || location.hash === lastHash) return false;
        if (!unsavedNow()) { lastHash = location.hash; return false; }
        const target = location.hash;
        history.replaceState(history.state, '', location.pathname + location.search + lastHash);
        pending = {go: () => { location.hash = target; }};
        askLeave(target);
        return true;
      };
      // Show the page the edit was opened from. With no page of our own behind it (deep link), go to My ads.
      function returnToOpener() {
        allowLeave = true;
        let inapp = false;
        try { inapp = sessionStorage.getItem('imdrivn_inapp') === '1'; } catch (e) {}
        if (!inapp && history.length <= 2) {
          if (location.hash !== '#/garage/ads') location.hash = '#/garage/ads'; else if (typeof route === 'function') route();
          return;
        }
        if (typeof route === 'function') route();
      }
      // One extra history entry while editing, so Back lands on it and we can ask before leaving.
      try { history.pushState({esSentinel: 1}, '', location.href); } catch (e) {}
      window.addEventListener('popstate', function backGuard() {
        if (!pageAlive()) { window.removeEventListener('popstate', backGuard); return; }
        if (allowLeave) return;
        if (history.state && history.state.esSentinel) return;
        // Back was pressed. The edit page sits on top of the page it was opened from (same entry), so go back to that page, not past it.
        if (!unsavedNow()) { returnToOpener(); return; } // nothing unsaved: no prompt
        // Put the extra entry back and ask.
        try { history.pushState({esSentinel: 1}, '', location.href); } catch (e) {}
        pending = {go: () => { allowLeave = true; history.back(); setTimeout(returnToOpener, 60); }};
        askLeave(location.hash);
      });
      window.addEventListener('beforeunload', function warn(e) {
        if (!root.isConnected || !root.querySelector('[data-es-page]')) { window.removeEventListener('beforeunload', warn); return; }
        if (!allowLeave && unsavedNow()) { e.preventDefault(); e.returnValue = ''; }
      });

      const jumpHtml = '<div class="es-jumpbar"><div class="es-jumpin"><span class="es-jump-l" id="es-jump-l">Jump to</span>' +
        '<div class="es-dd"><button type="button" class="es-dd-btn" id="es-dd-btn" aria-haspopup="listbox" aria-expanded="false" aria-controls="es-dd-list" aria-labelledby="es-jump-l es-dd-btn"><span class="es-dd-cur"></span><svg class="es-dd-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>' +
        '<ul class="es-dd-list" id="es-dd-list" role="listbox" aria-labelledby="es-jump-l" hidden>' +
        DEFS.map((d, n) => '<li role="presentation"><button type="button" role="option" data-go="' + d.key + '" aria-selected="false"><span class="es-dd-n">' + (n + 1) + '</span>' + d.label + '</button></li>').join('') +
        '</ul></div><span class="es-unsaved" role="status" hidden>Unsaved changes</span></div></div>';
      // One markup for every width. CSS puts the jump control top right of the header on iPad and desktop, and under the header text on mobile. It never sticks.
      root.innerHTML = '<div class="es-page" data-es-page>' +
        '<div class="es-toprow"><header class="es-head"><p class="es-eyebrow">Edit your ad</p><h1 class="es-title"></h1>' +
        '<p class="es-sub">Pick a section from the menu. Any Save button saves everything you changed. Switching section saves first.</p>' +
        (opts.viewId ? '<a class="es-view" href="#/car/' + esc(opts.viewId) + '">View ad</a>' : '') + '</header>' +
        jumpHtml + '</div>' +
        DEFS.map((d, n) => '<section class="es-sec" data-es="' + d.key + '" id="es-' + d.key + '" tabindex="-1" aria-labelledby="es-' + d.key + '-title">' +
          '<h2 class="es-h" id="es-' + d.key + '-title"><span class="es-n" aria-hidden="true">' + (n + 1) + '</span>' + d.label + '</h2>' +
          '<div class="es-body"></div>' +
          '<p class="ask-err es-err" id="es-' + d.key + '-err" role="alert"></p>' +
          '<div class="es-foot"><button type="button" class="btn es-save" data-save="' + d.key + '">' + d.btn + '</button><span class="es-status" role="status" aria-live="polite"></span>' +
          '<span class="es-pn"><button type="button" class="es-pn-b" data-prev>Previous</button><button type="button" class="es-pn-b" data-next>Next</button></span></div></section>').join('') +
'</div>';

      DEFS.forEach(mountSection);
      paintTitle();
      onCategory = () => {
        const def = DEFS[1];
        live(def).forEach(s => { try { if (s.read) s.read(); } catch (e) {} });
        mountSection(def);
        const picked = secEl('vehicle').querySelector('[data-choice="sec"][aria-pressed="true"]');
        if (picked) picked.focus({preventScroll: true});
      };

      const page = root.querySelector('.es-page');
      const dd = document.getElementById('es-dd-btn');
      const menu = document.getElementById('es-dd-list');
      const closeMenu = (refocus) => { menu.hidden = true; dd.setAttribute('aria-expanded', 'false'); if (refocus) dd.focus({preventScroll: true}); };
      const openMenu = () => {
        menu.hidden = false;
        dd.setAttribute('aria-expanded', 'true');
        (menu.querySelector('[aria-selected="true"]') || menu.querySelector('[data-go]')).focus({preventScroll: true});
      };
      dd.onclick = () => { if (menu.hidden) openMenu(); else closeMenu(false); };
      menu.addEventListener('click', e => {
        const b = e.target.closest('[data-go]');
        if (!b) return;
        closeMenu(false);
        switchTo(b.dataset.go);
      });
      root.querySelectorAll('[data-prev]').forEach(b => { b.onclick = () => { const at = DEFS.findIndex(d => d.key === current); if (at > 0) switchTo(DEFS[at - 1].key); }; });
      root.querySelectorAll('[data-next]').forEach(b => { b.onclick = () => { const at = DEFS.findIndex(d => d.key === current); if (at < DEFS.length - 1) switchTo(DEFS[at + 1].key); }; });
      menu.addEventListener('keydown', e => {
        const items = [...menu.querySelectorAll('[data-go]')];
        const at = items.indexOf(document.activeElement);
        if (e.key === 'ArrowDown') { e.preventDefault(); items[Math.min(items.length - 1, at + 1)].focus(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); items[Math.max(0, at - 1)].focus(); }
        else if (e.key === 'Home') { e.preventDefault(); items[0].focus(); }
        else if (e.key === 'End') { e.preventDefault(); items[items.length - 1].focus(); }
        else if (e.key === 'Escape') { e.preventDefault(); closeMenu(true); }
        else if (e.key === 'Tab') closeMenu(false);
      });
      dd.addEventListener('keydown', e => { if (e.key === 'ArrowDown' && menu.hidden) { e.preventDefault(); openMenu(); } else if (e.key === 'Escape' && !menu.hidden) { e.preventDefault(); closeMenu(true); } });
      document.addEventListener('pointerdown', function away(e) {
        if (!page.isConnected) { document.removeEventListener('pointerdown', away); return; }
        if (!menu.hidden && !e.target.closest('.es-dd')) closeMenu(false);
      });
      root.querySelectorAll('[data-save]').forEach(b => { b.onclick = () => { onSave(b.dataset.save); }; });
      const touched = e => {
        const sec = e.target.closest && e.target.closest('.es-sec');
        if (!sec || sec.dataset.es === 'all' || sectionBusy) return;
        errHost = sec;
        if (e.type === 'click' && !e.target.closest('button, [data-choice], .ask-photos')) return;
        if (e.target.closest('.es-save')) return;
        touchedSecs.add(sec.dataset.es);
        setStatus(sec.dataset.es, 'Unsaved changes', 'dirty');
        paintUnsaved();
      };
      page.addEventListener('input', touched);
      page.addEventListener('change', touched);
      page.addEventListener('keydown', e => { if (e.target.closest && e.target.closest('.ask-photo') && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Delete', 'Backspace'].includes(e.key)) touched(e); });
      page.addEventListener('click', touched);
      page.addEventListener('focusin', e => { const sec = e.target.closest && e.target.closest('.es-sec'); if (sec) errHost = sec; });
      const startKey = opts && DEFS.some(d => d.key === opts.startAt) ? opts.startAt : (opts && opts.startAt === 'photos' ? 'photos' : DEFS[0].key);
      showSection(startKey, {noScroll: !(opts && opts.startAt)});
      if (opts && opts.startAt === 'photos') {
        const drop = document.getElementById('ask-drop');
        if (drop) drop.classList.add('is-photo-target');
      }
    }

    if (sectioned) { startSections(); return; }
    const openAtPhotos = !!(opts && opts.startAt === 'photos' && steps[i] && steps[i].id === 'photos');
    root.innerHTML = `<div class="ask">
      <div class="ask-bar" role="progressbar" aria-valuemin="1" aria-valuemax="${steps.length}" aria-valuenow="1" aria-label="Listing progress"><span></span></div>
      <div class="ask-stage"></div>
    </div>`;
    render(0);
    const remember = () => {
      if (isEdit || !steps[i]) return;
      try { if (steps[i].read) steps[i].read(); } catch (e) {}
      saveListDraft(draft, i);
    };
    root.addEventListener('input', remember);
    root.addEventListener('focusout', remember);
    function focusAsk() {
      const step = steps[i];
      const focusEl = step && step.focusOk ? document.getElementById('ask-ok') : document.querySelector('.ask [data-autofocus]');
      if (focusEl) focusEl.focus({preventScroll: true});
    }
    if (resume) {
      openDraftResume({
        flow: 'Create an ad',
        draft,
        onResume: focusAsk,
        onRestart() {
          clearListDraft();
          const fresh = blankList();
          Object.keys(draft).forEach(key => { draft[key] = fresh[key]; });
          draft.photos = [];
          i = 0;
          rebuildSteps();
          render(0);
          prefillAccount();
        }
      });
    }
    prefillAccount();
    if (openAtPhotos) {
      const drop = document.getElementById('ask-drop');
      if (drop) {
        drop.classList.add('is-photo-target');
        requestAnimationFrame(() => drop.scrollIntoView({block:'center', inline:'nearest'}));
      }
    }
  }

  loadCatalog();
  return {start, _key: null};
})();
