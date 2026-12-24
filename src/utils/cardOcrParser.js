/**
 * Business Card OCR Parser & Lazy Tesseract Loader
 * Ported from Lead360 BusinessCardOcrEngine.swift for instant client-side extraction.
 */

const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
const PHONE_REGEX = /(?:\+?\d{1,3}[-.\s]?)?(?:\(?\d{2,4}\)?[-.\s]?)?\d{3,5}[-.\s]?\d{3,5}(?:[-.\s]?\d{2,4})*/;
const WEBSITE_REGEX = /(?:https?:\/\/)?(?:www\.)?[a-zA-Z0-9][a-zA-Z0-9-]+\.[a-zA-Z]{2,}(?:\/[^\s]*)?/;

const COMPANY_KEYWORDS = [
  'ltd', 'limited', 'pvt', 'inc', 'corp', 'corporation', 'llc', 'llp', 'technologies',
  'tech', 'solutions', 'group', 'associates', 'consulting', 'enterprises', 'enterprise',
  'industries', 'holdings', 'systems', 'innovations', 'logistics', 'clinic', 'clinics',
  'hospital', 'services', 'infra', 'builders', 'realtors', 'ventures', 'studios', 'agency'
];

const TITLE_KEYWORDS = [
  'president', 'vice president', 'secretary', 'treasurer', 'director', 'ceo', 'coo', 'cto', 'cfo',
  'founder', 'co-founder', 'chairman', 'manager', 'general manager', 'consultant', 'architect',
  'specialist', 'advocate', 'doctor', 'dr.', 'senator', 'jc', 'hgf', 'partner', 'principal',
  'head', 'executive', 'engineer', 'proprietor', 'owner', 'lead'
];

const ADDRESS_KEYWORDS = [
  'road', 'rd', 'street', 'st', 'lane', 'avenue', 'ave', 'nagar', 'colony', 'layout',
  'sector', 'floor', 'building', 'complex', 'plaza', 'block', 'opp', 'near', 'highway', 'circle'
];

const KNOWN_CITIES = [
  'tirupati', 'hyderabad', 'bengaluru', 'bangalore', 'chennai', 'vijayawada', 'visakhapatnam',
  'vizag', 'nellore', 'chittoor', 'kadapa', 'kurnool', 'anantapur', 'guntur', 'rajahmundry',
  'mumbai', 'delhi', 'pune', 'kolkata', 'ahmedabad', 'coimbatore', 'madurai', 'kochi'
];

export function parseBusinessCardText(rawText = '') {
  const parsed = {
    name: '',
    designation: '',
    company: '',
    phone: '',
    email: '',
    website: '',
    address: '',
    city: '',
    rawText: String(rawText || ''),
    confidence: 'LOW'
  };

  const lines = String(rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 1);

  if (lines.length === 0) return parsed;

  const used = new Set();

  // 1. Email
  for (let i = 0; i < lines.length; i++) {
    const match = lines[i].match(EMAIL_REGEX);
    if (match) {
      parsed.email = match[0].toLowerCase();
      used.add(i);
      break;
    }
  }

  // 2. Website
  for (let i = 0; i < lines.length; i++) {
    if (used.has(i)) continue;
    const match = lines[i].match(WEBSITE_REGEX);
    if (match && !match[0].includes('@')) {
      parsed.website = match[0].toLowerCase();
      used.add(i);
      break;
    }
  }

  // 3. Phone (prefer lines with 10+ digits)
  for (let i = 0; i < lines.length; i++) {
    if (used.has(i)) continue;
    const match = lines[i].match(PHONE_REGEX);
    if (match) {
      const digits = match[0].replace(/\D/g, '');
      if (digits.length >= 7) {
        parsed.phone = match[0].trim();
        used.add(i);
        break;
      }
    }
  }

  // 4. City hint from entire text
  const fullLower = rawText.toLowerCase();
  for (const city of KNOWN_CITIES) {
    if (fullLower.includes(city)) {
      parsed.city = city.charAt(0).toUpperCase() + city.slice(1);
      break;
    }
  }

  // 5. Designation / Title
  for (let i = 0; i < lines.length; i++) {
    if (used.has(i)) continue;
    const lower = lines[i].toLowerCase();
    if (TITLE_KEYWORDS.some((kw) => lower.includes(kw))) {
      parsed.designation = lines[i];
      used.add(i);
      break;
    }
  }

  // 6. Company
  for (let i = 0; i < lines.length; i++) {
    if (used.has(i)) continue;
    const lower = lines[i].toLowerCase();
    if (COMPANY_KEYWORDS.some((kw) => lower.includes(kw))) {
      parsed.company = lines[i];
      used.add(i);
      break;
    }
  }

  // 7. Address
  const addressLines = [];
  for (let i = 0; i < lines.length; i++) {
    if (used.has(i)) continue;
    const lower = lines[i].toLowerCase();
    const digitCount = (lines[i].match(/\d/g) || []).length;
    if (ADDRESS_KEYWORDS.some((kw) => lower.includes(kw)) || digitCount >= 5) {
      addressLines.push(lines[i]);
      used.add(i);
    }
  }
  if (addressLines.length > 0) {
    parsed.address = addressLines.join(', ');
  }

  // 8. Name (first clean 2-4 word line without digits)
  for (let i = 0; i < lines.length; i++) {
    if (used.has(i)) continue;
    const words = lines[i].split(/\s+/).filter(Boolean);
    if (words.length >= 2 && words.length <= 4 && !/\d/.test(lines[i])) {
      parsed.name = lines[i];
      used.add(i);
      break;
    }
  }

  if (!parsed.name) {
    for (let i = 0; i < lines.length; i++) {
      if (used.has(i)) continue;
      if (lines[i].length > 2 && !/\d/.test(lines[i])) {
        parsed.name = lines[i];
        used.add(i);
        break;
      }
    }
  }

  let filled = 0;
  if (parsed.name) filled++;
  if (parsed.phone) filled++;
  if (parsed.email) filled++;
  if (parsed.company) filled++;
  if (parsed.designation) filled++;
  parsed.confidence = filled >= 3 ? 'HIGH' : filled >= 2 ? 'MEDIUM' : 'LOW';

  return parsed;
}

let tesseractLoadPromise = null;

function loadTesseractScript() {
  if (typeof window === 'undefined') return Promise.reject(new Error('Browser unavailable'));
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  if (tesseractLoadPromise) return tesseractLoadPromise;

  tesseractLoadPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
    script.async = true;
    script.onload = () => {
      if (window.Tesseract) resolve(window.Tesseract);
      else reject(new Error('OCR engine did not initialize'));
    };
    script.onerror = () => {
      tesseractLoadPromise = null;
      reject(new Error('Could not load OCR engine (check internet connection)'));
    };
    document.head.appendChild(script);
  });

  return tesseractLoadPromise;
}

export async function runBusinessCardOcr(imageSrc, onProgress) {
  const Tesseract = await loadTesseractScript();
  const result = await Tesseract.recognize(imageSrc, 'eng', {
    logger: (m) => {
      if (onProgress && m?.status) {
        onProgress(m.status, typeof m.progress === 'number' ? Math.round(m.progress * 100) : 0);
      }
    }
  });
  const text = result?.data?.text || '';
  return parseBusinessCardText(text);
}
