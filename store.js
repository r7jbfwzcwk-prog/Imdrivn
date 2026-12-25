/* Supabase data layer. The UI calls Auth and ListingStore only.
   Photos are uploaded to the public bucket `listing-photos` at `<uid>/...`
   and listings.photos stores those storage paths (first path is the cover). */
const SB_URL = 'https://pcrrcyopnzcszlopmmtg.supabase.co';
const SB_KEY = 'sb_publishable_ULArPJ33URATevUZBgUaHQ_omVbqNOY';

/* Read before the client starts, so a failed OAuth redirect is not mistaken for a route. */
const bootSearch = location.search;
const bootHash = location.hash;
let bootOauth = false;
/* Meta Pixel: provider that started an OAuth sign-in in this tab, read before the return handler clears imdrivn_oauth. */
let bootOauthProvider = '';
try { bootOauthProvider = String(sessionStorage.getItem('imdrivn_oauth') || '').toLowerCase(); } catch (e) {}
try { bootOauth = !!sessionStorage.getItem('imdrivn_oauth'); } catch (e) {}
function oauthProviderName(provider, description) {
  const p = String(provider || '').toLowerCase();
  if (p === 'google' || /google/i.test(description || '')) return 'Google';
  if (p === 'apple' || /apple/i.test(description || '')) return 'Apple';
  return '';
}
function oauthFailText(description, provider) {
  const desc = String(description || '').replace(/\s+/g, ' ').trim().replace(/\.+$/, '');
  const name = oauthProviderName(provider, desc);
  const head = name ? name + " sign-in didn't work" : "Sign-in didn't work";
  return (desc ? head + ': ' + desc : head) + '. Try again.';
}

function parseIsoStamp(value) {
  const s = String(value || '').trim();
  if (!s) return '';
  const t = Date.parse(s);
  if (Number.isNaN(t)) return '';
  return new Date(t).toISOString();
}
function authProviderList(user) {
  const out = [];
  const add = p => {
    const s = String(p || '').toLowerCase();
    if (s && !out.includes(s)) out.push(s);
  };
  if (!user) return out;
  const meta = user.app_metadata;
  if (meta) {
    add(meta.provider);
    (Array.isArray(meta.providers) ? meta.providers : []).forEach(add);
  }
  (user.identities || []).forEach(row => add(row && row.provider));
  return out;
}
function primaryAuthProvider(user) {
  const primary = String((user && user.app_metadata && user.app_metadata.provider) || '').toLowerCase();
  if (primary) return primary;
  const first = user && user.identities && user.identities[0];
  return String((first && first.provider) || '').toLowerCase();
}
function isOAuthAuthProvider(user) {
  const p = primaryAuthProvider(user);
  return p === 'google' || p === 'apple';
}
function signupTermsFromMeta(user) {
  const meta = user && user.user_metadata;
  if (!meta || typeof meta !== 'object') return null;
  const at = parseIsoStamp(meta.terms_accepted_at);
  if (!at) return null;
  const version = meta.terms_version != null && String(meta.terms_version).trim() ? String(meta.terms_version).trim() : '';
  return { at, version };
}
function needsTermsConsent(user, profile) {
  if (!user || !profile || !Object.prototype.hasOwnProperty.call(profile, 'terms_accepted_at')) return false;
  if (profile.terms_accepted_at) return false;
  return isOAuthAuthProvider(user);
}
function rememberPendingOauthTerms(accepted, version) {
  try {
    if (accepted) sessionStorage.setItem('imdrivn_oauth_terms', JSON.stringify({ at: new Date().toISOString(), version: version || '' }));
    else sessionStorage.removeItem('imdrivn_oauth_terms');
  } catch (e) {}
}
function peekPendingOauthTerms() {
  try {
    const raw = sessionStorage.getItem('imdrivn_oauth_terms');
    if (!raw) return null;
    const data = JSON.parse(raw);
    const at = parseIsoStamp(data && data.at);
    if (!at) return null;
    const version = data && data.version != null && String(data.version).trim() ? String(data.version).trim() : '';
    return { at, version };
  } catch (e) {
    return null;
  }
}
function consumePendingOauthTerms() {
  const pending = peekPendingOauthTerms();
  clearPendingOauthTerms();
  return pending;
}
function clearPendingOauthTerms() {
  try { sessionStorage.removeItem('imdrivn_oauth_terms'); } catch (e) {}
}
function consumeOAuthError(search, hash) {
  const query = new URLSearchParams(search);
  const hashRaw = hash.startsWith('#') ? hash.slice(1) : hash;
  const hashIsError = /(^|&)error=/.test(hashRaw) || /(^|&)error_description=/.test(hashRaw);
  const hashParams = hashIsError ? new URLSearchParams(hashRaw) : null;
  const error = query.get('error') || (hashParams && hashParams.get('error')) || '';
  const description = query.get('error_description') || (hashParams && hashParams.get('error_description')) || '';
  const errCode = query.get('error_code') || (hashParams && hashParams.get('error_code')) || '';
  if (!error && !description) return '';
  let provider = '';
  try { provider = sessionStorage.getItem('imdrivn_oauth') || ''; sessionStorage.removeItem('imdrivn_oauth'); } catch (e) {}
  clearPendingOauthTerms();
  query.delete('error'); query.delete('error_description'); query.delete('error_code');
  const appHash = !hashIsError && hash.startsWith('#/') ? hash : '#/join';
  const nextSearch = query.toString();
  history.replaceState(null, '', location.pathname + (nextSearch ? '?' + nextSearch : '') + appHash);
  if (!provider && (errCode === 'otp_expired' || /invalid or has expired/i.test(description))) {
    window.__linkExpired = true;
    return 'That email link was already used or has expired. If you already confirmed your email, sign in below. If not, sign in and we will send you a new link.';
  }
  return oauthFailText(description || (error === 'access_denied' ? 'Access was denied' : ''), provider);
}
const oauthErrorMessage = consumeOAuthError(bootSearch, bootHash);

const sb = (window.supabase && window.supabase.createClient)
  ? window.supabase.createClient(SB_URL, SB_KEY, {
      auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true, autoRefreshToken: true }
    })
  : null;

const SiteSettings = {
  enabled: false,
  ready: null,
  async load() {
    this.enabled = false;
    if (!sb) return false;
    const { data, error } = await sb.from('site_settings').select('value').eq('key', 'membership_enabled').maybeSingle();
    if (!error && data) this.enabled = data.value === true;
    return this.enabled;
  },
  async setEnabled(on) {
    const { data, error } = await sb.rpc('set_membership_enabled', { p_enabled: !!on });
    if (error) throw new Error(error.message || 'Could not update that switch.');
    this.enabled = data === true;
    return this.enabled;
  }
};
SiteSettings.ready = SiteSettings.load();

function ppsrCanberraParts(date){
  const fmt=new Intl.DateTimeFormat('en-AU',{timeZone:'Australia/Sydney',weekday:'short',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false});
  const raw=Object.fromEntries(fmt.formatToParts(date||new Date()).filter(p=>p.type!=='literal').map(p=>[p.type,p.value]));
  const hour=Number(raw.hour==='24'?'0':raw.hour);
  const minute=Number(raw.minute);
  const second=Number(raw.second||0);
  return {weekday:String(raw.weekday),year:Number(raw.year),month:Number(raw.month),day:Number(raw.day),hour,minute,second,minutes:hour*60+minute};
}
function ppsrScheduledWindow(now){
  const p=ppsrCanberraParts(now||new Date());
  const holiday=(p.month===12&&p.day>=21)||(p.month===1&&p.day===1);
  const inWindow=p.weekday==='Wed'&&!holiday&&p.minutes>=(20*60+55);
  if(!inWindow)return {state:'ok',down:false,reason:null,message:'',source:'ok'};
  return {state:'down',down:true,reason:'weekly_maintenance',message:'PPSR is down for weekly maintenance',source:'schedule'};
}
function mergePpsrStatus(scheduled,flag){
  if(flag&&flag.source==='manual'&&(flag.state==='down'||flag.down))return {state:'down',down:true,reason:'manual',message:flag.message||'PPSR is down for maintenance',source:'manual',window_end:flag.window_end||null};
  if(scheduled&&scheduled.down)return Object.assign({},scheduled,{health:flag&&flag.health});
  if(flag&&(flag.state==='down'||flag.down))return {state:'down',down:true,reason:flag.reason||'outage',message:flag.message||'PPSR is down for maintenance',source:flag.source||'health',health:flag.health};
  return {state:'ok',down:false,reason:null,message:'',source:'ok',health:flag&&flag.health};
}
const PpsrStatus={
  value:{state:'ok',down:false},
  ready:null,
  isDown(){return !!(this.value&&this.value.down)},
  message(){return (this.value&&this.value.message)||'PPSR is down for weekly maintenance'},
  async load(){
    const scheduled=ppsrScheduledWindow();
    let flag=null;
    if(sb){
      try{
        const {data,error}=await sb.from('site_settings').select('value').eq('key','ppsr_status').maybeSingle();
        if(!error&&data)flag=data.value;
      }catch(e){}
    }
    this.value=mergePpsrStatus(scheduled,flag);
    return this.value;
  }
};
PpsrStatus.ready=PpsrStatus.load();


function memberActive() {
  const status = Auth.profile && Auth.profile.membership_status;
  return status === 'active' || status === 'trialing';
}
async function assertEmailVerified() {
  await Auth.ready;
  if (!Auth.user || Auth.isEmailVerified()) return;
  if (await Auth.refreshEmailVerified()) return;
  if (typeof window.requireEmailVerifiedAsync === 'function') {
    const ok = await window.requireEmailVerifiedAsync({ gate: true });
    if (ok) return;
  }
  const err = new Error('Verify your email to unlock posting and messaging.');
  err.code = 'email-unverified';
  throw err;
}
/* Fallback: if the database still rejects an unverified account, show the verify pop-up and, once they verify, run the same insert again. */
function isVerifyGateError(error) {
  return !!(error && (error.code === 'email-unverified' || /verify your email to unlock/i.test(String(error.message || ''))));
}
async function insertVerified(run) {
  let res = await run();
  if (res && res.error && isVerifyGateError(res.error) && typeof window.requireEmailVerifiedAsync === 'function') {
    const ok = await window.requireEmailVerifiedAsync({ gate: true });
    if (ok) res = await run();
  }
  return res;
}
async function assertCanPost(action) {
  await SiteSettings.ready;
  if (!SiteSettings.enabled) return;
  await Auth.ready;
  if (memberActive()) return;
  const err = new Error('An active membership is required to ' + action + '.');
  err.code = 'membership';
  throw err;
}

/* Static make/model list, plus names already used on live listings. */
const VehicleNames = (() => {
  const acronyms = new Set(['BMW','HSV','FPV','GMC','MG','GWM','BYD','RAM','TVR','AMG','GT','GTI','GTR','WRX','STI','RS','SS','XR','SRT','SVR']);
  const baseMakes = [];
  const baseModels = {};
  const extras = new Map();
  let readyP = null;
  const byName = (a, b) => a.localeCompare(b, 'en', { sensitivity: 'base' });
  function fold(s) {
    return String(s || '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
  }
  function harvest(name) {
    String(name || '').split(/[\s/]+/).forEach(word => {
      word.split('-').forEach(part => { if (/^[A-Z0-9]{2,5}$/.test(part)) acronyms.add(part); });
    });
  }
  function knownMake(raw) {
    const key = fold(raw);
    if (!key) return '';
    const base = baseMakes.find(m => fold(m) === key);
    if (base) return base;
    const extra = extras.get(key);
    return extra ? extra.name : '';
  }
  function knownModel(make, raw) {
    const mk = knownMake(make);
    const key = fold(raw);
    if (!mk || !key) return '';
    const listed = (baseModels[mk] || []).find(m => fold(m) === key);
    if (listed) return listed;
    const extra = extras.get(fold(mk));
    return extra && extra.models.has(key) ? extra.models.get(key) : '';
  }
  function junk(raw, known) {
    const key = fold(raw).replace(/\s/g, '');
    if (!key || key.length < 2) return true;
    if (/^\d+$/.test(key) && !known) return true;
    return false;
  }
  function display(raw) {
    const cleaned = String(raw || '').trim().replace(/\s+/g, ' ');
    if (!cleaned) return '';
    const hit = knownMake(cleaned);
    if (hit) return hit;
    return cleaned.split(' ').map(word => word.split('-').map(part => {
      const letters = part.replace(/[^A-Za-z0-9]/g, '');
      const upper = letters.toUpperCase();
      if (letters && acronyms.has(upper) && letters.length >= 2 && letters.length <= 5) return upper;
      if (/^[A-Z0-9]{2,5}$/.test(part)) return part;
      const lower = part.toLowerCase();
      if (/^mc[a-z]/.test(lower) && lower.length > 3) return 'Mc' + lower.charAt(2).toUpperCase() + lower.slice(3);
      return lower ? lower.charAt(0).toUpperCase() + lower.slice(1) : part;
    }).join('-')).join(' ');
  }
  function remember(make, model) {
    const mkRaw = String(make || '').trim();
    if (junk(mkRaw, knownMake(mkRaw))) return;
    const mk = knownMake(mkRaw) || display(mkRaw);
    if (!mk || junk(mk, knownMake(mk))) return;
    const key = fold(mk);
    if (!extras.has(key)) extras.set(key, { name: mk, models: new Map() });
    const slot = extras.get(key);
    if (knownMake(mk)) slot.name = knownMake(mk);
    const mdRaw = String(model || '').trim();
    const already = knownModel(slot.name, mdRaw);
    if (!mdRaw || junk(mdRaw, already)) return;
    const md = already || display(mdRaw);
    if (!md || junk(md, already)) return;
    slot.models.set(fold(md), already || md);
  }
  function makes() {
    const names = baseMakes.slice();
    const seen = new Set(names.map(fold));
    extras.forEach(slot => {
      if (!seen.has(fold(slot.name))) { seen.add(fold(slot.name)); names.push(slot.name); }
    });
    return names.sort(byName);
  }
  function models(make) {
    const mk = knownMake(make) || display(make);
    const listed = (baseModels[mk] || []).slice();
    const seen = new Set(listed.map(fold));
    const extra = extras.get(fold(mk));
    if (extra) extra.models.forEach(model => {
      if (!seen.has(fold(model))) { seen.add(fold(model)); listed.push(model); }
    });
    return listed.sort(byName);
  }
  function listingMakes() {
    const out = [];
    extras.forEach(slot => { if (!baseMakes.some(m => fold(m) === fold(slot.name))) out.push(slot.name); });
    return out.sort(byName);
  }
  async function ready() {
    if (!readyP) {
      readyP = (async () => {
        try {
          const res = await fetch('data/models.json?v=26');
          if (res.ok) {
            const data = await res.json();
            (Array.isArray(data.makes) ? data.makes : []).forEach(name => {
              harvest(name);
              if (name && !baseMakes.some(m => fold(m) === fold(name))) baseMakes.push(name);
            });
            const groups = data.models && typeof data.models === 'object' ? data.models : {};
            Object.keys(groups).forEach(make => {
              harvest(make);
              baseModels[make] = Array.isArray(groups[make]) ? groups[make].slice() : [];
              baseModels[make].forEach(harvest);
            });
          }
        } catch (e) {}
        if (sb) {
          try {
            let from = 0;
            for (let page = 0; page < 8; page++) {
              const { data, error } = await sb.from('listings').select('make,model').eq('status', 'active').range(from, from + 999);
              if (error || !data) break;
              data.forEach(row => remember(row.make, row.model));
              if (data.length < 1000) break;
              from += 1000;
            }
          } catch (e) {}
        }
        return true;
      })().catch(err => { readyP = null; throw err; });
    }
    return readyP;
  }
  return { ready, makes, models, remember, display, fold, listingMakes };
})();
function noteVehicleName(make, model) {
  VehicleNames.remember(make, model);
  if (typeof paintSearch === 'function') {
    try { paintSearch(); } catch (e) {}
  }
}

const Presence = {
  ONLINE_MS: 120000,
  BEAT_MS: 60000,
  NUDGE_MS: 30000,
  column: null,
  timer: 0,
  lastNudge: 0,
  selfSeen: '',
  onSelf: null,
  online(seen) {
    const t = Date.parse(seen || '');
    return Number.isFinite(t) && Date.now() - t < this.ONLINE_MS;
  },
  dot(seen) {
    if (!this.online(seen)) return '';
    const stamp = String(seen || '').replace(/[^0-9TZ:+.\-]/g, '');
    return `<span class="online" data-seen="${stamp}" title="Online" aria-label="Online"></span>`;
  },
  async ping(force) {
    if (!sb || !Auth.user || document.visibilityState === 'hidden') return;
    const now = Date.now();
    if (!force && now - this.lastNudge < this.NUDGE_MS) return;
    this.lastNudge = now;
    try {
      const res = await sb.rpc('touch_presence');
      if (res && res.error) return;
      const stamp = res && typeof res.data === 'string' && res.data ? res.data : new Date().toISOString();
      this.selfSeen = stamp;
      if (Auth.profile) Auth.profile.last_seen_at = stamp;
      if (this.onSelf) this.onSelf();
    } catch (e) {}
  },
  nudge() { this.ping(false); },
  start() {
    if (!Auth.user || document.visibilityState === 'hidden') { this.stop(); return; }
    if (this.timer) return;
    this.ping(true);
    this.timer = setInterval(() => { this.ping(true); }, this.BEAT_MS);
  },
  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = 0;
  }
};
Presence.ready = (async () => {
  if (!sb) return false;
  try {
    const res = await sb.from('profiles').select('last_seen_at').limit(1);
    Presence.column = !res.error;
  } catch (e) { Presence.column = false; }
  return Presence.column;
})();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') Presence.stop();
  else Presence.start();
});
let ownExtraCols = '';
let ownExtraTask = null;
function detectOwnExtras() {
  if (!ownExtraTask) {
    ownExtraTask = (async () => {
      if (!sb) return '';
      const cols = ['marketing_opt_in', 'marketing_opt_out_at', 'welcomed_at', 'terms_accepted_at', 'terms_version', 'email_verified_at'];
      const results = await Promise.all(cols.map(col => ownProfileQuery(col).limit(1).then(res => res.error ? '' : col).catch(() => '')));
      const found = results.filter(Boolean);
      ownExtraCols = found.length ? ',' + found.join(',') : '';
      return ownExtraCols;
    })();
  }
  return ownExtraTask;
}
try { if (Object.keys(localStorage).some(k => /^sb-.+-auth-token$/.test(k))) detectOwnExtras(); } catch (e) {}
function ownProfileCols() {
  return 'id,username,display_name,avatar_url,created_at,og_number,is_admin,member_verified,membership_status,current_period_end,stripe_customer_id,stripe_subscription_id' + (Presence.column !== false ? ',last_seen_at' : '') + ownExtraCols;
}
/* Own profile reads go through get_my_profile(): the private columns are not readable on the profiles table itself. */
function ownProfileQuery(cols) {
  return sb.rpc('get_my_profile').select(cols);
}
async function reloadOwnProfile(cols) {
  const res = await ownProfileQuery(cols || ownProfileCols()).maybeSingle();
  return res.error ? null : res.data;
}
function publicProfileCols() {
  return 'username,member_verified,og_number' + (Presence.column !== false ? ',last_seen_at' : '');
}
const Suburbs = {
  rows: null,
  load: null,
  byExact: null,
  byPlace: null,
  byState: null,
  ready() {
    if (this.rows) return Promise.resolve(this.rows);
    if (!this.load) {
      this.load = fetch('data/suburbs.json?v=2').then(res => {
        if (!res.ok) throw new Error('load');
        return res.json();
      }).then(rows => {
        this.rows = rows;
        return rows;
      }).catch(err => { this.load = null; throw err; });
    }
    return this.load;
  },
  index() {
    if (this.byExact || !this.rows) return;
    this.byExact = new Map();
    this.byPlace = new Map();
    this.byState = new Map();
    this.rows.forEach(row => {
      const name = String(row[0] || '').toLowerCase();
      const state = String(row[1] || '').toUpperCase();
      const pc = String(row[2] || '');
      if (!this.byExact.has(name + '|' + state + '|' + pc)) this.byExact.set(name + '|' + state + '|' + pc, row);
      if (!this.byPlace.has(name + '|' + state)) this.byPlace.set(name + '|' + state, row);
      if (!this.byState.has(state)) this.byState.set(state, []);
      this.byState.get(state).push(row);
    });
  },
  search(query, limit) {
    const rows = this.rows || [];
    const cap = limit || 8;
    const q = String(query || '').trim().toLowerCase();
    if (!q || !rows.length) return [];
    if (/^\d+$/.test(q)) {
      const hits = [];
      for (const row of rows) {
        const pc = String(row[2]);
        if (pc.startsWith(q) || (pc.startsWith('0') && !q.startsWith('0') && pc.slice(1).startsWith(q))) hits.push(row);
        if (hits.length === cap) break;
      }
      return hits;
    }
    const prefix = [], contains = [];
    for (const row of rows) {
      const name = String(row[0]).toLowerCase();
      const place = name + ' ' + String(row[1]).toLowerCase();
      if (name.startsWith(q) || place.startsWith(q)) prefix.push(row);
      else if (name.includes(q) || place.includes(q)) contains.push(row);
      if (prefix.length >= cap) break;
    }
    return prefix.concat(contains).slice(0, cap);
  },
  place(row) {
    if (!row) return null;
    const lat = +row[3], lng = +row[4];
    return { suburb: row[0], state: row[1], postcode: String(row[2]), lat, lng };
  },
  format(loc) {
    if (!loc) return '';
    const suburb = String(loc.suburb || '').trim();
    const state = String(loc.state || '').trim();
    const postcode = String(loc.postcode || '').trim();
    if (!suburb) return '';
    return postcode ? suburb + ', ' + state + ' ' + postcode : (state ? suburb + ', ' + state : suburb);
  },
  coordsFor(listing) {
    if (!listing) return null;
    const lat = +listing.lat, lng = +listing.lng;
    if (Number.isFinite(lat) && Number.isFinite(lng)) return { lat, lng };
    if (!this.rows) return null;
    this.index();
    const suburb = String(listing.suburb || '').trim();
    const state = String(listing.state || '').trim().toUpperCase();
    const pc = String(listing.postcode || '').replace(/\D/g, '').padStart(4, '0');
    if (!suburb || !state) return null;
    const name = suburb.toLowerCase();
    if (listing.postcode) {
      const exact = this.byExact.get(name + '|' + state + '|' + pc);
      if (exact) return { lat: +exact[3], lng: +exact[4] };
    }
    const place = this.byPlace.get(name + '|' + state);
    if (place) return { lat: +place[3], lng: +place[4] };
    let best = null;
    (this.byState.get(state) || []).forEach(row => {
      const label = String(row[0]).toLowerCase();
      if (label === name || label.startsWith(name)) {
        if (!best || String(row[0]).length < String(best[0]).length) best = row;
      }
    });
    return best ? { lat: +best[3], lng: +best[4] } : null;
  },
  distanceKm(lat1, lng1, lat2, lng2) {
    const a1 = +lat1, o1 = +lng1, a2 = +lat2, o2 = +lng2;
    if (![a1, o1, a2, o2].every(Number.isFinite)) return null;
    const rad = Math.PI / 180;
    const dLat = (a2 - a1) * rad, dLng = (o2 - o1) * rad;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(a1 * rad) * Math.cos(a2 * rad) * Math.sin(dLng / 2) ** 2;
    return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
  }
};
function memberPlace(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const suburb = String(raw.suburb || '').trim();
  const state = String(raw.state || '').trim().toUpperCase();
  const postcode = String(raw.postcode || '').trim();
  const lat = +raw.lat, lng = +raw.lng;
  if (!suburb || !state || !/^\d{4}$/.test(postcode) || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { suburb, state, postcode, lat, lng, updated_at: raw.updated_at || null };
}
function pendingMemberPlace() {
  try { return memberPlace(JSON.parse(localStorage.getItem('imdrivn_pending_location') || 'null')); }
  catch (e) { return null; }
}
function rememberPendingPlace(place) {
  const clean = memberPlace(place);
  if (!clean) return;
  try { localStorage.setItem('imdrivn_pending_location', JSON.stringify({ suburb: clean.suburb, state: clean.state, postcode: clean.postcode, lat: clean.lat, lng: clean.lng })); } catch (e) {}
}
const FAST_PROFILE_COLS = 'id,username,display_name,avatar_url,created_at,og_number,is_admin,member_verified,membership_status,current_period_end,stripe_customer_id,stripe_subscription_id,last_seen_at,marketing_opt_in,marketing_opt_out_at,welcomed_at,email_verified_at';
const CORE_PROFILE_COLS = 'id,username,display_name,avatar_url,created_at,og_number,is_admin,member_verified,membership_status,current_period_end,stripe_customer_id,stripe_subscription_id';
function cleanAuthUrl() {
  try {
    const u = new URL(location.href);
    ['code', 'token_hash', 'type', 'access_token', 'refresh_token', 'expires_in', 'expires_at', 'token_type', 'state', 'error', 'error_description', 'error_code'].forEach(k => u.searchParams.delete(k));
    let hash = u.hash || '';
    const raw = hash.startsWith('#') ? hash.slice(1) : hash;
    if (raw && !raw.startsWith('/') && /(?:^|&)(access_token|refresh_token|error|error_description|code)=/.test(raw)) hash = '';
    const search = u.searchParams.toString();
    history.replaceState(null, '', u.pathname + (search ? '?' + search : '') + hash);
  } catch (e) {}
}

const Auth = {
  user: null,
  profile: null,
  location: null,
  likes: new Set(),
  saves: new Set(),
  recovery: /type=recovery/.test(bootSearch) || /type=recovery/.test(bootHash),
  oauthError: oauthErrorMessage,
  listeners: new Set(),
  needsHandle() { return !!(this.user && !(this.profile && String(this.profile.username || '').trim())); },
  needsWelcome() {
    const profile = this.profile;
    if (!this.user || !profile || !Object.prototype.hasOwnProperty.call(profile, 'welcomed_at')) return false;
    return !profile.welcomed_at;
  },
  async markWelcomed() {
    if (!this.needsWelcome()) return;
    const stamp = new Date().toISOString();
    this.profile.welcomed_at = stamp;
    if (!sb) return;
    const res = await sb.from('profiles').update({ welcomed_at: stamp }).eq('id', this.user.id).is('welcomed_at', null);
    if (res.error) this.profile.welcomed_at = null;
  },
  termsVersion: '2026-11-27',
  needsTerms() {
    return needsTermsConsent(this.user, this.profile);
  },
  async acceptTerms(at, version) {
    if (!this.user) return false;
    if (this.profile && Object.prototype.hasOwnProperty.call(this.profile, 'terms_accepted_at') && this.profile.terms_accepted_at) return true;
    if (!sb) return false;
    await detectOwnExtras();
    if (!ownExtraCols.includes('terms_accepted_at')) return false;
    const stamp = parseIsoStamp(at) || new Date().toISOString();
    const patch = { terms_accepted_at: stamp };
    if (ownExtraCols.includes('terms_version')) patch.terms_version = (version && String(version).trim()) || this.termsVersion;
    const res = await sb.from('profiles').update(patch).eq('id', this.user.id).is('terms_accepted_at', null).select('id').maybeSingle();
    if (res.error) return false;
    const fresh = res.data ? await reloadOwnProfile() : null;
    if (fresh) this.profile = fresh;
    else if (this.profile) Object.assign(this.profile, patch);
    return !!(this.profile && this.profile.terms_accepted_at);
  },
  emit() { this.listeners.forEach(fn => { try { fn(); } catch (e) {} }); },
  async sync() {
    if (!this.user) { this.profile = null; this.location = null; this.likes = new Set(); this.saves = new Set(); return; }
    await Presence.ready;
    await detectOwnExtras();
    const locTask = this.pullLocation().catch(() => {});
    const [profile, likes, saves] = await Promise.all([
      ownProfileQuery(ownProfileCols()).maybeSingle(),
      sb.from('likes').select('listing_id').eq('user_id', this.user.id),
      sb.from('saves').select('listing_id').eq('user_id', this.user.id)
    ]);
    this.profile = profile.error ? null : profile.data;
    this.likes = new Set(likes.error ? [] : (likes.data || []).map(r => r.listing_id));
    this.saves = new Set(saves.error ? [] : (saves.data || []).map(r => r.listing_id));
    await locTask;
    PrivateDetails.get().catch(() => {});
    try { await this.keepAppleName(); } catch (e) {}
    try { await this.applySignupTerms(); } catch (e) {}
  },
  async pullLocation() {
    if (!sb || !this.user) { this.location = null; return; }
    try {
      const res = await sb.rpc('get_my_location');
      if (!res.error) this.location = memberPlace(res.data);
    } catch (e) {}
    if (this.location) {
      try { localStorage.removeItem('imdrivn_pending_location'); } catch (e) {}
      return;
    }
    const meta = this.user.user_metadata && this.user.user_metadata.pending_location;
    const pending = pendingMemberPlace() || memberPlace(meta);
    if (!pending) return;
    try {
      const res = await sb.rpc('set_my_location', {
        p_suburb: pending.suburb, p_state: pending.state, p_postcode: pending.postcode, p_lat: pending.lat, p_lng: pending.lng
      });
      if (!res.error) {
        this.location = memberPlace(res.data) || pending;
        try { localStorage.removeItem('imdrivn_pending_location'); } catch (e) {}
      }
    } catch (e) {}
  },
  applePersonName(user) {
    const bags = [user && user.user_metadata].concat((user && user.identities || []).map(row => row && row.identity_data));
    const text = value => {
      if (value == null || typeof value === 'object') return '';
      const name = String(value).trim();
      if (!name || name === 'null' || name.charAt(0) === '{' || name.charAt(0) === '[') return '';
      if (/privaterelay\.appleid\.com/i.test(name) || name.length > 80) return '';
      return name;
    };
    const fromBag = bag => {
      if (!bag || typeof bag !== 'object') return '';
      const full = text(bag.full_name);
      if (full) return full;
      const named = text(bag.name);
      if (named) return named;
      const obj = bag.name && typeof bag.name === 'object' ? bag.name : bag;
      const first = text(obj.firstName || obj.first_name || obj.given_name);
      const last = text(obj.lastName || obj.last_name || obj.family_name);
      return [first, last].filter(Boolean).join(' ');
    };
    for (let i = 0; i < bags.length; i++) {
      const name = fromBag(bags[i]);
      if (name) return name;
    }
    return '';
  },
  async keepAppleName() {
    const user = this.user;
    if (!user || !sb || !this.profile) return;
    const apple = (user.app_metadata && user.app_metadata.provider === 'apple') || (user.identities || []).some(row => row && row.provider === 'apple');
    if (!apple) return;
    const name = this.applePersonName(user);
    const current = String(this.profile.display_name || '').trim();
    const email = String(user.email || '');
    const relay = /privaterelay\.appleid\.com$/i.test(email) ? email.split('@')[0] : '';
    const junk = !current || current === relay || current.charAt(0) === '{' || current.charAt(0) === '[';
    if (!junk || (!name && !current)) return;
    const next = name || null;
    if ((current || '') === (next || '')) return;
    const res = await sb.from('profiles').update({ display_name: next }).eq('id', user.id).select('id').maybeSingle();
    if (!res.error && res.data) {
      const fresh = await reloadOwnProfile();
      if (fresh) this.profile = fresh;
      else this.profile.display_name = next;
    }
  },
  async applySignupTerms() {
    if (!this.user || !this.profile) return false;
    if (Object.prototype.hasOwnProperty.call(this.profile, 'terms_accepted_at') && this.profile.terms_accepted_at) {
      clearPendingOauthTerms();
      return true;
    }
    if (isOAuthAuthProvider(this.user)) {
      // Google and Apple consent is always given in the "Agree to continue" pop-up after they return,
      // so a tick remembered before the redirect (older cached page) is dropped, not recorded.
      clearPendingOauthTerms();
      return false;
    }
    const recorded = signupTermsFromMeta(this.user);
    if (!recorded) return false;
    return this.acceptTerms(recorded.at, recorded.version);
  },
  async pullProfileFast() {
    if (!sb || !this.user) { this.profile = null; return; }
    let res = await ownProfileQuery(FAST_PROFILE_COLS).maybeSingle();
    if (res.error) res = await ownProfileQuery(CORE_PROFILE_COLS).maybeSingle();
    this.profile = res.error ? null : res.data;
    if (this.profile) return;
    await new Promise(resolve => setTimeout(resolve, 250));
    res = await ownProfileQuery(CORE_PROFILE_COLS).maybeSingle();
    if (!res.error) this.profile = res.data;
  },
  async init() {
    if (!sb) { this._resolveEntry(); return; }
    try {
      const qs = new URLSearchParams(bootSearch);
      const th = qs.get('token_hash');
      const ty = qs.get('type');
      if (th && ['signup', 'email', 'email_change', 'magiclink', 'invite'].indexOf(ty) >= 0) {
        const { error: vErr } = await sb.auth.verifyOtp({ token_hash: th, type: ty });
        if (vErr) window.__linkExpired = true;
        cleanAuthUrl();
      }
    } catch (e) {}
    try {
      const { data, error } = await sb.auth.getSession();
      if (!error) this.user = data.session?.user || null;
    } catch (e) {}
    sb.auth.onAuthStateChange((event, session) => {
      this.user = session?.user || null;
      if (event === 'PASSWORD_RECOVERY') this.recovery = true;
      if (event === 'SIGNED_OUT') { this.profile = null; this.location = null; this.likes = new Set(); this.saves = new Set(); this.recovery = false; PrivateDetails.clear(); }
      if (event === 'INITIAL_SESSION') return;
      this.sync().then(() => {
        if ((event === 'SIGNED_IN' || event === 'USER_UPDATED') && this.user) {
          AccountSettings.get().catch(() => {});
        }
        this.emit();
      });
    });
    try {
      if (this.user) await this.pullProfileFast();
      else { this.profile = null; this.location = null; this.likes = new Set(); this.saves = new Set(); }
    } catch (e) {}
    this._resolveEntry();
    await this.sync();
  },
  async signIn(email, password) {
    const { error } = await sb.auth.signInWithPassword({ email, password });
    if (error) {
      const err = new Error(authMessage(error));
      const blob = String(error.message || '') + ' ' + String(error.code || '');
      err.badLogin = /invalid login|invalid_credentials/i.test(blob);
      err.notConfirmed = /email not confirmed|email_not_confirmed/i.test(blob);
      throw err;
    }
    await this.refreshUser();
  },
  async signUp(email, password, place) {
    const pending = memberPlace(place);
    if (pending) rememberPendingPlace(pending);
    const stamp = new Date().toISOString();
    const options = { emailRedirectTo: location.origin + location.pathname, data: { terms_accepted_at: stamp, terms_version: this.termsVersion } };
    if (pending) options.data.pending_location = { suburb: pending.suburb, state: pending.state, postcode: pending.postcode, lat: pending.lat, lng: pending.lng };
    const { data, error } = await sb.auth.signUp({ email, password, options });
    if (error) throw signupError(error);
    if (!data.session && data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      const dup = new Error('That email already has an account. Sign in instead, or use Forgot password.');
      dup.existingAccount = true;
      throw dup;
    }
    if (data.session) {
      await this.refreshUser();
      pixelTrackRegistration(data.user);
      if (pending) { try { await AccountSettings.setLocation(pending); } catch (e) {} }
      try { await this.acceptTerms(stamp, this.termsVersion); } catch (e) {}
      this.sendVerificationCode().catch(() => {});
      return { confirmed: true };
    }
    pixelTrackRegistration(data.user);
    return { confirmed: false };
  },
  isEmailVerified() {
    if (!this.user) return false;
    const provider = this.user.app_metadata && this.user.app_metadata.provider;
    if (provider && provider !== 'email') return true;
    return !!(this.profile && this.profile.email_verified_at);
  },
  async refreshEmailVerified() {
    if (!sb || !this.user) return false;
    try {
      const res = await ownProfileQuery('email_verified_at').maybeSingle();
      if (!res.error && res.data && this.profile) this.profile.email_verified_at = res.data.email_verified_at;
      else if (!res.error && res.data && !this.profile) this.profile = { id: this.user.id, email_verified_at: res.data.email_verified_at };
    } catch (e) {}
    return this.isEmailVerified();
  },
  async callVerifyFunction(name, body) {
    if (!sb || !this.user) return { ok: false, error: 'Please sign in first.' };
    let token = '';
    try { const { data } = await sb.auth.getSession(); token = (data && data.session && data.session.access_token) || ''; } catch (e) {}
    if (!token) return { ok: false, error: 'Please sign in again.' };
    let res;
    try {
      res = await fetch(SB_URL + '/functions/v1/' + name, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: SB_KEY, Authorization: 'Bearer ' + token },
        body: JSON.stringify(body || {})
      });
    } catch (e) {
      return { ok: false, error: 'Could not reach IM DRIVN. Check your connection and try again.' };
    }
    let out = {};
    try { out = await res.json(); } catch (e) {}
    if (!out || typeof out !== 'object') out = {};
    if (!res.ok && out.ok !== false) out.ok = false;
    if (out.ok === false && !out.error && !out.rateLimited) out.error = 'Something went wrong. Please try again.';
    return out;
  },
  async sendVerificationCode(opts) {
    const out = await this.callVerifyFunction('send-email-verification-code', { ifNeeded: !!(opts && opts.ifNeeded) });
    if (out.ok && out.alreadyVerified) {
      await this.refreshEmailVerified();
    }
    return out;
  },
  async verifyEmailCode(code) {
    const clean = String(code || '').replace(/\D/g, '').slice(0, 6);
    if (clean.length !== 6) return { ok: false, error: 'Enter the 6-digit code from your email.' };
    const out = await this.callVerifyFunction('verify-email-code', { code: clean });
    if (out.ok) {
      if (this.profile) this.profile.email_verified_at = this.profile.email_verified_at || new Date().toISOString();
      await this.refreshEmailVerified();
    }
    return out;
  },
  async changeUnverifiedEmail(newEmail) {
    const clean = String(newEmail || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) return { ok: false, error: 'Enter a valid email address.' };
    const out = await this.callVerifyFunction('change-unverified-email', { email: clean });
    if (out.ok) {
      try {
        const { data } = await sb.auth.refreshSession();
        if (data && data.session && data.session.user) this.user = data.session.user;
      } catch (e) {}
      if (this.user && String(this.user.email || '').toLowerCase() !== clean) this.user = Object.assign({}, this.user, { email: clean });
      if (!out.email) out.email = clean;
    }
    return out;
  },
  async forgot(email) {
    const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
    if (error) throw new Error(authMessage(error));
  },
  async oauth(provider, extra) {
    if (document.documentElement.classList.contains('is-auth-return') && !(document.getElementById('auth-return') && document.getElementById('auth-return').classList.contains('is-error'))) return;
    // One sign-in at a time. A second tap would make a new PKCE code verifier and break the first one on return.
    if (this._oauthBusy) return;
    this._oauthBusy = true;
    let leaving = false;
    try {
      leaving = await this._oauthStart(provider, extra);
    } finally {
      if (!leaving) this._oauthBusy = false;
      else setTimeout(() => { this._oauthBusy = false; }, 15000);
    }
  },
  async _oauthStart(provider, extra) {
    const options = { redirectTo: location.origin + location.pathname, skipBrowserRedirect: true };
    if (provider === 'apple') options.scopes = 'name email';
    const { data, error } = await sb.auth.signInWithOAuth({ provider, options });
    if (error) throw new Error(authMessage(error, provider));
    try { sessionStorage.setItem('imdrivn_oauth', provider); } catch (e) {}
    rememberPendingOauthTerms(extra && extra.termsAccepted, this.termsVersion);
    if (!data || !data.url) {
      try { sessionStorage.removeItem('imdrivn_oauth'); } catch (e) {}
      clearPendingOauthTerms();
      throw new Error('Could not start that sign-in.');
    }
    // Probe first so a disabled provider shows a message instead of leaving the page.
    let res;
    try { res = await fetch(data.url, { headers: { apikey: SB_KEY }, redirect: 'manual' }); }
    catch (e) {
      try { sessionStorage.removeItem('imdrivn_oauth'); } catch (err) {}
      clearPendingOauthTerms();
      throw new Error('Could not reach the sign-in service. Try again.');
    }
    if (res.type === 'opaqueredirect' || (res.status >= 300 && res.status < 400)) { location.assign(data.url); return true; }
    let body = {};
    try { body = await res.json(); } catch (e) {}
    if (!res.ok) {
      try { sessionStorage.removeItem('imdrivn_oauth'); } catch (e) {}
      clearPendingOauthTerms();
      throw new Error(authMessage({ message: body.msg || body.message || body.error_description || '' }, provider));
    }
    location.assign(data.url);
    return true;
  },
  async updatePassword(password) {
    const { error } = await sb.auth.updateUser({ password });
    if (error) throw new Error(authMessage(error));
    this.recovery = false;
    await this.refreshUser();
  },
  cleanHandle(raw) {
    return String(raw || '').trim().replace(/^@+/, '').toLowerCase().replace(/[^a-z0-9._]/g, '').slice(0, 20);
  },
  handleOk(username) { return /^[a-z0-9._]{3,20}$/.test(username); },
  async handleFree(raw) {
    const username = this.cleanHandle(raw);
    if (!this.handleOk(username) || !sb) return false;
    const pattern = username.replace(/[\\%_]/g, ch => '\\' + ch);
    const { data, error } = await sb.from('profiles').select('id,username').ilike('username', pattern).limit(5);
    if (error) throw error;
    const mine = this.user && this.user.id;
    return !(data || []).some(row => String(row.username || '').toLowerCase() === username && row.id !== mine);
  },
  async setHandle(raw) {
    if (this.profile && String(this.profile.username || '').trim()) {
      throw new Error('Handle cannot be changed once set.');
    }
    const username = this.cleanHandle(raw);
    if (!this.handleOk(username)) throw new Error('Use 3-20 characters: letters, numbers, dots, and underscores.');
    const id = this.user.id;
    await Presence.ready;
    let res = await sb.from('profiles').update({ username }).eq('id', id).select('id').maybeSingle();
    if (res.error) throw new Error(handleError(res.error));
    if (!res.data) {
      res = await sb.from('profiles').insert({ id, username }).select('id').single();
      if (res.error) throw new Error(handleError(res.error));
    }
    const fresh = await reloadOwnProfile();
    if (fresh) res = { data: fresh, error: null };
    else res = { data: Object.assign({}, this.profile || {}, { id, username }), error: null };
    this.profile = res.data;
    return res.data;
  },
  async signOut() {
    if (sb) await sb.auth.signOut();
    this.user = null; this.profile = null; this.likes = new Set(); this.saves = new Set(); this.recovery = false;
    this.emit();
  },
  async resendSignupConfirmation(email) {
    if (!sb) throw new Error('Could not send that just now. Try again.');
    const { error } = await sb.auth.resend({ type: 'signup', email, options: { emailRedirectTo: location.origin + location.pathname } });
    if (error) throw signupError(error);
  },
  async refreshUser() {
    const { data } = await sb.auth.getUser();
    this.user = data.user || this.user;
    await this.sync();
    if (this.user) { try { await AccountSettings.get(); } catch (e) {} }
    this.emit();
  }
};
function accountRpcError(error) {
  const code = String((error && (error.code || error.details)) || '');
  const msg = (error && error.message) || '';
  if (code === '42501' || /42501|sign in required/i.test(msg)) return new Error('Sign in to change your details.');
  if (code === '22023' || /22023/.test(code) || /22023/.test(msg)) return new Error('Enter a valid phone number, like 0412 345 678 or +61 412 345 678.');
  if (/rate limit|too many/i.test(msg)) return new Error(msg);
  return new Error(msg || 'Could not update that.');
}
function accountSettingsObject(data) {
  const row = data && typeof data === 'object' && !Array.isArray(data) ? data : {};
  const missing = Array.isArray(row.missing) ? row.missing.filter(item => item === 'verified_email' || item === 'phone') : [];
  return {
    email: row.email || '',
    email_confirmed: row.email_confirmed === true,
    pending_email: row.pending_email || '',
    phone: row.phone || '',
    phone_provided: row.phone_provided === true,
    member_verified: row.member_verified === true,
    missing
  };
}
// Private member details (real name and state). Stored in public.profile_private,
// which RLS limits to the member's own row. Never rendered on the garage, public
// profiles, listings, the forum, or anywhere another member can see. Used only to
// pre-fill the member's own forms. Only profiles.username is public.
const PRIVATE_STATES = ['QLD', 'NSW', 'VIC', 'SA', 'WA', 'TAS', 'NT', 'ACT'];
const PrivateDetails = {
  uid: null,
  row: null,
  task: null,
  clear() { this.uid = null; this.row = null; this.task = null; },
  cleanName(value) {
    const name = String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, 120).trim();
    return name.length >= 2 ? name : '';
  },
  cleanState(value) {
    const state = String(value == null ? '' : value).trim().toUpperCase();
    return PRIVATE_STATES.includes(state) ? state : '';
  },
  async get() {
    if (!sb || !Auth.user) return { full_name: '', state: '' };
    const uid = Auth.user.id;
    if (this.uid !== uid) { this.uid = uid; this.row = null; this.task = null; }
    if (this.row) return this.row;
    if (!this.task) {
      this.task = (async () => {
        try {
          const res = await sb.from('profile_private').select('full_name,state').eq('user_id', uid).maybeSingle();
          if (res.error) return { full_name: '', state: '' };
          const row = { full_name: this.cleanName(res.data && res.data.full_name), state: this.cleanState(res.data && res.data.state) };
          if (this.uid === uid) this.row = row;
          return row;
        } catch (e) { return { full_name: '', state: '' }; }
        finally { if (this.uid === uid) this.task = null; }
      })();
    }
    return this.task;
  },
  // Name and state to pre-fill a form for the signed-in member. Falls back to the
  // member's own display name and private suburb state. Empty when signed out.
  async prefill() {
    const out = { name: '', state: '' };
    try { await Auth.ready; } catch (e) { return out; }
    if (!Auth.user) return out;
    const row = await this.get();
    out.name = row.full_name || this.cleanName(Auth.profile && Auth.profile.display_name);
    out.state = row.state || this.cleanState(Auth.location && Auth.location.state);
    return out;
  },
  // Save after a form has already succeeded. Never throws, never blocks the form.
  // overwrite: false fills only empty fields; true replaces with what the member typed.
  async save(input, opts) {
    try {
      if (!sb || !Auth.user) return;
      const overwrite = !!(opts && opts.overwrite);
      const uid = Auth.user.id;
      const current = await this.get();
      const name = this.cleanName(input && input.fullName);
      const state = this.cleanState(input && input.state);
      const patch = {};
      if (name && name !== current.full_name && (overwrite || !current.full_name)) patch.full_name = name;
      if (state && state !== current.state && (overwrite || !current.state)) patch.state = state;
      if (!Object.keys(patch).length) return;
      const row = Object.assign({ user_id: uid, full_name: current.full_name || null, state: current.state || null }, patch);
      const res = await sb.from('profile_private').upsert(row, { onConflict: 'user_id' }).select('full_name,state').maybeSingle();
      if (res.error || this.uid !== uid) return;
      this.row = { full_name: this.cleanName(res.data ? res.data.full_name : row.full_name), state: this.cleanState(res.data ? res.data.state : row.state) };
    } catch (e) {}
  }
};
const AccountSettings = {
  async get() {
    if (!sb || !Auth.user) throw new Error('Sign in to change your details.');
    const { data, error } = await sb.rpc('get_my_account_settings');
    if (error) throw accountRpcError(error);
    const settings = accountSettingsObject(data);
    if (Auth.profile) Auth.profile.member_verified = settings.member_verified;
    return settings;
  },
  async setPhone(phone) {
    if (!sb || !Auth.user) throw new Error('Sign in to change your details.');
    const { data, error } = await sb.rpc('set_my_phone', { p_phone: phone });
    if (error) throw accountRpcError(error);
    const settings = accountSettingsObject(data);
    if (Auth.profile) Auth.profile.member_verified = settings.member_verified;
    try { await Auth.sync(); if (Auth.profile) Auth.profile.member_verified = settings.member_verified; } catch (e) {}
    return settings;
  },
  async clearPhone() {
    if (!sb || !Auth.user) throw new Error('Sign in to change your details.');
    const { data, error } = await sb.rpc('clear_my_phone');
    if (error) throw accountRpcError(error);
    const settings = accountSettingsObject(data);
    if (Auth.profile) Auth.profile.member_verified = settings.member_verified;
    try { await Auth.sync(); if (Auth.profile) Auth.profile.member_verified = settings.member_verified; } catch (e) {}
    return settings;
  },
  async changeEmail(email) {
    if (!sb || !Auth.user) throw new Error('Sign in to change your details.');
    const next = String(email || '').trim();
    const { error } = await sb.auth.updateUser({ email: next }, { emailRedirectTo: location.origin + location.pathname });
    if (error) throw new Error(authMessage(error));
    await Auth.refreshUser();
    return this.get();
  },
  async setMarketing(on) {
    if (!sb || !Auth.user) throw new Error('Sign in to change your details.');
    const patch = on
      ? { marketing_opt_in: true, marketing_opt_out_at: null }
      : { marketing_opt_in: false, marketing_opt_out_at: new Date().toISOString() };
    const upd = await sb.from('profiles').update(patch).eq('id', Auth.user.id).select('id').maybeSingle();
    if (upd.error) throw accountRpcError(upd.error);
    if (!upd.data) throw new Error('Could not update that.');
    const own = await ownProfileQuery('marketing_opt_in,marketing_opt_out_at').maybeSingle();
    const res = { data: (!own.error && own.data) ? own.data : patch };
    if (Auth.profile) {
      Auth.profile.marketing_opt_in = res.data.marketing_opt_in;
      Auth.profile.marketing_opt_out_at = res.data.marketing_opt_out_at;
    }
    return res.data;
  },
  async getMessageEmails() {
    if (!sb || !Auth.user) return true;
    const { data, error } = await sb.rpc('message_emails_status');
    if (error) throw accountRpcError(error);
    return data !== false;
  },
  async setMessageEmails(on) {
    if (!sb || !Auth.user) throw new Error('Sign in to change your details.');
    const { data, error } = await sb.rpc('set_message_emails', { p_on: !!on });
    if (error) throw accountRpcError(error);
    return data !== false;
  },
  async messageEmailsOff(token) {
    if (!sb) throw new Error('Could not update that.');
    const { data, error } = await sb.rpc('message_emails_off', { p_token: token });
    if (error) throw new Error('That link did not work.');
    return data === true;
  },
  async resend(kind) {
    if (!sb || !Auth.user || !Auth.user.email) throw new Error('Sign in to change your details.');
    const email = Auth.user.email;
    const redirect = location.origin + location.pathname;
    const args = kind === 'signup'
      ? { type: 'signup', email, options: { emailRedirectTo: redirect } }
      : { type: 'email_change', email };
    const { error } = await sb.auth.resend(args);
    if (error) throw new Error(authMessage(error));
  },
  async getLocation() {
    if (!sb || !Auth.user) throw new Error('Sign in to change your details.');
    const { data, error } = await sb.rpc('get_my_location');
    if (error) throw accountRpcError(error);
    Auth.location = memberPlace(data);
    Auth.emit();
    return Auth.location;
  },
  async setLocation(place) {
    if (!sb || !Auth.user) throw new Error('Sign in to change your details.');
    const clean = memberPlace(place);
    if (!clean) throw new Error('Pick your suburb from the list.');
    const { data, error } = await sb.rpc('set_my_location', {
      p_suburb: clean.suburb, p_state: clean.state, p_postcode: clean.postcode, p_lat: clean.lat, p_lng: clean.lng
    });
    if (error) throw accountRpcError(error);
    Auth.location = memberPlace(data) || clean;
    try { localStorage.removeItem('imdrivn_pending_location'); } catch (e) {}
    Auth.emit();
    return Auth.location;
  },
  async clearLocation() {
    if (!sb || !Auth.user) throw new Error('Sign in to change your details.');
    const { error } = await sb.rpc('clear_my_location');
    if (error) throw accountRpcError(error);
    Auth.location = null;
    try { localStorage.removeItem('imdrivn_pending_location'); } catch (e) {}
    Auth.emit();
    return null;
  }
};
const FINANCE_JOBS = ['Employed Full Time', 'Employed Part Time', 'Self Employed / ABN Holder', 'Casual (More than 6 months)', 'Casual (Less than 6 months)', 'Not Currently Working'];
const FINANCE_STATES = ['QLD', 'NSW', 'VIC', 'SA', 'WA', 'NT', 'ACT', 'TAS'];
function financeDigits(value) { return String(value || '').replace(/\D/g, ''); }
function financeProblem(input) {
  const name = String(input.fullName || '').trim();
  const job = String(input.employment || '');
  const state = String(input.state || '').trim().toUpperCase();
  const mobile = String(input.mobile || '').trim();
  const email = String(input.email || '').trim().toLowerCase();
  if (name.length < 2 || name.length > 120) return { field: 'name', message: 'Enter your full name, between 2 and 120 characters.' };
  if (!FINANCE_JOBS.includes(job)) return { field: 'employment', message: 'Choose the employment option that fits.' };
  if (!FINANCE_STATES.includes(state)) return { field: 'state', message: 'Choose the state you live in.' };
  if (!/^[+()\d\s-]+$/.test(mobile) || financeDigits(mobile).length < 8 || financeDigits(mobile).length > 15) return { field: 'mobile', message: 'Enter a mobile number with 8 to 15 digits.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { field: 'email', message: 'Enter a valid email address.' };
  return null;
}
function financeRpcError(error) {
  const code = String((error && error.code) || '');
  const msg = (error && error.message) || '';
  if (code === 'P0001' || /too many finance/i.test(msg)) {
    const err = new Error('Too many finance enquiries. Please try again later.');
    err.code = 'P0001';
    return err;
  }
  if (code === '22023' || /22023/.test(msg)) {
    const err = new Error(msg || 'Check that answer and try again.');
    err.code = '22023';
    const low = msg.toLowerCase();
    if (/mobile|phone/.test(low)) err.field = 'mobile';
    else if (/email/.test(low)) err.field = 'email';
    else if (/state/.test(low)) err.field = 'state';
    else if (/employ/.test(low)) err.field = 'employment';
    else if (/name/.test(low)) err.field = 'name';
    return err;
  }
  if (/listing/i.test(msg)) {
    const err = new Error('That car could not be attached to the application.');
    err.code = 'listing';
    return err;
  }
  return new Error(msg || 'Could not save that application.');
}
const FinanceEnquiry = {
  jobs: FINANCE_JOBS,
  states: FINANCE_STATES,
  async submit(input) {
    if (!sb) throw new Error('Finance applications are offline right now.');
    const problem = financeProblem(input);
    if (problem) {
      const err = new Error(problem.message);
      err.code = '22023';
      err.field = problem.field;
      throw err;
    }
    const listing = input.listingId;
    const listing_id = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(listing || '')) ? listing : null;
    const { data, error } = await sb.rpc('submit_finance_enquiry', {
      p_full_name: String(input.fullName || '').trim(),
      p_employment_status: input.employment,
      p_state: String(input.state || '').trim().toUpperCase(),
      p_mobile: String(input.mobile || '').trim(),
      p_email: String(input.email || '').trim().toLowerCase(),
      p_listing_id: listing_id
    });
    if (error) throw financeRpcError(error);
    if (!data || !data.id) throw new Error('Could not save that application.');
    await PrivateDetails.save({ fullName: input.fullName, state: input.state }, { overwrite: true });
    return data;
  }
};
const PartnerEnquiry = {
  async submit(input) {
    if (!sb) throw new Error('Partner enquiries are offline right now.');
    const business = String(input.business || '').trim();
    const contact = String(input.contact || '').trim();
    const phone = String(input.phone || '').trim();
    const email = String(input.email || '').trim().toLowerCase();
    const website = String(input.website || '').trim();
    const message = String(input.message || '').trim();
    if (business.length < 2) throw Object.assign(new Error('Add the business name.'), {field:'business'});
    if (contact.length < 2) throw Object.assign(new Error('Add a contact name.'), {field:'contact'});
    if (phone.replace(/\D/g, '').length < 8) throw Object.assign(new Error('Add a phone number.'), {field:'phone'});
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw Object.assign(new Error('Add a valid email.'), {field:'email'});
    if (message.length < 8) throw Object.assign(new Error('Add a short message.'), {field:'message'});
    const { data, error } = await sb.rpc('submit_partner_enquiry', {
      p_business_name: business,
      p_contact_name: contact,
      p_phone: phone,
      p_email: email,
      p_website: website || null,
      p_message: message
    });
    if (error) throw new Error(error.message || 'Could not send that enquiry.');
    if (!data || !data.id) throw new Error('Could not send that enquiry.');
    return data;
  }
};
const CONTACT_TOPICS = ['General', 'Sellin', 'Buyin', 'Report a listing', 'Partnerships', 'Merch', 'Other'];
const ContactMessage = {
  async submit(input) {
    if (!sb) throw new Error('Contact is offline right now.');
    const name = String(input.name || '').trim();
    const email = String(input.email || '').trim().toLowerCase();
    const topic = String(input.topic || '').trim();
    const message = String(input.message || '').trim();
    const company = String(input.company || '').trim();
    if (company) return { saved: true, email_queued: false };
    if (name.length < 2 || name.length > 80) throw new Error('Add your name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Add a valid email.');
    if (!CONTACT_TOPICS.includes(topic)) throw new Error('Choose a topic.');
    if (message.length < 8 || message.length > 2000) throw new Error('Add a short message.');
    const { data, error } = await sb.rpc('submit_contact_message', {
      p_name: name,
      p_email: email,
      p_topic: topic,
      p_message: message,
      p_company: company
    });
    if (error) throw new Error(error.message || 'Could not send that message.');
    if (!data || !data.saved) throw new Error('Could not send that message.');
    await PrivateDetails.save({ fullName: name });
    return data;
  },
  async mine() {
    if (!sb || !Auth.user) return [];
    const { data, error } = await sb.from('contact_messages')
      .select('id,topic,message,created_at')
      .eq('user_id', Auth.user.id)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message || 'Could not load your messages.');
    return (data || []).map(row => ({
      id: row.id,
      kind: 'contact',
      title: row.topic || 'Contact us',
      body: row.message || '',
      at: row.created_at || '',
      when: whenLabel(row.created_at),
      replies: []
    }));
  }
};
Auth._resolveEntry = () => {};
Auth.entryReady = new Promise(resolve => { Auth._resolveEntry = resolve; });
addEventListener('pageshow', e => { if (e.persisted) Auth._oauthBusy = false; });
/* Meta Pixel (BB-149): CompleteRegistration, once per new account, never for returning sign-ins.
   Email sign-up calls pixelTrackRegistration() straight after a successful Auth.signUp.
   Google/Apple: on the OAuth return, a new account is one whose auth user was created moments ago
   (created_at within 10 minutes); a returning member's account is older, so it never fires.
   Sent ids are remembered in localStorage so reloads or a second tab never send it twice. */
const PIXEL_REG_KEY = 'imdrivn_pixel_reg';
const PIXEL_REG_FRESH_MS = 10 * 60 * 1000;
function pixelFbq() {
  try { return typeof window.fbq === 'function' ? window.fbq : null; } catch (e) { return null; }
}
function pixelRegDone(id) {
  try { return (JSON.parse(localStorage.getItem(PIXEL_REG_KEY) || '[]') || []).indexOf(id) >= 0; } catch (e) { return false; }
}
function pixelRegRemember(id) {
  try {
    const list = JSON.parse(localStorage.getItem(PIXEL_REG_KEY) || '[]') || [];
    if (list.indexOf(id) < 0) list.push(id);
    localStorage.setItem(PIXEL_REG_KEY, JSON.stringify(list.slice(-50)));
  } catch (e) {}
}
function pixelTrackRegistration(user) {
  try {
    const fbq = pixelFbq();
    const id = String((user && user.id) || '');
    if (!fbq || !id || pixelRegDone(id)) return;
    pixelRegRemember(id);
    fbq('track', 'CompleteRegistration', { status: true });
  } catch (e) {}
}
function pixelCheckOauthRegistration() {
  try {
    const provider = String(Auth.oauthReturnProvider || '').toLowerCase();
    Auth.oauthReturnProvider = '';
    if (provider !== 'google' && provider !== 'apple') return;
    const user = Auth.user;
    if (!user || Auth.recovery) return;
    const created = Date.parse(user.created_at || '');
    if (!created || Math.abs(Date.now() - created) > PIXEL_REG_FRESH_MS) return;
    pixelTrackRegistration(user);
  } catch (e) {}
}
Auth.ready = Auth.init();
Auth.authReturn = (/[?&](code|token_hash)=/.test(bootSearch) || /access_token/.test(bootHash)) && !Auth.recovery && !oauthErrorMessage;
Auth.emailLinkReturn = !!Auth.authReturn && !bootOauth;
Auth.oauthReturnProvider = bootOauth ? bootOauthProvider : '';
Auth.cleanUrl = cleanAuthUrl;

/* Seconds to wait when Supabase refuses another confirmation email (rate limit). 0 when it is some other error. */
function signupRateLimitSeconds(error) {
  if (!error) return 0;
  const msg = String(error.message || error.msg || '');
  const code = String(error.code || error.error_code || '');
  const status = Number(error.status || 0);
  const limited = status === 429 || /over_email_send_rate_limit|over_request_rate_limit/i.test(code) || /for security purposes,? you can only request this after/i.test(msg) || /email rate limit exceeded/i.test(msg);
  if (!limited) return 0;
  const m = msg.match(/after\s+(\d+)\s+second/i);
  const n = m ? parseInt(m[1], 10) : 60;
  return Math.min(Math.max(n || 60, 1), 600);
}
function signupError(error) {
  const err = new Error(authMessage(error));
  const wait = signupRateLimitSeconds(error);
  if (wait) err.signupRateLimit = wait;
  return err;
}
function authMessage(error, provider) {
  const msg = error.message || error.msg || 'Something went wrong. Try again.';
  if (/weak_password|at least 6/i.test(msg)) return 'Password needs at least 6 characters.';
  if (/email not confirmed|email_not_confirmed/i.test(msg + ' ' + (error.code || ''))) return 'Your email is not confirmed yet. Tap the link we emailed you, or resend it below.';
  if (/invalid login/i.test(msg)) return 'That email and password do not match.';
  if (/already registered|already been registered/i.test(msg)) return 'That email already has an account. Sign in instead.';
  if (/provider|not enabled|unsupported/i.test(msg)) {
    const name = provider === 'apple' ? 'Apple' : 'Google';
    return name + ' sign-in is not switched on yet. Use email and a password for now.';
  }
  if (/redirect/i.test(msg)) return 'This site is not on the sign-in allow list yet. Try email, or add this URL in Supabase.';
  return msg;
}
function handleError(error) {
  const msg = (error && error.message) || '';
  if (/cannot be changed once set/i.test(msg)) return 'Handle cannot be changed once set.';
  if ((error && error.code === '23505') || /duplicate key|unique constraint/i.test(msg)) return "That handle's taken, try another";
  return dbMessage(error);
}
const Ban = {
  when(iso) {
    const d = new Date(iso);
    if (!iso || Number.isNaN(d.getTime())) return '';
    return d.toLocaleString('en-AU', { timeZone: 'Australia/Sydney', day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  },
  message(row) {
    if (!row || !row.banned) return '';
    if (row.indefinite || !row.until) return 'Your account is banned indefinitely. You can still browse.';
    return 'Your account is banned until ' + this.when(row.until) + '. You can still browse.';
  },
  async current() {
    if (!sb || !Auth.user) return { banned: false };
    const { data, error } = await sb.rpc('my_ban');
    if (error || !data) return { banned: false };
    return data;
  },
  async assert() {
    const row = await this.current();
    if (row && row.banned) throw new Error(this.message(row));
  }
};
function dbMessage(error) {
  const msg = error.message || 'Something went wrong.';
  if (/banned/i.test(msg)) return msg;
  if (/cannot be changed once set/i.test(msg)) return 'Handle cannot be changed once set.';
  if (error.code === '23505' || /duplicate|unique/i.test(msg)) return "That handle's taken, try another";
  if (/row-level security/i.test(msg)) return 'You need to be signed in to do that.';
  if (/jwt|session/i.test(msg)) return 'Your session expired. Sign in again.';
  return msg;
}
function storageMessage(error) {
  const msg = (error && (error.message || error.error)) || '';
  if (/bucket/i.test(msg) && /not found/i.test(msg)) return 'Photo storage is not ready yet. Try again shortly.';
  if (/policy|unauthorized|403|row-level/i.test(msg)) return 'Those photos were blocked. Sign in and try again.';
  return msg || 'The photo upload failed. Try a smaller JPG.';
}

const LISTING_CONDITIONS = ["It's mint", 'Pretty good', 'Not bad', 'Average', 'Rough', 'Needs work'];
// Supercar uploads only: New and Immaculate sit above the existing grades, in this order.
const SUPERCAR_ONLY_CONDITIONS = ['New', 'Immaculate'];
const SUPERCAR_LISTING_CONDITIONS = SUPERCAR_ONLY_CONDITIONS.concat(LISTING_CONDITIONS);
function listingConditionsFor(sec) {
  return sec === 'supercars' || sec === 'supercar' ? SUPERCAR_LISTING_CONDITIONS : LISTING_CONDITIONS;
}
function listingCondition(listing) {
  const value = String((listing && listing.condition) || '').trim();
  if (value === 'Absolute shed') return 'Absolute shed';
  if (SUPERCAR_ONLY_CONDITIONS.includes(value)) return value;
  return LISTING_CONDITIONS.includes(value) ? value : '';
}
function listingSelect(slim) {
  const who = 'username,member_verified,og_number' + (Presence.column !== false ? ',last_seen_at' : '');
  return 'id,user_id,mode,make,model,year,kms,price,suburb,state,postcode,lat,lng,heading,' + (slim ? '' : 'description,') + 'engine,cylinders,turbo,supercharged,induction,transmission,condition,rego,vin,photos,status,created_at,bumped_at,sort_at,top_until,top_at,profiles!listings_user_id_fkey(' + who + '),likes(count),likes_seed,saves(count)';
}

// Hidden seed likes (listings.likes_seed) are added to the real likes count for display only.
function likeTotal(row) {
  const seed = Number(row && row.likes_seed);
  return countOf(row && row.likes) + (Number.isFinite(seed) && seed > 0 ? Math.floor(seed) : 0);
}

function countOf(rel) {
  if (rel == null) return 0;
  if (typeof rel === 'number') return rel;
  if (Array.isArray(rel)) {
    if (!rel.length) return 0;
    if (typeof rel[0].count === 'number') return rel[0].count;
    return rel.length;
  }
  return typeof rel.count === 'number' ? rel.count : 0;
}
function photoUrl(path) {
  if (!path) return '';
  if (/^https?:\/\//i.test(path) || path.startsWith('data:')) return path;
  if (!sb) return path;
  const { data } = sb.storage.from('listing-photos').getPublicUrl(path);
  return data.publicUrl;
}
function whenLabel(iso) {
  const h = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 36e5));
  if (!iso || Number.isNaN(h) || h < 1) return 'Just now';
  if (h < 24) return h + 'h ago';
  return Math.round(h / 24) + 'd ago';
}
function mapListing(row, slim) {
  const profile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
  const mode = row.mode;
  return {
    id: row.id,
    remote: true,
    demo: false,
    mode,
    sec: mode === 'supercar' ? 'supercars' : mode,
    make: row.make, model: row.model, year: row.year,
    km: row.kms, kms: row.kms, price: row.price,
    suburb: row.suburb, state: row.state, postcode: row.postcode || '',
    lat: Number.isFinite(+row.lat) ? +row.lat : null,
    lng: Number.isFinite(+row.lng) ? +row.lng : null,
    heading: row.heading,
    desc: row.description, description: row.description,
    engine: row.engine || '',
    cylinders: row.cylinders == null ? null : row.cylinders,
    turbo: row.induction === 'Turbo' || row.turbo === true,
    supercharged: row.induction === 'Supercharged' || (row.induction == null && row.supercharged === true),
    induction: row.induction || (row.supercharged === true ? 'Supercharged' : row.turbo === true ? 'Turbo' : 'N/A'),
    transmission: row.transmission || '',
    trans: row.transmission || '',
    condition: listingCondition(row),
    rego: row.rego || '',
    vin: row.vin || '',
    photos: (row.photos && row.photos.length ? row.photos.map(photoUrl).filter(Boolean) : []),
    photoPaths: Array.isArray(row.photos) ? row.photos.slice() : [],
    status: row.status,
    handle: (profile && profile.username) || 'you',
    memberVerified: !!(profile && profile.member_verified === true),
    ogNumber: profile && profile.og_number,
    last_seen_at: (profile && profile.last_seen_at) || '',
    when: whenLabel(row.sort_at || row.bumped_at || row.created_at),
    likeCount: likeTotal(row),
    liked: Auth.likes.has(row.id),
    saved: Auth.saves.has(row.id),
    likes: likeTotal(row),
    user_id: row.user_id,
    created_at: row.created_at,
    bumped_at: row.bumped_at || null,
    sort_at: row.sort_at || row.created_at,
    top_until: row.top_until || null,
    top_at: row.top_at || null,
    _slim: slim === true
  };
}
function sortTops(rows) {
  const now = Date.now();
  return (rows || []).filter(l => {
    const until = Date.parse(l && l.top_until);
    return Number.isFinite(until) && until > now;
  }).sort((a, b) => (Date.parse(b.top_at || 0) - Date.parse(a.top_at || 0)) || String(b.id).localeCompare(String(a.id)));
}
function applyListingFilters(q, filters) {
  const f = filters || {};
  if (f.make) q = q.ilike('make', f.make);
  if (f.model) q = q.ilike('model', f.model);
  if (f.year) q = q.gte('year', +f.year);
  if (f.yearTo) q = q.lte('year', +f.yearTo);
  if (f.km) q = q.lt('kms', +f.km);
  String(f.q || '').trim().split(/\s+/).filter(Boolean).forEach(word => {
    const clause = keywordOr(word);
    if (clause) q = q.or(clause);
  });
  return q;
}
function applyListingSort(q, sort) {
  if (sort === 'price-asc') q = q.order('price', { ascending: true });
  else if (sort === 'price-desc') q = q.order('price', { ascending: false });
  else if (sort === 'year-desc') q = q.order('year', { ascending: false });
  else if (sort === 'year-asc') q = q.order('year', { ascending: true });
  else q = q.order('sort_at', { ascending: false });
  if (sort && sort !== 'new') q = q.order('created_at', { ascending: false });
  return q.order('id', { ascending: false });
}
function sortListingsBySavedAt(listings, saves) {
  const at = new Map();
  (saves || []).forEach(row => {
    if (!row || !row.listing_id) return;
    const t = Date.parse(row.created_at || '');
    at.set(row.listing_id, Number.isFinite(t) ? t : 0);
  });
  return (listings || []).slice().sort((a, b) => {
    const tb = at.get(b && b.id) || 0;
    const ta = at.get(a && a.id) || 0;
    if (tb !== ta) return tb - ta;
    const ida = String((a && a.id) || '');
    const idb = String((b && b.id) || '');
    if (idb > ida) return 1;
    if (idb < ida) return -1;
    return 0;
  });
}
function cylinderCount(value) {
  if (value == null || value === '' || value === 'electric') return null;
  const n = +value;
  return n >= 1 && n <= 16 ? n : null;
}
function powerLane(listing) {
  const sec = String((listing && (listing.sec || listing.mode)) || '').toLowerCase();
  return sec === 'performance' || sec === 'supercars' || sec === 'supercar';
}
function listingSpec(listing) {
  const rawTrans = String(listing.transmission || listing.trans || '').trim().toLowerCase();
  const transmission = rawTrans === 'manual' ? 'Manual' : (rawTrans === 'auto' || rawTrans === 'automatic' ? 'Auto' : null);
  const rego = String(listing.rego || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);
  const vin = String(listing.vin || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 17);
  if (!powerLane(listing)) {
    return { cylinders: null, induction: 'N/A', turbo: false, supercharged: false, transmission, rego: rego || null, vin: vin || null };
  }
  const induction = listing.induction === 'Turbo' || listing.induction === 'Supercharged' || listing.induction === 'N/A'
    ? listing.induction
    : (listing.supercharged === true ? 'Supercharged' : listing.turbo === true ? 'Turbo' : 'N/A');
  return {
    cylinders: cylinderCount(listing.cylinders),
    induction,
    turbo: induction === 'Turbo',
    supercharged: induction === 'Supercharged',
    transmission,
    rego: rego || null,
    vin: vin || null
  };
}
const VinOrders = {
  draftKey: 'imdrivn_vin_draft',
  saveDraft(draft) { try { sessionStorage.setItem(this.draftKey, JSON.stringify(draft || {})); } catch (e) {} },
  readDraft() { try { return JSON.parse(sessionStorage.getItem(this.draftKey) || 'null'); } catch (e) { return null; } },
  async payStatus() {
    if (!sb) return { ready: false };
    const { data, error } = await sb.functions.invoke('create-checkout', { body: { kind: 'vin-status' } });
    if (error || !data) return { ready: false, missing: ['STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET'] };
    return data;
  },
  async pay(body) {
    if (!sb) throw new Error('Orders are offline right now.');
    const { data, error } = await sb.functions.invoke('create-checkout', { body: Object.assign({ kind: 'vin', origin: location.origin }, body) });
    if (error || !data || !data.url) { const err = new Error((data && data.error) || 'Checkout is not ready yet.'); if (data && data.down) err.down = true; throw err; }
    return data;
  },
  async freeSearch(body) {
    if (!sb) throw new Error('Orders are offline right now.');
    const { data, error } = await sb.functions.invoke('ppsr-vin-search', { body: body || {} });
    if (error || !data || !data.orderId) throw new Error((data && (data.error || data.message)) || 'Could not run that search.');
    return data;
  },
  async get(id) {
    if (!sb || !/^[0-9a-f-]{36}$/i.test(String(id || ''))) return null;
    const { data, error } = await sb.from('vin_check_orders').select('id,vin,rego,plate_state,email,status,search_number,error,result,created_at').eq('id', id).maybeSingle();
    if (error) throw new Error(error.message || 'Could not load that report.');
    return data;
  },
  async certificateUrl(order) {
    const path = order && order.result && order.result.certificate && order.result.certificate.storagePath;
    if (!sb || !path) return '';
    const { data, error } = await sb.storage.from('vin-certificates').createSignedUrl(path, 60 * 60);
    if (error || !data) return '';
    return data.signedUrl || '';
  }
};
const VinAsk = {
  async asked(listingId) {
    if (!sb || !Auth.user || !listingId) return false;
    const { data, error } = await sb.from('vin_requests').select('listing_id').eq('listing_id', listingId).eq('buyer_id', Auth.user.id).maybeSingle();
    if (error) throw new Error(error.message || 'Could not check that request.');
    return !!data;
  },
  async claim(listingId) {
    if (!sb || !Auth.user) throw new Error('Sign in to ask for the VIN.');
    const { error } = await sb.from('vin_requests').insert({ listing_id: listingId, buyer_id: Auth.user.id });
    if (error) {
      if (error.code === '23505') return false;
      throw new Error(error.message || 'Could not save that request.');
    }
    return true;
  },
  async release(listingId) {
    if (!sb || !Auth.user || !listingId) return;
    await sb.from('vin_requests').delete().eq('listing_id', listingId).eq('buyer_id', Auth.user.id);
  }
};
function auMobile(raw) {
  let d = String(raw || '').replace(/\D/g, '');
  if (d.startsWith('61')) d = '0' + d.slice(2);
  return /^04\d{8}$/.test(d) ? d : '';
}
function loadImage(src) {
  return new Promise((resolve, reject) => {
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = () => reject(new Error('image'));
    im.src = src;
  });
}
function wordmarkInk(im) {
  const w = 360;
  const h = Math.max(1, Math.round(w * (im.naturalHeight || 1) / (im.naturalWidth || 1)));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#ff00ff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(im, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;
  let ink = 0;
  for (let i = 0; i < data.length; i += 16) {
    if (Math.abs(data[i] - 255) + Math.abs(data[i + 2] - 255) > 40) ink++;
  }
  return ink;
}
function loadSvgWordmark() {
  return fetch('img/logo.svg').then(res => {
    if (!res.ok) throw new Error('logo');
    return res.text();
  }).then(text => {
    const sized = text.replace('<svg ', '<svg width="1760" height="200" ');
    const url = URL.createObjectURL(new Blob([sized], { type: 'image/svg+xml;charset=utf-8' }));
    return loadImage(url).finally(() => URL.revokeObjectURL(url));
  });
}
let wordmarkTask = null;
function wordmark() {
  if (!wordmarkTask) {
    wordmarkTask = loadSvgWordmark().then(im => wordmarkInk(im) > 30 ? im : Promise.reject(new Error('blank'))).catch(() => loadImage('img/logo-wordmark.png').then(im => {
      if (wordmarkInk(im) < 30) throw new Error('logo');
      return im;
    })).catch(err => { wordmarkTask = null; throw err; });
  }
  return wordmarkTask;
}
function stampWordmark(ctx, logo, w, h) {
  const aspect = (logo.naturalWidth || 1) / (logo.naturalHeight || 1);
  let logoW = Math.round(w * 0.2);
  let logoH = Math.max(1, Math.round(logoW / aspect));
  const maxH = Math.round(h * 0.28);
  if (logoH > maxH) {
    logoH = Math.max(1, maxH);
    logoW = Math.max(1, Math.round(logoH * aspect));
  }
  const pad = Math.round(Math.min(w, h) * 0.03);
  const x = Math.max(0, w - pad - logoW);
  const y = Math.max(0, h - pad - logoH);
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = Math.max(2, Math.round(logoW * 0.05));
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = Math.max(1, Math.round(logoW * 0.018));
  ctx.drawImage(logo, x, y, logoW, logoH);
  ctx.restore();
}
function photoMark(){
  return '<span class="wm" aria-hidden="true">IM DRIVN</span>';
}
function canvasBlob(canvas, type, quality) {
  return new Promise(resolve => canvas.toBlob(resolve, type, quality));
}
async function compressForumPhoto(file) {
  const types = /^image\/(jpeg|jpg|png|webp|gif|bmp|heic|heif)$/i;
  if (!file || !types.test(file.type || '')) throw new Error('Choose a photo. That file is not an image.');
  if (file.size > 15 * 1024 * 1024) throw new Error('That photo is over 15MB.');
  let bitmap;
  try { bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch (e) { throw new Error('Could not read that photo.'); }
  let scale = Math.min(1, 1280 / Math.max(bitmap.width || 1, bitmap.height || 1));
  let quality = 0.7;
  let blob = null;
  try {
    for (let attempt = 0; attempt < 8; attempt++) {
      const w = Math.max(1, Math.round(bitmap.width * scale));
      const h = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d').drawImage(bitmap, 0, 0, w, h);
      blob = await canvasBlob(canvas, 'image/webp', quality);
      if (!blob || blob.type !== 'image/webp') blob = await canvasBlob(canvas, 'image/jpeg', quality);
      if (blob && blob.size <= 250 * 1024) break;
      if (quality > 0.45) quality = Math.round((quality - 0.1) * 10) / 10;
      else scale *= 0.85;
    }
  } finally { bitmap.close(); }
  if (!blob) throw new Error('Could not prepare that photo.');
  if (blob.size > 1024 * 1024) throw new Error('That photo is still too large after compressing.');
  return blob;
}
function forumPhotoUrl(path) {
  if (!path || !sb || !Auth.user) return Promise.resolve('');
  if (/^https?:\/\//i.test(path)) return Promise.resolve(path);
  return sb.storage.from('forum-photos').createSignedUrl(path, 60 * 60 * 6).then(res => {
    if (res.error || !res.data) return '';
    return res.data.signedUrl || '';
  });
}
async function uploadForumPhoto(blob) {
  if (!sb || !Auth.user) throw new Error('Sign in to post.');
  const ext = blob && blob.type === 'image/png' ? 'png' : (blob && blob.type === 'image/webp' ? 'webp' : 'jpg');
  const path = Auth.user.id + '/' + crypto.randomUUID() + '.' + ext;
  const { error } = await sb.storage.from('forum-photos').upload(path, blob, {
    contentType: blob.type || 'image/jpeg',
    upsert: false
  });
  if (error) throw new Error(storageMessage(error));
  return path;
}
async function removeForumPhoto(path) {
  if (!path || !sb) return;
  await sb.storage.from('forum-photos').remove([path]);
}
function preparePhoto(file) {
  return new Promise((resolve, reject) => {
    const im = new Image();
    const url = URL.createObjectURL(file);
    im.onload = () => {
      const max = 2000;
      const scale = Math.min(1, max / Math.max(im.width || 1, im.height || 1));
      const w = Math.max(1, Math.round((im.width || 1) * scale));
      const h = Math.max(1, Math.round((im.height || 1) * scale));
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      const ctx = c.getContext('2d');
      ctx.drawImage(im, 0, 0, w, h);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.85));
    };
    im.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image')); };
    im.src = url;
  });
}
function keywordOr(word) {
  const safe = String(word || '').replace(/[%_"\\(),]/g, '').trim();
  if (!safe) return '';
  const pat = '"%' + safe + '%"';
  return ['make', 'model', 'heading', 'description'].map(col => col + '.ilike.' + pat).join(',');
}
async function dataUrlToBlob(url) {
  const res = await fetch(url);
  return res.blob();
}
/* Card covers: one small sharp WebP per ad, stored next to the first photo as <uid>/<uuid>-cover.webp.
   No database column: the cover path is derived from the photo path. Cards fall back to the full photo if a cover is missing. */
const COVER_W = 720;
function coverPath(path) {
  const m = /^([^/]+\/[^/]+)\.(?:jpe?g|png|webp|heic)$/i.exec(String(path || ''));
  return m ? m[1] + '-cover.webp' : '';
}
function coverUrl(src) {
  const cp = coverPath(listingPhotoPath(src));
  return cp ? photoUrl(cp) : '';
}
async function makeCoverBlob(blob) {
  let bmp;
  try { bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' }); } catch (e) { return null; }
  const scale = Math.min(1, COVER_W / (bmp.width || 1));
  const tw = Math.max(1, Math.round(bmp.width * scale));
  const th = Math.max(1, Math.round(bmp.height * scale));
  let cur = bmp, cw = bmp.width, ch = bmp.height;
  while (cw / 2 >= tw && ch / 2 >= th) {
    const step = document.createElement('canvas');
    step.width = Math.round(cw / 2); step.height = Math.round(ch / 2);
    const sctx = step.getContext('2d');
    sctx.imageSmoothingEnabled = true; sctx.imageSmoothingQuality = 'high';
    sctx.drawImage(cur, 0, 0, step.width, step.height);
    cur = step; cw = step.width; ch = step.height;
  }
  const out = document.createElement('canvas');
  out.width = tw; out.height = th;
  const octx = out.getContext('2d');
  octx.imageSmoothingEnabled = true; octx.imageSmoothingQuality = 'high';
  octx.drawImage(cur, 0, 0, tw, th);
  let res = await canvasBlob(out, 'image/webp', 0.88);
  if (!res || res.type !== 'image/webp') res = await canvasBlob(out, 'image/jpeg', 0.9);
  return res;
}
async function ensureCover(path, hint) {
  try {
    const cp = coverPath(path);
    if (!cp || !sb) return;
    try { const head = await fetch(photoUrl(cp), { method: 'HEAD' }); if (head.ok) return; } catch (e) {}
    const src = hint && String(hint).startsWith('data:') ? await dataUrlToBlob(hint) : await (await fetch(photoUrl(path))).blob();
    const out = await makeCoverBlob(src);
    if (!out) return;
    await sb.storage.from('listing-photos').upload(cp, out, { contentType: out.type, cacheControl: '31536000', upsert: false });
  } catch (e) {}
}
async function uploadPaths(uid, dataUrls, folder) {
  const paths = [];
  for (const url of dataUrls || []) {
    if (!url) continue;
    const blob = await dataUrlToBlob(url);
    const path = folder ? `${uid}/${folder}/${crypto.randomUUID()}.jpg` : `${uid}/${crypto.randomUUID()}.jpg`;
    const { error } = await sb.storage.from('listing-photos').upload(path, blob, {
      contentType: blob.type && blob.type.startsWith('image/') ? blob.type : 'image/jpeg',
      upsert: false
    });
    if (error) {
      if (paths.length) await sb.storage.from('listing-photos').remove(paths);
      throw new Error(storageMessage(error));
    }
    paths.push(path);
  }
  return paths;
}
function listingPhotoPath(src) {
  if (!src || String(src).startsWith('data:')) return '';
  const marker = '/listing-photos/';
  const text = String(src);
  const at = text.indexOf(marker);
  const raw = (at >= 0 ? text.slice(at + marker.length) : (/^https?:/i.test(text) ? '' : text.replace(/^\/+/, ''))).split(/[?#]/)[0];
  if (!raw || raw.includes('..') || raw.includes('\\')) return '';
  try { return decodeURIComponent(raw); } catch (e) { return raw; }
}
async function resolveListingPhotos(uid, photos, existing) {
  const owned = new Set(existing || []);
  const next = [];
  const fresh = [];
  try {
    for (const src of photos || []) {
      if (!src) continue;
      if (String(src).startsWith('data:')) {
        const uploaded = await uploadPaths(uid, [src]);
        fresh.push(uploaded[0]);
        next.push(uploaded[0]);
        continue;
      }
      const path = listingPhotoPath(src);
      const known = !!path && path.split('/')[0] === uid && ([...owned].some(item => item === path || listingPhotoPath(item) === path) || [...owned].some(item => photoUrl(item) === src));
      if (!known) throw new Error('One of those photos is not on this ad. Remove it and add it again.');
      next.push(path);
    }
  } catch (err) {
    if (fresh.length) await sb.storage.from('listing-photos').remove(fresh);
    throw err;
  }
  return { next, fresh };
}
async function saveListingContact(listingId, uid, email, mobile) {
  const existing = await sb.from('listing_contacts').select('listing_id').eq('listing_id', listingId).eq('user_id', uid).maybeSingle();
  if (existing.error) throw new Error('The ad was updated, but your contact details did not save. ' + dbMessage(existing.error));
  if (existing.data) {
    const upd = await sb.from('listing_contacts').update({ email, mobile }).eq('listing_id', listingId).eq('user_id', uid).select('listing_id').maybeSingle();
    if (upd.error) throw new Error('The ad was updated, but your contact details did not save. ' + dbMessage(upd.error));
    if (!upd.data) throw new Error('The ad was updated, but your contact details did not save. You can only edit your own ad.');
    return;
  }
  const inserted = await sb.from('listing_contacts').insert({ listing_id: listingId, user_id: uid, email, mobile }).select('listing_id').maybeSingle();
  if (inserted.error || !inserted.data) throw new Error('The ad was updated, but your contact details did not save. ' + dbMessage(inserted.error || {}));
}

async function listingPoint(listing) {
  const lat = +listing.lat, lng = +listing.lng;
  if (Number.isFinite(lat) && Number.isFinite(lng)) return { lat, lng };
  try { await Suburbs.ready(); } catch (e) { return null; }
  return Suburbs.coordsFor(listing);
}
/* Public listing reads no longer wait for the presence probe. If the probe later says profiles.last_seen_at is missing, retry once without it. */
async function presenceRetry(run) {
  let res = await run();
  if (res && res.error && Presence.column !== false) {
    const had = await Presence.ready.catch(() => false);
    if (!had) res = await run();
  }
  return res;
}

/* Home cards: Cloudflare edge JSON (/api/home-listings) with a direct Supabase fallback, plus a 24 hour localStorage copy for instant repeat visits. */
const HomeFeed = {
  KEY: 'imdrivn_home_cache_v1',
  MAX_AGE: 864e5,
  LATEST: 24,
  edgeUrl(mode) {
    let base = '';
    try { base = window.IMDRIVN_HOME_API || ''; } catch (e) {}
    if (!base && /(^|\.)imdrivn\.com\.au$/i.test(location.hostname)) base = '/api/home-listings';
    if (!base) return '';
    return base + (mode && mode !== 'all' ? '?mode=' + encodeURIComponent(mode) : '');
  },
  key(mode) { return BUY_MODE_KEYS.includes(mode) ? mode : 'all'; },
  readAll() {
    try {
      const all = JSON.parse(localStorage.getItem(this.KEY) || '{}');
      return all && typeof all === 'object' && !Array.isArray(all) ? all : {};
    } catch (e) { return {}; }
  },
  sig(raw) {
    const pick = r => [r.id, r.price, r.status, r.sort_at, r.bumped_at, r.top_until, r.top_at, r.heading, r.kms, (r.photos || [])[0] || '', likeTotal(r)];
    return JSON.stringify([(raw.tops || []).map(pick), (raw.latest || []).map(pick)]);
  },
  cached(mode) {
    const k = this.key(mode);
    const e = this.readAll()[k];
    if (!e || !Array.isArray(e.tops) || !Array.isArray(e.latest) || !(Date.now() - (+e.ts || 0) < this.MAX_AGE)) return null;
    if (!e.mixed) return null; // BB-148: ignore caches saved before the source mix
    return { raw: e, sig: this.sig(e), ts: +e.ts };
  },
  save(mode, raw) {
    const k = this.key(mode);
    const all = this.readAll();
    all[k] = { tops: raw.tops, latest: raw.latest, ts: Date.now() };
    const keys = Object.keys(all).sort((a, b) => (+all[b].ts || 0) - (+all[a].ts || 0));
    keys.slice(3).forEach(x => { delete all[x]; });
    try { localStorage.setItem(this.KEY, JSON.stringify(all)); } catch (e) { try { localStorage.removeItem(this.KEY); } catch (err) {} }
  },
  early: null,
  kick() {
    try {
      const hash = location.hash || '';
      if (hash && hash !== '#/' && hash !== '#') return;
      const wide = !matchMedia('(max-width:768px)').matches;
      const buy = localStorage.getItem('imdrivn_buy');
      const mode = wide && BUY_MODE_KEYS.includes(buy) ? buy : 'all';
      const url = this.edgeUrl(mode);
      if (!url || typeof fetch !== 'function') return;
      this.early = { url, at: Date.now(), task: fetch(url, { credentials: 'omit' }).then(res => res.ok ? res.json() : null).catch(() => null) };
    } catch (e) { this.early = null; }
  },
  async fromEdge(mode) {
    const url = this.edgeUrl(mode);
    if (!url || typeof fetch !== 'function') return null;
    const early = this.early;
    if (early && early.url === url && Date.now() - early.at < 15000) {
      this.early = null;
      const d = await early.task;
      if (d && Array.isArray(d.tops) && Array.isArray(d.latest)) return { tops: d.tops, latest: d.latest };
      return null;
    }
    try {
      const ctl = typeof AbortController === 'function' ? new AbortController() : null;
      const timer = ctl ? setTimeout(() => ctl.abort(), 4000) : 0;
      const res = await fetch(url, { credentials: 'omit', signal: ctl ? ctl.signal : undefined });
      clearTimeout(timer);
      if (!res.ok) return null;
      const d = await res.json();
      if (!d || !Array.isArray(d.tops) || !Array.isArray(d.latest)) return null;
      return { tops: d.tops, latest: d.latest };
    } catch (e) { return null; }
  },
  async fromSupabase(mode) {
    if (!sb) return null;
    const k = this.key(mode);
    const top = () => {
      let q = sb.from('listings').select(listingSelect(true)).eq('status', 'active').gt('top_until', new Date().toISOString());
      if (k !== 'all') q = q.eq('mode', k);
      return q.order('top_at', { ascending: false, nullsFirst: false }).order('id', { ascending: false }).limit(100);
    };
    const latest = () => {
      let q = sb.from('listings').select(listingSelect(true)).eq('status', 'active');
      if (k !== 'all') q = q.eq('mode', k);
      return applyListingSort(q, 'new').range(0, this.LATEST - 1);
    };
    const [a, b] = await Promise.all([presenceRetry(top), presenceRetry(latest)]);
    if (a.error || b.error) return null;
    return { tops: a.data || [], latest: b.data || [] };
  },
  async fresh(mode) {
    const mixedTask = SourceMix.latest(mode, 12).catch(() => null);
    let raw = (await this.fromEdge(mode)) || (await this.fromSupabase(mode).catch(() => null));
    const mixed = await mixedTask;
    if (!raw && !mixed) return null;
    raw = Object.assign({}, raw || { tops: [], latest: [] });
    if (mixed && mixed.length) { raw.latest = mixed; raw.mixed = 1; }
    this.save(mode, raw);
    return { raw, sig: this.sig(raw) };
  },
  map(raw) {
    return {
      tops: ListingStore.remember(sortTops((raw.tops || []).map(row => mapListing(row, true)))),
      latest: ListingStore.remember((raw.latest || []).map(row => mapListing(row, true)))
    };
  }
};
const BUY_MODE_KEYS = ['all', 'daily', '4x4', 'performance', 'prestige', 'supercar', 'bikes'];

// BB-148: homepage Fresh and the default newest Feed mix four sources instead of showing only the newest bulk upload.
// Buckets: user uploads (anyone other than Play and Leadr), Play Performance, Leadr Gold Coast (Miami, QLD), Leadr Canberra (Fyshwick, ACT).
const SourceMix = {
  PLAY_ID: 'a809bf87-65b7-49a1-8070-5d970223327b',
  LEADR_ID: 'b676e093-0140-45c2-9e4f-f87b19dcd6b5',
  ORDER: ['user', 'play', 'leadr-qld', 'leadr-act'],
  bucketOf(row) {
    const uid = String((row && row.user_id) || '');
    if (uid === this.PLAY_ID) return 'play';
    if (uid === this.LEADR_ID) {
      const state = String((row && row.state) || '').trim().toUpperCase();
      const suburb = String((row && row.suburb) || '').trim().toLowerCase();
      const postcode = String((row && row.postcode) || '').trim();
      return state === 'ACT' || suburb === 'fyshwick' || postcode === '2609' ? 'leadr-act' : 'leadr-qld';
    }
    return 'user';
  },
  stamp(row) {
    const t = Date.parse((row && (row.sort_at || row.bumped_at || row.created_at)) || '');
    return Number.isFinite(t) ? t : 0;
  },
  newestFirst(a, b) {
    return (this.stamp(b) - this.stamp(a)) || String((b && b.id) || '').localeCompare(String((a && a.id) || ''));
  },
  // Round robin across the buckets, each newest first. Empty buckets are skipped so the rest keep rotating evenly.
  interleave(rows) {
    const buckets = {};
    this.ORDER.forEach(k => { buckets[k] = []; });
    (rows || []).forEach(r => { if (r) buckets[this.bucketOf(r)].push(r); });
    this.ORDER.forEach(k => buckets[k].sort((a, b) => this.newestFirst(a, b)));
    const out = [];
    let left = (rows || []).filter(Boolean).length;
    while (left > 0) {
      let moved = false;
      for (const k of this.ORDER) {
        if (!buckets[k].length) continue;
        out.push(buckets[k].shift());
        left--;
        moved = true;
      }
      if (!moved) break;
    }
    return out;
  },
  bucketQuery(kind, mode, limit) {
    let q = sb.from('listings').select(listingSelect(true)).eq('status', 'active');
    const k = HomeFeed.key(mode);
    if (k !== 'all') q = q.eq('mode', k);
    if (kind === 'play') q = q.eq('user_id', this.PLAY_ID);
    else if (kind === 'user') q = q.neq('user_id', this.PLAY_ID).neq('user_id', this.LEADR_ID);
    else if (kind === 'leadr-act') q = q.eq('user_id', this.LEADR_ID).or('state.eq.ACT,suburb.ilike.fyshwick,postcode.eq.2609');
    else q = q.eq('user_id', this.LEADR_ID).neq('state', 'ACT');
    return applyListingSort(q, 'new').limit(limit);
  },
  // Latest rows for the home rail, fetched per source so Play and member cars are not cut off by the newest 24 bulk rows.
  async latest(mode, limit) {
    if (!sb) return null;
    const n = Math.max(1, limit || 12);
    try {
      const res = await Promise.all(this.ORDER.map(kind => presenceRetry(() => this.bucketQuery(kind, mode, n))));
      if (res.some(r => !r || r.error)) return null;
      const seen = new Set(), rows = [];
      res.forEach(r => (r.data || []).forEach(row => { if (row && !seen.has(row.id)) { seen.add(row.id); rows.push(row); } }));
      return this.interleave(rows);
    } catch (e) { return null; }
  }
};
HomeFeed.kick();

const ListingStore = {
  cache: new Map(),
  remember(rows) { rows.forEach(l => this.cache.set(l.id, l)); return rows; },
  async page({ mode, from, to, saved, filters, sort, slim }) {
    if (!sb) return [];
    await Auth.ready;
    if (saved) { await Presence.ready; return this.pageSaved({ from, to, filters }); }
    const run = () => {
      let q = sb.from('listings').select(listingSelect(slim)).eq('status', 'active');
      if (mode && mode !== 'all') q = q.eq('mode', mode);
      q = applyListingFilters(q, filters);
      q = applyListingSort(q, sort);
      return q.range(from, to);
    };
    const { data, error } = await presenceRetry(run);
    if (error) throw new Error(dbMessage(error));
    return this.remember((data || []).map(row => mapListing(row, slim)));
  },
  async pageSaved({ from, to, filters }) {
    if (!Auth.user) return [];
    const { data: saveRows, error: saveErr } = await sb.from('saves').select('listing_id, created_at').eq('user_id', Auth.user.id).order('created_at', { ascending: false }).order('listing_id', { ascending: false });
    if (saveErr) throw new Error(dbMessage(saveErr));
    const stamps = saveRows || [];
    if (!stamps.length) return [];
    const ids = stamps.map(row => row.listing_id);
    let q = sb.from('listings').select(listingSelect()).eq('status', 'active').in('id', ids);
    q = applyListingFilters(q, filters);
    const { data, error } = await q;
    if (error) throw new Error(dbMessage(error));
    const rows = sortListingsBySavedAt((data || []).map(mapListing), stamps);
    const start = Math.max(0, from | 0);
    const end = to == null ? rows.length : Math.max(start, (to | 0) + 1);
    return this.remember(rows.slice(start, end));
  },
  async inventory({ mode, filters, limit }) {
    const cap = Math.min(500, Math.max(1, limit || 500));
    const rows = [];
    let from = 0;
    while (rows.length < cap) {
      const size = Math.min(100, cap - rows.length);
      const page = await this.page({ mode, from, to: from + size - 1, filters, sort: 'new' });
      rows.push(...page);
      if (page.length < size) break;
      from += page.length;
    }
    return rows;
  },
  async tops({ mode, filters, slim }) {
    if (!sb) return [];
    await Auth.ready;
    const run = () => {
      let q = sb.from('listings').select(listingSelect(slim)).eq('status', 'active').gt('top_until', new Date().toISOString());
      if (mode && mode !== 'all') q = q.eq('mode', mode);
      q = applyListingFilters(q, filters);
      return q.order('top_at', { ascending: false, nullsFirst: false }).order('id', { ascending: false }).limit(100);
    };
    const { data, error } = await presenceRetry(run);
    if (error) throw new Error(dbMessage(error));
    return this.remember(sortTops((data || []).map(row => mapListing(row, slim))));
  },
  async get(id, fresh) {
    if (!fresh && this.cache.has(id) && !this.cache.get(id)._slim) return this.cache.get(id);
    if (!sb || !/^[0-9a-f-]{36}$/i.test(id)) return null;
    await Auth.ready;
    const { data, error } = await presenceRetry(() => sb.from('listings').select(listingSelect()).eq('id', id).maybeSingle());
    if (error || !data) return null;
    return this.remember([mapListing(data)])[0];
  },
  async mine() {
    if (!sb || !Auth.user) return [];
    return this.bySeller(Auth.user.id, true);
  },
  async bySeller(userId, includeHidden) {
    if (!sb || !userId) return [];
    await Presence.ready;
    let q = sb.from('listings').select(listingSelect()).eq('user_id', userId).order('sort_at', { ascending: false }).order('created_at', { ascending: false });
    if (!includeHidden) q = q.eq('status', 'active');
    const { data, error } = await q;
    if (error) throw new Error(dbMessage(error));
    return this.remember((data || []).map(mapListing));
  },
  async create(listing) {
    if (!sb) throw new Error('Accounts are offline right now. Try again in a moment.');
    await Auth.ready;
    if (!Auth.user) throw new Error('Sign in before you post.');
    await Ban.assert();
    await assertCanPost('list a car');
    await assertEmailVerified();
    const uid = Auth.user.id;
    const email = String(listing.email || '').trim();
    const mobile = auMobile(listing.mobile || listing.phone);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Add an email before you post.');
    if (!mobile) throw new Error('Use an Australian mobile, like 0412 345 678.');
    const spec = listingSpec(listing);
    const condition = listingCondition(listing);
    if (!spec.transmission) throw new Error('Pick Auto or Manual.');
    if (!condition) throw new Error('Pick a condition.');
    if (powerLane(listing) && !spec.cylinders) throw new Error('Cylinders need to be a whole number from 1 to 16.');
    const paths = await uploadPaths(uid, listing.photos);
    const mode = listing.sec === 'supercars' ? 'supercar' : listing.sec;
    if (!['daily', '4x4', 'performance', 'prestige', 'supercar', 'bikes'].includes(mode)) throw new Error('Pick a lane first. Daily, 4x4 Off-road, Performance, Euro Prestige, Supercar, or Bikes.');
    if (SUPERCAR_ONLY_CONDITIONS.includes(condition) && mode !== 'supercar') throw new Error('New and Immaculate are only for Supercar ads. Pick a condition.');
    const point = await listingPoint(listing);
    const row = {
      user_id: uid, mode,
      make: listing.make, model: listing.model, year: listing.year, kms: listing.km,
      price: listing.price, suburb: listing.suburb, state: listing.state, postcode: listing.postcode || null,
      lat: point ? point.lat : null, lng: point ? point.lng : null,
      heading: listing.heading, description: listing.desc,
      engine: listing.engine ? String(listing.engine).trim() : null,
      cylinders: spec.cylinders,
      induction: spec.induction,
      turbo: spec.turbo,
      supercharged: spec.supercharged,
      transmission: spec.transmission,
      condition,
      rego: spec.rego,
      vin: spec.vin,
      photos: paths, status: 'active'
    };
    const inserted = await insertVerified(() => sb.from('listings').insert(row).select('id').single());
    if (inserted.error) {
      if (paths.length) await sb.storage.from('listing-photos').remove(paths);
      throw new Error(dbMessage(inserted.error));
    }
    const contact = await sb.from('listing_contacts').insert({
      listing_id: inserted.data.id,
      user_id: uid,
      email,
      mobile
    }).select('listing_id').maybeSingle();
    if (contact.error) {
      await sb.from('listings').delete().eq('id', inserted.data.id).eq('user_id', uid);
      if (paths.length) await sb.storage.from('listing-photos').remove(paths);
      throw new Error('Could not save your contact details, so the ad was not posted. ' + dbMessage(contact.error));
    }
    if (paths.length) ensureCover(paths[0], (listing.photos || []).find(Boolean));
    await PrivateDetails.save({ fullName: listing.name, state: listing.state });
    noteVehicleName(listing.make, listing.model);
    return this.get(inserted.data.id);
  },
  async contact(id) {
    if (!sb || !Auth.user) return null;
    await Auth.ready;
    const { data, error } = await sb.from('listing_contacts').select('email,mobile').eq('listing_id', id).eq('user_id', Auth.user.id).maybeSingle();
    if (error) throw new Error(dbMessage(error));
    return data || null;
  },
  // BB-146: pass changed (list of field names) to write ONLY those columns. Without it every column is written, as before.
  async update(id, listing, changed) {
    const only = Array.isArray(changed) ? new Set(changed) : null;
    const has = (...k) => !only || k.some(x => only.has(x));
    if (!sb) throw new Error('Accounts are offline right now. Try again in a moment.');
    await Auth.ready;
    if (!Auth.user) throw new Error('Sign in to update your ad.');
    await Ban.assert();
    const uid = Auth.user.id;
    const blank = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
    const incoming = (listing.photos || []).filter(src => src && src !== blank);
    if (incoming.length > 8) throw new Error('8 is the max.');
    const email = String(listing.email || '').trim();
    const mobile = auMobile(listing.mobile || listing.phone);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Add an email before you update.');
    if (!mobile) throw new Error('Use an Australian mobile, like 0412 345 678.');
    const spec = listingSpec(listing);
    const condition = listingCondition(listing);
    if (!spec.transmission) throw new Error('Pick Auto or Manual.');
    if (!condition) throw new Error('Pick a condition.');
    if (powerLane(listing) && !spec.cylinders) throw new Error('Cylinders need to be a whole number from 1 to 16.');
    const mode = listing.sec === 'supercars' ? 'supercar' : listing.sec;
    if (!['daily', '4x4', 'performance', 'prestige', 'supercar', 'bikes'].includes(mode)) throw new Error('Pick a lane first. Daily, 4x4 Off-road, Performance, Euro Prestige, Supercar, or Bikes.');
    if (SUPERCAR_ONLY_CONDITIONS.includes(condition) && mode !== 'supercar') throw new Error('New and Immaculate are only for Supercar ads. Pick a condition.');
    const point = await listingPoint(listing);
    const current = await sb.from('listings').select('id,photos,status').eq('id', id).eq('user_id', uid).maybeSingle();
    if (current.error) throw new Error(dbMessage(current.error));
    if (!current.data) throw new Error('You can only edit your own ad.');
    if (current.data.status !== 'active') throw new Error('Only live ads can be edited.');
    const existing = current.data.photos || [];
    const resolved = has("photos") ? await resolveListingPhotos(uid, incoming, existing) : { next: existing, fresh: [] };
    const next = resolved.next;
    const fresh = resolved.fresh;
    const row = {
      mode,
      make: listing.make, model: listing.model, year: listing.year, kms: listing.km,
      price: listing.price, suburb: listing.suburb, state: listing.state, postcode: listing.postcode || null,
      lat: point ? point.lat : null, lng: point ? point.lng : null,
      heading: listing.heading, description: listing.desc,
      engine: listing.engine ? String(listing.engine).trim() : null,
      cylinders: spec.cylinders,
      induction: spec.induction,
      turbo: spec.turbo,
      supercharged: spec.supercharged,
      transmission: spec.transmission,
      condition,
      rego: spec.rego,
      vin: spec.vin,
      photos: next
    };
    if (only) {
      const place = ['suburb', 'state', 'postcode', 'lat', 'lng'];
      const cols = { mode: ['sec'], kms: ['km'], description: ['desc'], suburb: place, state: place, postcode: place, lat: place, lng: place, cylinders: ['cylinders', 'induction', 'sec'], induction: ['cylinders', 'induction', 'sec'], turbo: ['induction', 'sec'], supercharged: ['induction', 'sec'] };
      Object.keys(row).forEach(k => { if (!(cols[k] || [k]).some(x => only.has(x))) delete row[k]; });
    }
    const updated = !Object.keys(row).length ? { data: { id } } : await sb.from('listings').update(row).eq('id', id).eq('user_id', uid).eq('status', 'active').select('id').maybeSingle();
    if (updated.error || !updated.data) {
      if (fresh.length) await sb.storage.from('listing-photos').remove(fresh);
      if (updated.error) throw new Error(dbMessage(updated.error));
      throw new Error('Could not update that ad. You can only edit your own.');
    }
    const drop = !has("photos") ? [] : existing.filter(item => item && !next.some(path => path === item || listingPhotoPath(item) === path)).map(item => {
      const path = listingPhotoPath(item);
      return path && path.split('/')[0] === uid ? path : '';
    }).filter(Boolean);
    if (drop.length) await sb.storage.from('listing-photos').remove(drop.concat(drop.map(coverPath).filter(Boolean)));
    if (has("photos") && next.length) ensureCover(next[0], incoming[0]);
    if (has("email", "phone")) await saveListingContact(id, uid, email, mobile);
    if (has("name", "state")) await PrivateDetails.save({ fullName: listing.name, state: listing.state });
    if (has("make", "model")) noteVehicleName(listing.make, listing.model);
    this.cache.delete(id);
    return this.get(id);
  },
  async deleteOwn(id) {
    if (!sb || !Auth.user) throw new Error('Sign in to delete an ad.');
    const { error } = await sb.rpc('delete_own_listing', { p_id: id });
    if (error) throw new Error(dbMessage(error));
    this.cache.delete(id);
  },
  async markSold(id) {
    if (!sb || !Auth.user) throw new Error('Sign in to update your ad.');
    await Ban.assert();
    const { data, error } = await sb.from('listings').update({ status: 'sold' }).eq('id', id).eq('user_id', Auth.user.id).select('id,status').maybeSingle();
    if (error) throw new Error(dbMessage(error));
    if (!data) throw new Error('Could not mark that sold. You can only do this on your own ad.');
    const cached = this.cache.get(id);
    if (cached) cached.status = 'sold';
    return data;
  },
  async react(kind, id, on) {
    if (!sb || !Auth.user) throw new Error('Sign in to save cars to your account.');
    const table = kind === 'save' ? 'saves' : 'likes';
    const set = kind === 'save' ? Auth.saves : Auth.likes;
    if (on && table === 'likes') await Ban.assert();
    if (on) await assertEmailVerified();
    if (on) {
      const { error } = await insertVerified(() => sb.from(table).insert({ user_id: Auth.user.id, listing_id: id }));
      if (error && error.code !== '23505') throw new Error(dbMessage(error));
      set.add(id);
    } else {
      const { error } = await sb.from(table).delete().eq('user_id', Auth.user.id).eq('listing_id', id);
      if (error) throw new Error(dbMessage(error));
      set.delete(id);
    }
    const cached = this.cache.get(id);
    if (cached) {
      if (kind === 'save') cached.saved = on;
      else { cached.liked = on; cached.likeCount = Math.max(0, (cached.likeCount || 0) + (on ? 1 : -1)); cached.likes = cached.likeCount; }
    }
  },
  async valuation(d) {
    if (!sb) throw new Error('Accounts are offline right now. Try again in a moment.');
    await Auth.ready;
    if (!Auth.user) throw new Error('Sign in to get a wholesale price on your vehicle');
    const paths = await uploadPaths(Auth.user.id, d.photos || [], 'valuations');
    const rawPrice = d.expected_price != null && d.expected_price !== '' ? d.expected_price : d.expected;
    const price = rawPrice === '' || rawPrice == null ? null : +rawPrice;
    const ratings = ['Excellent', 'Good', 'Fair', 'Needs work'];
    const exterior = ratings.includes(d.exterior) ? d.exterior : (ratings.includes(d.overall) ? d.overall : '');
    const interior = ratings.includes(d.interior) ? d.interior : '';
    if (!exterior || !interior) throw new Error('Tap exterior and interior.');
    const condition = {
      overall: exterior,
      exterior,
      interior,
      accident: d.accident === 'yes',
      service: d.service,
      finance: d.finance === 'yes',
      keys: d.keys,
      mods: d.mods === 'yes',
      mods_note: d.mods === 'yes' ? (d.modsNote || '') : '',
      mods_details: d.mods === 'yes' ? (d.modsNote || '') : ''
    };
    if (d.regoState) condition.rego_state = d.regoState;
    const { error } = await sb.from('valuations').insert({
      user_id: Auth.user.id,
      make: d.make, model: d.model, year: +d.year, kms: +d.kms,
      variant: d.variant || null,
      rego: d.rego || null,
      vin: d.vin ? String(d.vin).toUpperCase() : null,
      suburb: d.suburb, state: d.state, postcode: d.postcode || null,
      condition, photos: paths,
      contact_name: d.name, contact_email: d.email, contact_phone: d.phone,
      expected_price: price,
      status: 'submitted'
    });
    if (error) {
      if (paths.length) await sb.storage.from('listing-photos').remove(paths);
      throw new Error(error.message || 'Could not send that.');
    }
    await PrivateDetails.save({ fullName: d.name, state: d.state });
  }
};

function forumErr(error) {
  const msg = (error && error.message) || '';
  if (/banned/i.test(msg)) return msg;
  if (/row-level security|permission/i.test(msg)) return 'Sign in with a handle to post.';
  if (/title/i.test(msg) && /check|140/i.test(msg)) return 'Title needs to be between 3 and 140 characters.';
  return dbMessage(error);
}
const Forum = {
  async categories() {
    if (!sb) throw new Error('Forum is offline right now.');
    const { data, error } = await sb.from('forum_categories')
      .select('id, slug, name, description, sort, forum_threads(count), latest:forum_threads(id, title, created_at, last_activity_at, reply_count)')
      .order('sort', { ascending: true })
      .order('last_activity_at', { referencedTable: 'latest', ascending: false })
      .limit(1, { referencedTable: 'latest' });
    if (error) throw new Error(forumErr(error));
    return data || [];
  },
  async category(slug) {
    if (!sb) throw new Error('Forum is offline right now.');
    const { data, error } = await sb.from('forum_categories').select('id, slug, name, description').eq('slug', slug).maybeSingle();
    if (error) throw new Error(forumErr(error));
    return data;
  },
  async search(raw) {
    if (!sb) throw new Error('Forum is offline right now.');
    const words = String(raw || '').trim().split(/\s+/).map(word => word.replace(/[%_\\,()"']/g, '').trim()).filter(Boolean).slice(0, 6);
    if (!words.length) return [];
    await Presence.ready;
    const pageAll = async (make) => {
      const rows = [];
      let previousHead = '';
      for (let from = 0; ; from += 1000) {
        const res = await make().range(from, from + 999);
        if (res.error) throw new Error(forumErr(res.error));
        const batch = res.data || [];
        if (!batch.length) break;
        const head = String(batch[0].id != null ? batch[0].id : batch[0].thread_id);
        if (batch.length === 1000 && head === previousHead) throw new Error('Could not search the forum.');
        previousHead = head;
        rows.push(...batch);
        if (batch.length < 1000) break;
      }
      return rows;
    };
    const sets = [];
    for (const word of words) {
      const pat = '%' + word + '%';
      const quoted = '"' + pat.replace(/"/g, '') + '"';
      const [threads, replies] = await Promise.all([
        pageAll(() => sb.from('forum_threads').select('id').or('title.ilike.' + quoted + ',body.ilike.' + quoted)),
        pageAll(() => sb.from('forum_replies').select('thread_id').ilike('body', pat))
      ]);
      const ids = new Set(threads.map(row => row.id));
      replies.forEach(row => { if (row.thread_id != null) ids.add(row.thread_id); });
      sets.push(ids);
    }
    let ids = [...sets[0]];
    sets.slice(1).forEach(set => { ids = ids.filter(id => set.has(id)); });
    if (!ids.length) return [];
    const who = 'profiles(' + publicProfileCols() + ')';
    return pageAll(() => sb.from('forum_threads')
      .select('id, title, body, created_at, last_activity_at, reply_count, category_id, author_id, ' + who + ', forum_categories(slug, name)')
      .in('id', ids)
      .order('last_activity_at', { ascending: false }));
  },
  async threads(categoryId) {
    await Presence.ready;
    const who = 'profiles(' + publicProfileCols() + ')';
    const { data, error } = await sb.from('forum_threads')
      .select('id, title, created_at, last_activity_at, reply_count, author_id, ' + who)
      .eq('category_id', categoryId)
      .order('last_activity_at', { ascending: false });
    if (error) throw new Error(forumErr(error));
    return data || [];
  },
  async thread(id) {
    if (!/^[0-9a-f-]{8,}$/i.test(String(id)) && !/^\d+$/.test(String(id))) return null;
    await Presence.ready;
    const who = 'profiles(' + publicProfileCols() + ')';
    const thread = await sb.from('forum_threads')
      .select('id, category_id, author_id, title, body, photo_path, edited_at, created_at, last_activity_at, reply_count, ' + who + ', forum_categories(slug, name)')
      .eq('id', id).maybeSingle();
    if (thread.error) {
      if (/invalid input syntax|22P02/i.test(thread.error.message || '')) return null;
      throw new Error(forumErr(thread.error));
    }
    if (!thread.data) return null;
    const replies = await sb.from('forum_replies')
      .select('id, thread_id, author_id, body, photo_path, edited_at, created_at, ' + who)
      .eq('thread_id', id).order('created_at', { ascending: true });
    if (replies.error) throw new Error(forumErr(replies.error));
    return { thread: thread.data, replies: replies.data || [] };
  },
  async createThread(categoryId, title, body, photo) {
    await Ban.assert();
    await assertCanPost('post on the forum');
    await assertEmailVerified();
    let path = '';
    if (photo) path = await uploadForumPhoto(photo);
    const { data, error } = await insertVerified(() => sb.from('forum_threads')
      .insert({ category_id: categoryId, author_id: Auth.user.id, title, body, photo_path: path || null })
      .select('id').single());
    if (error) {
      if (path) await removeForumPhoto(path);
      throw new Error(forumErr(error));
    }
    return data;
  },
  async updateThread(id, title, body) {
    await Ban.assert();
    const { error } = await sb.from('forum_threads').update({ title, body }).eq('id', id).eq('author_id', Auth.user.id);
    if (error) throw new Error(forumErr(error));
  },
  async deleteThread(id) {
    const { error } = await sb.from('forum_threads').delete().eq('id', id).eq('author_id', Auth.user.id);
    if (error) throw new Error(forumErr(error));
  },
  async reply(threadId, body, photo) {
    await Ban.assert();
    await assertCanPost('post on the forum');
    await assertEmailVerified();
    let path = '';
    if (photo) path = await uploadForumPhoto(photo);
    const { data, error } = await insertVerified(() => sb.from('forum_replies').insert({ thread_id: threadId, author_id: Auth.user.id, body, photo_path: path || null }).select('id').single());
    if (error) {
      if (path) await removeForumPhoto(path);
      throw new Error(forumErr(error));
    }
    return data;
  },
  async updateReply(id, body) {
    await Ban.assert();
    const { error } = await sb.from('forum_replies').update({ body }).eq('id', id).eq('author_id', Auth.user.id);
    if (error) throw new Error(forumErr(error));
  },
  async deleteReply(id) {
    const { error } = await sb.from('forum_replies').delete().eq('id', id).eq('author_id', Auth.user.id);
    if (error) throw new Error(forumErr(error));
  }
};

function livePlain(text) {
  const raw = String(text || '').replace(/<[^>]*>/g, '').replace(/[<>]/g, '');
  return raw.replace(/\s+/g, ' ').trim().slice(0, 500);
}
function liveErr(error) {
  const msg = (error && error.message) || '';
  if (/banned/i.test(msg)) return msg;
  if (/slow down|2 seconds/i.test(msg)) return 'Slow down. One message every 2 seconds.';
  if (/choose a handle/i.test(msg)) return 'Choose a handle first.';
  if (/500 characters/i.test(msg)) return 'Keep it to 500 characters.';
  if (/row-level security|permission|42501/i.test(msg)) return 'You need to be signed in to do that.';
  if (/jwt|session/i.test(msg)) return 'Your session expired. Sign in again.';
  return msg || 'Could not send that.';
}
const LiveChat = {
  lastSent: 0,
  async recent() {
    if (!sb || !Auth.user) return [];
    const { data, error } = await sb.from('chat_messages').select('id,user_id,handle,body,created_at').order('created_at', { ascending: false }).limit(50);
    if (error) throw new Error(liveErr(error));
    return (data || []).slice().reverse();
  },
  async avatars(ids) {
    const unique = [...new Set((ids || []).filter(Boolean))];
    if (!sb || !unique.length) return {};
    const { data, error } = await sb.from('profiles').select('id,avatar_url').in('id', unique);
    if (error || !data) return {};
    const map = {};
    data.forEach(row => {
      const url = String(row.avatar_url || '');
      if (/^https?:\/\//i.test(url)) map[row.id] = url;
    });
    return map;
  },
  async send(body) {
    if (!sb || !Auth.user) throw new Error('Sign in to chat.');
    if (Auth.needsHandle()) throw new Error('Choose a handle first.');
    await Ban.assert();
    const text = duckText(livePlain(body));
    if (!text) throw new Error('Write a message first.');
    await assertEmailVerified();
    const wait = 2000 - (Date.now() - this.lastSent);
    if (this.lastSent && wait > 0) throw new Error('Slow down. One message every 2 seconds.');
    this.lastSent = Date.now();
    const handle = (Auth.profile && Auth.profile.username) || 'driver';
    const { data, error } = await insertVerified(() => sb.from('chat_messages').insert({ user_id: Auth.user.id, handle, body: text }).select('id,user_id,handle,body,created_at').single());
    if (error) {
      this.lastSent = 0;
      throw new Error(liveErr(error));
    }
    return data;
  },
  async remove(id) {
    if (!sb || !Auth.user) throw new Error('Sign in to do that.');
    if (!(Auth.profile && Auth.profile.is_admin)) throw new Error('Only an admin can delete a chat message.');
    const { error } = await sb.from('chat_messages').delete().eq('id', id);
    if (error) throw new Error(liveErr(error));
  }
};

function garagePhotoUrl(photo) {
  if (!photo) return '';
  if (/^https?:\/\//i.test(photo) || photo.startsWith('data:')) return photo;
  if (!sb) return photo;
  const { data } = sb.storage.from('garage-photos').getPublicUrl(photo);
  return data.publicUrl;
}
function garageStoragePath(photo) {
  if (!photo) return '';
  if (!/^https?:/i.test(photo)) return String(photo).replace(/^\/+/, '');
  const mark = '/garage-photos/';
  const at = photo.indexOf(mark);
  if (at < 0) return '';
  try { return decodeURIComponent(photo.slice(at + mark.length).split('?')[0]); }
  catch (e) { return photo.slice(at + mark.length).split('?')[0]; }
}
function garageErr(error) {
  const msg = (error && error.message) || '';
  if (/row-level security|permission/i.test(msg)) return 'Sign in with a handle to change your garage.';
  if (/jwt|session/i.test(msg)) return 'Your session expired. Sign in again.';
  return msg || 'Could not update the garage.';
}
function mapGarageCar(row) {
  return {
    id: row.id,
    user_id: row.user_id,
    make: row.make || '',
    model: row.model || '',
    photo_url: row.photo_url || '',
    src: garagePhotoUrl(row.photo_url),
    created_at: row.created_at
  };
}
const Garage = {
  async profile(handle) {
    if (!sb) return null;
    const name = Auth.cleanHandle(handle);
    if (!Auth.handleOk(name)) return null;
    const pattern = name.replace(/[\\%_]/g, ch => '\\' + ch);
    await Presence.ready;
    const cols = 'id,username,created_at,avatar_url,og_number,member_verified' + (Presence.column !== false ? ',last_seen_at' : '');
    const { data, error } = await sb.from('profiles').select(cols).ilike('username', pattern).limit(5);
    if (error) throw new Error(garageErr(error));
    return (data || []).find(row => String(row.username || '').toLowerCase() === name) || null;
  },
  async cars(userId) {
    if (!sb || !userId) return [];
    const { data, error } = await sb.from('garage_cars').select('id,user_id,make,model,photo_url,created_at').eq('user_id', userId).order('created_at', { ascending: false });
    if (error) throw new Error(garageErr(error));
    return (data || []).map(mapGarageCar);
  },
  async add(make, model, dataUrl) {
    if (!sb || !Auth.user) throw new Error('Sign in to add a car.');
    if (Auth.needsHandle()) throw new Error('Choose a handle first.');
    const mk = String(make || '').trim();
    const md = String(model || '').trim();
    if (!mk || !md || mk.length > 40 || md.length > 40) throw new Error('Make and model need 1-40 characters.');
    await assertEmailVerified();
    const uid = Auth.user.id;
    const blob = await dataUrlToBlob(dataUrl);
    const path = uid + '/' + crypto.randomUUID() + '.jpg';
    const up = await sb.storage.from('garage-photos').upload(path, blob, { contentType: 'image/jpeg', upsert: false });
    if (up.error) throw new Error(storageMessage(up.error));
    const ins = await insertVerified(() => sb.from('garage_cars').insert({ user_id: uid, make: mk, model: md, photo_url: path }).select('id,user_id,make,model,photo_url,created_at').single());
    if (ins.error) {
      await sb.storage.from('garage-photos').remove([path]);
      throw new Error(garageErr(ins.error));
    }
    return mapGarageCar(ins.data);
  },
  async remove(id) {
    if (!sb || !Auth.user) throw new Error('Sign in to change your garage.');
    const existing = await sb.from('garage_cars').select('photo_url').eq('id', id).eq('user_id', Auth.user.id).maybeSingle();
    const del = await sb.from('garage_cars').delete().eq('id', id).eq('user_id', Auth.user.id);
    if (del.error) throw new Error(garageErr(del.error));
    const path = garageStoragePath(existing.data && existing.data.photo_url);
    if (path && path.startsWith(Auth.user.id + '/')) await sb.storage.from('garage-photos').remove([path]);
  }
};

function chatErr(error) {
  const msg = (error && error.message) || '';
  if (/banned/i.test(msg)) return msg;
  if (/row-level security|permission/i.test(msg)) return 'You need to be signed in to do that.';
  if (/jwt|session/i.test(msg)) return 'Your session expired. Sign in again.';
  if (/2000|body/i.test(msg) && /check|length/i.test(msg)) return 'Keep the message between 1 and 2000 characters.';
  return msg || 'Could not do that.';
}
function chatUnread(row, uid) {
  if (!row || !uid) return false;
  if (!row.last_message_at && !row.last_message) return false;
  const read = row.buyer_id === uid ? row.buyer_last_read : row.seller_last_read;
  if (!read) return true;
  if (!row.last_message_at) return false;
  return Date.parse(row.last_message_at) > Date.parse(read);
}
const Chat = {
  unread: chatUnread,
  async unreadIds() {
    if (!sb || !Auth.user) return new Set();
    const { data, error } = await sb.from('messages').select('conversation_id').is('read_at', null).neq('sender_id', Auth.user.id);
    if (error) throw new Error(chatErr(error));
    return new Set((data || []).map(row => row.conversation_id));
  },
  async inbox() {
    if (!sb || !Auth.user) return [];
    const uid = Auth.user.id;
    const { data, error } = await sb.from('conversations')
      .select('id,listing_id,buyer_id,seller_id,created_at,last_message_at,last_message,buyer_last_read,seller_last_read')
      .or('buyer_id.eq.' + uid + ',seller_id.eq.' + uid)
      .order('last_message_at', { ascending: false, nullsFirst: false });
    if (error) throw new Error(chatErr(error));
    const rows = (data || []).slice().sort((a, b) => Date.parse(b.last_message_at || b.created_at || 0) - Date.parse(a.last_message_at || a.created_at || 0));
    const listingIds = [...new Set(rows.map(r => r.listing_id).filter(Boolean))];
    const peopleIds = [...new Set(rows.flatMap(r => [r.buyer_id, r.seller_id]).filter(Boolean))];
    await Presence.ready;
    const peopleCols = 'id,' + publicProfileCols();
    const [listings, profiles] = await Promise.all([
      listingIds.length ? sb.from('listings').select('id,heading,year,make,model,photos,price,mode').in('id', listingIds) : { data: [] },
      peopleIds.length ? sb.from('profiles').select(peopleCols).in('id', peopleIds) : { data: [] }
    ]);
    const listingById = new Map((listings.data || []).map(l => [l.id, l]));
    const handleById = new Map((profiles.data || []).map(p => [p.id, p.username]));
    const seenById = new Map((profiles.data || []).map(p => [p.id, p.last_seen_at || '']));
    const verifiedById = new Map((profiles.data || []).map(p => [p.id, p.member_verified === true]));
    const ogById = new Map((profiles.data || []).map(p => [p.id, p.og_number]));
    let unreadIds = null;
    try { unreadIds = await this.unreadIds(); } catch (e) { unreadIds = null; }
    return rows.map(row => {
      const listing = listingById.get(row.listing_id) || {};
      const other = row.buyer_id === uid ? row.seller_id : row.buyer_id;
      const photos = listing.photos || [];
      return {
        id: row.id,
        listingId: row.listing_id,
        buyer_id: row.buyer_id,
        seller_id: row.seller_id,
        last: row.last_message || '',
        when: whenLabel(row.last_message_at || row.created_at),
        unread: unreadIds ? unreadIds.has(row.id) : chatUnread(row, uid),
        handle: handleById.get(other) || 'member',
        memberVerified: verifiedById.get(other) === true,
        ogNumber: ogById.get(other),
        last_seen_at: seenById.get(other) || '',
        heading: listing.heading || [listing.year, listing.make, listing.model].filter(Boolean).join(' ') || 'Listing',
        price: listing.price,
        mode: listing.mode || '',
        thumb: photos.length ? photoUrl(photos[0]) : ''
      };
    });
  },
  async find(listing) {
    if (!sb || !Auth.user || !listing || !listing.id) return null;
    let q = sb.from('conversations').select('id,listing_id,buyer_id,seller_id,created_at,last_message_at,last_message,buyer_last_read,seller_last_read').eq('listing_id', listing.id).eq('buyer_id', Auth.user.id);
    if (listing.user_id) q = q.eq('seller_id', listing.user_id);
    const { data, error } = await q.maybeSingle();
    if (error) throw new Error(chatErr(error));
    if (!data || data.buyer_id !== Auth.user.id) return null;
    if (listing.user_id && data.seller_id !== listing.user_id) return null;
    return data;
  },
  async open(listing) {
    if (!sb || !Auth.user) throw new Error('Sign in to message the seller.');
    const uid = Auth.user.id;
    const found = await sb.from('conversations').select('id').eq('listing_id', listing.id).eq('buyer_id', uid).maybeSingle();
    if (found.error) throw new Error(chatErr(found.error));
    if (found.data) return found.data;
    await Ban.assert();
    const inserted = await sb.from('conversations').insert({
      listing_id: listing.id,
      buyer_id: uid,
      seller_id: listing.user_id
    }).select('id').single();
    if (inserted.error) {
      if (inserted.error.code === '23505') {
        const again = await sb.from('conversations').select('id').eq('listing_id', listing.id).eq('buyer_id', uid).maybeSingle();
        if (again.data) return again.data;
      }
      throw new Error(chatErr(inserted.error));
    }
    return inserted.data;
  },
  async get(id) {
    if (!sb || !/^[0-9a-f-]{36}$/i.test(id)) return null;
    const { data, error } = await sb.from('conversations').select('id,listing_id,buyer_id,seller_id,created_at,last_message_at,last_message,buyer_last_read,seller_last_read').eq('id', id).maybeSingle();
    if (error) throw new Error(chatErr(error));
    return data;
  },
  async messages(id) {
    const { data, error } = await sb.from('messages').select('id,conversation_id,sender_id,body,created_at,read_at').eq('conversation_id', id).order('created_at', { ascending: true });
    if (error) throw new Error(chatErr(error));
    return data || [];
  },
  async send(id, body) {
    await Ban.assert();
    const text = String(body || '').trim();
    if (!text || text.length > 2000) throw new Error('Keep the message between 1 and 2000 characters.');
    await assertEmailVerified();
    const { data, error } = await insertVerified(() => sb.from('messages').insert({
      conversation_id: id,
      sender_id: Auth.user.id,
      body: text
    }).select('id,conversation_id,sender_id,body,created_at,read_at').single());
    if (error) throw new Error(chatErr(error));
    Presence.nudge();
    return data;
  },
  async markRead(conv, stamp) {
    if (!sb || !Auth.user || !conv) return;
    const col = conv.buyer_id === Auth.user.id ? 'buyer_last_read' : 'seller_last_read';
    const when = stamp || new Date().toISOString();
    const { error } = await sb.from('conversations').update({ [col]: when }).eq('id', conv.id);
    if (error) throw new Error(chatErr(error));
    conv[col] = when;
  },
  async markOpened(conv) {
    if (!sb || !Auth.user || !conv) return;
    const when = new Date().toISOString();
    const marked = await sb.from('messages').update({ read_at: when }).eq('conversation_id', conv.id).neq('sender_id', Auth.user.id).is('read_at', null);
    if (marked.error) throw new Error(chatErr(marked.error));
    await this.markRead(conv, when);
    try { await Notes.markReadForConversation(conv.id); } catch (e) {}
  },
  async unreadCount() {
    if (!sb || !Auth.user) return 0;
    try { return (await this.unreadIds()).size; } catch (e) { return 0; }
  }
};

function noteErr(error) {
  return (error && error.message) || 'Could not load notifications.';
}
const Notes = {
  async list() {
    if (!sb || !Auth.user) return [];
    await Presence.ready;
    const { data, error } = await sb.from('notifications')
      .select('id,kind,actor_id,thread_id,reply_id,conversation_id,message_id,listing_id,thread_title,preview,read_at,created_at,actor:profiles!notifications_actor_id_fkey(' + publicProfileCols() + '),thread:forum_threads!notifications_thread_id_fkey(title,author_id)')
      .is('read_at', null)
      .order('created_at', { ascending: false })
      .limit(40);
    if (error) throw new Error(noteErr(error));
    const uid = Auth.user.id;
    return (data || []).map(row => {
      const actor = Array.isArray(row.actor) ? row.actor[0] : row.actor;
      const thread = Array.isArray(row.thread) ? row.thread[0] : row.thread;
      return {
        id: row.id,
        kind: row.kind || 'reply',
        threadId: row.thread_id,
        replyId: row.reply_id,
        conversationId: row.conversation_id,
        messageId: row.message_id,
        listingId: row.listing_id || '',
        preview: row.preview || '',
        handle: actor && actor.username ? String(actor.username).replace(/^@/, '') : '',
        memberVerified: !!(actor && actor.member_verified === true),
        last_seen_at: (actor && actor.last_seen_at) || '',
        title: (thread && thread.title) || row.thread_title || '',
        yours: !!(thread && thread.author_id === uid),
        read: !!row.read_at,
        when: whenLabel(row.created_at)
      };
    });
  },
  async unreadCount() {
    if (!sb || !Auth.user) return 0;
    const { count, error } = await sb.from('notifications').select('id', { count: 'exact', head: true }).is('read_at', null);
    if (error) return 0;
    return count || 0;
  },
  async markRead(id) {
    if (!sb || !Auth.user || !id) return;
    const { error } = await sb.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', id).eq('user_id', Auth.user.id).is('read_at', null);
    if (error) throw new Error(noteErr(error));
  },
  async markReadForReply(replyId) {
    if (!sb || !Auth.user || !replyId) return;
    const { error } = await sb.from('notifications').update({ read_at: new Date().toISOString() }).eq('reply_id', replyId).eq('user_id', Auth.user.id).is('read_at', null);
    if (error) throw new Error(noteErr(error));
  },
  async markReadForConversation(conversationId) {
    if (!sb || !Auth.user || !conversationId) return;
    const { error } = await sb.from('notifications').update({ read_at: new Date().toISOString() }).eq('conversation_id', conversationId).eq('kind', 'message').eq('user_id', Auth.user.id).is('read_at', null);
    if (error) throw new Error(noteErr(error));
  }
};
const REPORT_REASONS = ['Scam/fake listing', 'Wrong details', 'Already sold', 'Offensive content', 'Other'];
const Reports = {
  reasons: REPORT_REASONS,
  async submit(listingId, reason, details) {
    if (!sb || !Auth.user) throw new Error('Sign in to report an ad.');
    if (!REPORT_REASONS.includes(reason)) throw new Error('Choose a reason.');
    const note = String(details || '').trim();
    if (note.length > 2000) throw new Error('Keep the details under 2000 characters.');
    const { error } = await sb.from('ad_reports').insert({
      listing_id: listingId,
      reporter_id: Auth.user.id,
      reason,
      details: note || null
    });
    if (error) {
      if (error.code === '23505') throw new Error('You already reported this ad.');
      if (/row-level security|permission/i.test(error.message || '')) throw new Error('Sign in to report an ad.');
      throw new Error(error.message || 'Could not send that report.');
    }
  },
  async open() {
    if (!sb || !Auth.user) return [];
    await Presence.ready;
    const { data, error } = await sb.from('ad_reports')
      .select('id,listing_id,reporter_id,reason,details,status,created_at,reporter:profiles!ad_reports_reporter_id_fkey(' + publicProfileCols() + '),listing:listings!ad_reports_listing_id_fkey(id,heading,year,make,model,user_id,status)')
      .eq('status', 'open')
      .order('created_at', { ascending: true });
    if (error) throw new Error(error.message || 'Could not load reports.');
    return (data || []).map(row => {
      const reporter = Array.isArray(row.reporter) ? row.reporter[0] : row.reporter;
      const listing = Array.isArray(row.listing) ? row.listing[0] : row.listing;
      const title = listing ? (listing.heading || [listing.year, listing.make, listing.model].filter(Boolean).join(' ')) : '';
      return {
        id: row.id,
        listingId: row.listing_id,
        reason: row.reason,
        details: row.details || '',
        when: whenLabel(row.created_at),
        reporter: reporter && reporter.username ? String(reporter.username).replace(/^@/, '') : '',
        memberVerified: !!(reporter && reporter.member_verified === true),
        last_seen_at: (reporter && reporter.last_seen_at) || '',
        title: title || 'Listing',
        sellerId: listing && listing.user_id || '',
        reporterId: row.reporter_id || (reporter && reporter.id) || '',
        status: row.status
      };
    });
  },
  async review(id) {
    if (!sb || !Auth.user) throw new Error('Sign in to review reports.');
    const { error } = await sb.from('ad_reports').update({ status: 'reviewed' }).eq('id', id).eq('status', 'open');
    if (error) throw new Error(error.message || 'Could not update that report.');
  },
  async mine() {
    if (!sb || !Auth.user) return [];
    const { data, error } = await sb.from('ad_reports')
      .select('id,listing_id,reason,details,created_at')
      .eq('reporter_id', Auth.user.id)
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message || 'Could not load your reports.');
    return (data || []).map(row => ({
      id: row.id,
      kind: 'report',
      title: row.reason || 'Report',
      body: row.details || '',
      listingId: row.listing_id || '',
      at: row.created_at || '',
      when: whenLabel(row.created_at),
      replies: []
    }));
  }
};
const AdminMod = {
  async call(name, args) {
    if (!sb) throw new Error('Admin tools are offline right now.');
    const { data, error } = await sb.rpc(name, args || {});
    if (error) throw new Error(error.message || 'That admin action failed.');
    return data;
  },
  removeListing(id, reason) { return this.call('admin_remove_listing', { p_id: id, p_reason: reason || '' }); },
  restoreListing(id) { return this.call('admin_restore_listing', { p_id: id }); },
  removePost(id, reason) { return this.call('admin_remove_forum_post', { p_id: id, p_reason: reason || '' }); },
  restorePost(id) { return this.call('admin_restore_forum_post', { p_id: id }); },
  removeThread(id, reason) { return this.call('admin_remove_forum_thread', { p_id: id, p_reason: reason || '' }); },
  restoreThread(id) { return this.call('admin_restore_forum_thread', { p_id: id }); },
  sendMessage(userId, body, reportId) {
    const args = { p_user_id: userId, p_body: body };
    if (reportId) args.p_report_id = reportId;
    return this.call('admin_send_message', args);
  },
  reportQueue(status) { return this.call('admin_report_queue', { p_status: status || 'open' }); },
  reportDetail(kind, id) { return this.call('admin_report_detail', { p_kind: kind, p_id: id }); },
  reviewContact(id) { return this.call('admin_review_contact_report', { p_id: id }); },
  searchUsers(query) { return this.call('admin_search_users', { p_query: query }); },
  banStatus(userId) { return this.call('admin_ban_status', { p_user_id: userId }); },
  banUser(userId, length, reason) { return this.call('admin_ban_user', { p_user_id: userId, p_length: length, p_reason: reason || '' }); },
  unbanUser(userId) { return this.call('admin_unban_user', { p_user_id: userId }); },
  async removed() {
    const [ads, threads, posts] = await Promise.all([
      sb.from('listings').select('id,heading,make,model,year,removal_reason,removed_at').eq('status', 'removed').order('removed_at', { ascending: false }).limit(40),
      sb.from('forum_threads').select('id,title,removal_reason,removed_at').not('removed_at', 'is', null).order('removed_at', { ascending: false }).limit(40),
      sb.from('forum_replies').select('id,body,thread_id,removal_reason,removed_at').not('removed_at', 'is', null).order('removed_at', { ascending: false }).limit(40)
    ]);
    if (ads.error) throw new Error(ads.error.message || 'Could not load removed ads.');
    if (threads.error) throw new Error(threads.error.message || 'Could not load removed threads.');
    if (posts.error) throw new Error(posts.error.message || 'Could not load removed posts.');
    return { ads: ads.data || [], threads: threads.data || [], posts: posts.data || [] };
  },
  async contacts() {
    const { data, error } = await sb.from('contact_messages').select('id,name,email,topic,message,user_id,created_at').order('created_at', { ascending: false }).limit(40);
    if (error) throw new Error(error.message || 'Could not load contact messages.');
    return data || [];
  }
};
function newsMissing(error) {
  const msg = ((error && (error.message || error.details)) || '') + ' ' + ((error && error.code) || '');
  return /PGRST205|42P01|schema cache|does not exist|news_articles/i.test(msg);
}
function newsImageUrl(path) {
  const raw = String(path || '').trim();
  if (!raw || /[\s"'<>\\]/.test(raw) || /^javascript:/i.test(raw) || raw.startsWith('data:')) return '';
  if (/^https?:\/\//i.test(raw)) return raw;
  if (!sb) return '';
  const { data } = sb.storage.from('news-images').getPublicUrl(raw.replace(/^\/+/, ''));
  const url = (data && data.publicUrl) || '';
  return /[\s"'<>\\]/.test(url) ? '' : url;
}
const News = {
  pageSize: 12,
  cats: [['mods','Mods'],['manufacturer','Manufacturer'],['events','Events'],['reviews','Reviews'],['general','General']],
  async list(category, from) {
    if (!sb) return { rows: [], missing: true };
    const start = Math.max(0, from || 0);
    const end = start + this.pageSize - 1;
    let q = sb.from('news_articles')
      .select('id,slug,title,summary,cover_image_url,category,published_at')
      .eq('status', 'published')
      .lte('published_at', new Date().toISOString())
      .order('published_at', { ascending: false });
    if (category) q = q.eq('category', category);
    const { data, error } = await q.range(start, end);
    if (error) return newsMissing(error) ? { rows: [], missing: true } : { rows: [], failed: true };
    return { rows: data || [] };
  },
  async get(slug) {
    const clean = String(slug || '').trim();
    if (!sb || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(clean)) return { row: null };
    const { data, error } = await sb.from('news_articles')
      .select('id,slug,title,summary,body,cover_image_url,image_urls,category,tags,source_name,source_url,author,status,published_at,instagram_post_url')
      .eq('slug', clean)
      .eq('status', 'published')
      .lte('published_at', new Date().toISOString())
      .maybeSingle();
    if (error) return newsMissing(error) ? { row: null, missing: true } : { row: null, failed: true };
    return { row: data || null };
  }
};
function noteLine(note) {
  const who = '@' + (note.handle || 'driver');
  const title = note.title || 'a thread';
  return note.yours ? who + ' replied to your thread "' + title + '"' : who + ' replied in "' + title + '"';
}
