export const AIRPORT_LOCATIONS = [
  { city: 'Ahmedabad', code: 'AMD', aliases: ['ahmedabad airport'] },
  { city: 'Rajkot', code: 'HSR', aliases: ['rajkot airport'] },
  { city: 'Surat', code: 'STV', aliases: [] },
  { city: 'Vadodara', code: 'BDQ', aliases: ['baroda'] },
  { city: 'Bhuj', code: 'BHJ', aliases: ['kutch', 'rann of kutch'] },
  { city: 'Goa (Dabolim / Mopa)', code: 'GOI', aliases: ['goa', 'north goa', 'south goa', 'dabolim', 'mopa', 'gox'] },
  { city: 'Delhi', code: 'DEL', aliases: ['new delhi', 'delhi ncr'] },
  { city: 'Mumbai', code: 'BOM', aliases: ['bombay'] },
  { city: 'Pune', code: 'PNQ', aliases: [] },
  { city: 'Bengaluru', code: 'BLR', aliases: ['bangalore'] },
  { city: 'Hyderabad', code: 'HYD', aliases: [] },
  { city: 'Chennai', code: 'MAA', aliases: ['madras'] },
  { city: 'Kolkata', code: 'CCU', aliases: ['calcutta'] },
  { city: 'Jaipur', code: 'JAI', aliases: [] },
  { city: 'Udaipur', code: 'UDR', aliases: [] },
  { city: 'Jodhpur', code: 'JDH', aliases: [] },
  { city: 'Leh (Ladakh)', code: 'IXL', aliases: ['leh', 'ladakh'] },
  { city: 'Srinagar (Kashmir)', code: 'SXR', aliases: ['srinagar', 'kashmir'] },
  { city: 'Dehradun', code: 'DED', aliases: ['rishikesh', 'mussoorie', 'haridwar'] },
  { city: 'Kullu-Manali (Bhuntar)', code: 'KUU', aliases: ['manali', 'tirthan valley', 'kasol'] },
  { city: 'Chandigarh', code: 'IXC', aliases: ['shimla'] },
  { city: 'Amritsar', code: 'ATQ', aliases: [] },
  { city: 'Lucknow', code: 'LKO', aliases: [] },
  { city: 'Varanasi', code: 'VNS', aliases: ['banaras', 'kashi'] },
  { city: 'Bagdogra', code: 'IXB', aliases: ['darjeeling', 'sikkim', 'gangtok'] },
  { city: 'Guwahati', code: 'GAU', aliases: ['meghalaya', 'shillong', 'cherrapunji'] },
  { city: 'Itanagar', code: 'HGI', aliases: ['ziro', 'ziro valley', 'arunachal'] },
  { city: 'Kochi', code: 'COK', aliases: ['cochin', 'munnar', 'alleppey', 'kerala'] },
  { city: 'Thiruvananthapuram', code: 'TRV', aliases: ['trivandrum', 'varkala', 'kovalam'] },
  { city: 'Coimbatore', code: 'CJB', aliases: ['ooty'] },
  { city: 'Mangaluru', code: 'IXE', aliases: ['coorg', 'udupi'] },
  { city: 'Hubballi', code: 'HBX', aliases: ['hampi', 'gokarna'] },
  { city: 'Port Blair (Andaman)', code: 'IXZ', aliases: ['andaman', 'havelock', 'andaman and nicobar'] },
  { city: 'Indore', code: 'IDR', aliases: ['ujjain', 'mandav'] },
  { city: 'Bhopal', code: 'BHO', aliases: [] },
];

const locationLookup = new Map();
AIRPORT_LOCATIONS.forEach(({ city, code, aliases }) => {
  [city, code, ...aliases].forEach((name) => locationLookup.set(name.trim().toLocaleLowerCase(), code));
});

export const resolveAirportCode = (value) => {
  const normalized = value.trim();
  if (/^[a-z]{3}$/i.test(normalized)) return normalized.toUpperCase();
  return locationLookup.get(normalized.toLocaleLowerCase()) || null;
};
