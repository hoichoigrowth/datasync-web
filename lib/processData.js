export const COUNTRY_INFO = {
  '1':   { name: 'USA/Canada',    length: 10 },
  '44':  { name: 'United Kingdom', length: 10 },
  '60':  { name: 'Malaysia',      length: 9 },
  '65':  { name: 'Singapore',     length: 8 },
  '971': { name: 'UAE',           length: 9 },
  '966': { name: 'Saudi Arabia',  length: 9 },
  '61':  { name: 'Australia',     length: 9 },
  '91':  { name: 'India',         length: 10 },
  '880': { name: 'Bangladesh',    length: 8 },
};

export const CURRENCY_MAP = {
  USD: { code: '1',   length: 10, name: 'US Dollar' },
  GBP: { code: '44',  length: 10, name: 'British Pound' },
  MYR: { code: '60',  length: 9,  name: 'Malaysian Ringgit' },
  SGD: { code: '65',  length: 8,  name: 'Singapore Dollar' },
  AED: { code: '971', length: 9,  name: 'UAE Dirham' },
  SAR: { code: '966', length: 9,  name: 'Saudi Riyal' },
  AUD: { code: '61',  length: 9,  name: 'Australian Dollar' },
  CAD: { code: '1',   length: 10, name: 'Canadian Dollar' },
  INR: { code: '91',  length: 10, name: 'Indian Rupee' },
  BDT: { code: '880', length: 8,  name: 'Bangladeshi Taka' },
};

function isValidEmail(email) {
  if (!email || typeof email !== 'string') return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function isInternalEmail(email) {
  const lower = email.toLowerCase();
  return lower.endsWith('@hoichoi.tv') || lower.endsWith('@hoichoitv.com');
}

function digitsOnly(str) {
  return (str || '').replace(/\D/g, '');
}

// Process internal emails (snippet 1 equivalent)
function processInternalEmails(rows) {
  const results = [];
  for (const row of rows) {
    const email = (row.Email || '').trim();
    if (!isValidEmail(email)) continue;
    if (!isInternalEmail(email)) continue;

    const phonePart = email.split('@')[0].trim();
    let formatted = phonePart;

    if (phonePart.startsWith('+')) {
      for (const [code, info] of Object.entries(COUNTRY_INFO)) {
        if (phonePart.slice(1).startsWith(code)) {
          const numberPart = digitsOnly(phonePart.slice(1 + code.length));
          if (numberPart) {
            formatted = `${code} ${numberPart.slice(-info.length)}`;
          }
          break;
        }
      }
    }
    results.push({ Email: email, Phone: formatted });
  }
  return results;
}

// Process external emails with phone + currency (snippet 2 equivalent)
function processExternalPhones(rows, selectedMarkets) {
  const results = [];
  for (const row of rows) {
    const email = (row.Email || '').trim();
    if (!isValidEmail(email)) continue;
    if (isInternalEmail(email)) continue;

    const rawPhone = digitsOnly(row.Phone || '');
    if (rawPhone.length < 5) continue;

    const currency = (row.currency || '').trim();
    if (selectedMarkets && selectedMarkets.length > 0 && !selectedMarkets.includes(currency)) continue;

    const mapping = CURRENCY_MAP[currency];
    if (!mapping) continue;

    let phone = rawPhone;
    if (phone.startsWith(mapping.code)) {
      phone = phone.slice(mapping.code.length);
    }
    const formatted = `${mapping.code} ${phone.slice(0, mapping.length)}`;
    results.push({ Email: email, Phone: formatted });
  }
  return results;
}

export function processData(rows, selectedMarkets, options = {}) {
  const { lowercaseEmails = true } = options;

  // Normalize emails
  if (lowercaseEmails) {
    rows = rows.map(r => ({ ...r, Email: (r.Email || '').toLowerCase() }));
  }

  const internal = processInternalEmails(rows);
  const external = processExternalPhones(rows, selectedMarkets);
  const all = [...internal, ...external];

  // Deduplicate
  const seen = new Set();
  const deduped = all.filter(r => {
    const key = `${r.Email}|${r.Phone}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return r.Phone && r.Phone.trim();
  });

  // Group by email
  const grouped = {};
  for (const r of deduped) {
    if (!grouped[r.Email]) grouped[r.Email] = [];
    grouped[r.Email].push(r.Phone);
  }

  const final = Object.entries(grouped).map(([email, phones]) => ({
    Email: email,
    Phone: phones.join(', '),
  }));

  // Compute stats
  const totalRows = rows.length;
  const validEmails = rows.filter(r => isValidEmail((r.Email || '').trim())).length;
  const validPhones = rows.filter(r => digitsOnly(r.Phone || '').length >= 5).length;
  const internalCount = rows.filter(r => isInternalEmail((r.Email || '').trim())).length;

  // Country split from processed results
  const countrySplit = {};
  for (const r of deduped) {
    const code = r.Phone.split(' ')[0];
    const country = COUNTRY_INFO[code]?.name || 'Unknown';
    countrySplit[country] = (countrySplit[country] || 0) + 1;
  }

  // Currency split from raw data
  const currencySplit = {};
  for (const r of rows) {
    const c = (r.currency || 'Unknown').trim() || 'Unknown';
    currencySplit[c] = (currencySplit[c] || 0) + 1;
  }

  return {
    processed: final,
    stats: {
      totalRows,
      validEmails,
      validPhones,
      internalEmails: internalCount,
      processedRecords: final.length,
      validEmailPct: totalRows ? ((validEmails / totalRows) * 100).toFixed(1) : '0',
      validPhonePct: totalRows ? ((validPhones / totalRows) * 100).toFixed(1) : '0',
    },
    countrySplit: Object.entries(countrySplit)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count),
    currencySplit: Object.entries(currencySplit)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count),
  };
}
