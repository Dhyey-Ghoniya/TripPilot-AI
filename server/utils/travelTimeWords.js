const MONTHS = 'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?';
const NUMBER_WORDS = 'a|an|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\\d+';

function isTemporalDestination(value) {
  const candidate = String(value || '').trim().toLowerCase().replace(/[.,!?]+$/g, '').trim();
  if (!candidate) return false;

  return new RegExp(`^(?:${MONTHS}|spring|summer|autumn|fall|winter|next\\s+(?:week|month)|this\\s+(?:week|month)|\\d{4}|(?:${NUMBER_WORDS})?\\s*[- ]?(?:days?|weeks?|months?|years?|nights?)|(?:long\\s+)?weekend)$`, 'i').test(candidate);
}

module.exports = { isTemporalDestination };
