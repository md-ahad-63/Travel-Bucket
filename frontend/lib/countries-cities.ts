// Countries and their cities database
export const COUNTRIES_CITIES: {[key: string]: string[]} = {
  "Bangladesh": ["Dhaka", "Chittagong", "Sylhet", "Rajshahi", "Khulna", "Barisal", "Rangpur", "Mymensingh", "Gazipur", "Narayanganj", "Comilla", "Cox's Bazar", "Savar", "Tongi", "Bogra"],
  "India": ["Delhi", "Mumbai", "Bangalore", "Hyderabad", "Chennai", "Kolkata", "Pune", "Ahmedabad", "Jaipur", "Lucknow", "Goa", "Agra", "Varanasi", "Kochi", "Indore"],
  "Pakistan": ["Karachi", "Lahore", "Islamabad", "Rawalpindi", "Multan", "Peshawar", "Quetta", "Faisalabad", "Sialkot", "Gujranwala", "Gilgit", "Hunza", "Skardu"],
  "Nepal": ["Kathmandu", "Pokhara", "Lalitpur", "Bhaktapur", "Janakpur", "Chitwan", "Biratnagar", "Panauti", "Nuwakot", "Gorkha"],
  "Sri Lanka": ["Colombo", "Kandy", "Galle", "Anuradhapura", "Polonnaruwa", "Sigiriya", "Nuwara Eliya", "Ella", "Negombo", "Jaffna"],
  "France": ["Paris", "Lyon", "Marseille", "Toulouse", "Nice", "Nantes", "Strasbourg", "Bordeaux", "Lille", "Cannes", "Versailles", "Provence", "Normandy"],
  "United Kingdom": ["London", "Manchester", "Birmingham", "Leeds", "Glasgow", "Liverpool", "Newcastle", "Sheffield", "Bristol", "Edinburgh", "Cardiff", "Oxford", "Cambridge"],
  "United States": ["New York", "Los Angeles", "Chicago", "Houston", "Phoenix", "Philadelphia", "San Antonio", "San Diego", "Dallas", "San Jose", "Austin", "Miami", "Boston"],
  "Canada": ["Toronto", "Vancouver", "Montreal", "Calgary", "Edmonton", "Ottawa", "Winnipeg", "Quebec City", "Halifax", "Banff", "Niagara Falls"],
  "Australia": ["Sydney", "Melbourne", "Brisbane", "Perth", "Adelaide", "Hobart", "Canberra", "Gold Coast", "Newcastle", "Wollongong"],
  "Japan": ["Tokyo", "Kyoto", "Osaka", "Hiroshima", "Nagasaki", "Yokohama", "Kobe", "Nara", "Takayama", "Hiroshima"],
  "Thailand": ["Bangkok", "Phuket", "Chiang Mai", "Pattaya", "Krabi", "Koh Samui", "Kanchanaburi", "Sukhothai", "Ayutthaya"],
  "Vietnam": ["Hanoi", "Ho Chi Minh City", "Da Nang", "Hai Phong", "Can Tho", "Hue", "Nha Trang", "Sa Pa", "Hoi An"],
  "Indonesia": ["Jakarta", "Bali", "Yogyakarta", "Surabaya", "Bandung", "Medan", "Semarang", "Palembang", "Lombok"],
  "Malaysia": ["Kuala Lumpur", "George Town", "Penang", "Ipoh", "Kuching", "Kota Kinabalu", "Shah Alam", "Putrajaya"],
  "Singapore": ["Singapore"],
  "Germany": ["Berlin", "Munich", "Frankfurt", "Hamburg", "Cologne", "Dresden", "Stuttgart", "Dusseldorf"],
  "Italy": ["Rome", "Milan", "Venice", "Florence", "Naples", "Turin", "Palermo", "Genoa", "Bologna"],
  "Spain": ["Madrid", "Barcelona", "Valencia", "Seville", "Bilbao", "Granada", "Málaga", "Córdoba"],
  "Portugal": ["Lisbon", "Porto", "Cascais", "Sintra", "Covilhã", "Guarda"],
  "Greece": ["Athens", "Thessaloniki", "Rhodes", "Crete", "Mykonos", "Santorini", "Delphi"],
  "Turkey": ["Istanbul", "Ankara", "Izmir", "Bursa", "Antalya", "Cappadocia", "Ephesus", "Troy"],
  "Egypt": ["Cairo", "Alexandria", "Giza", "Luxor", "Aswan", "Hurghada", "Sharm El-Sheikh"],
  "Morocco": ["Marrakech", "Fes", "Tangier", "Casablanca", "Agadir", "Essaouira"],
  "South Africa": ["Cape Town", "Johannesburg", "Pretoria", "Durban", "Stellenbosch", "Garden Route"],
  "Mexico": ["Mexico City", "Cancun", "Playa del Carmen", "Guadalajara", "Monterrey", "Puerto Vallarta"],
  "Brazil": ["Rio de Janeiro", "Sao Paulo", "Salvador", "Brasilia", "Recife", "Iguazu Falls"],
  "Argentina": ["Buenos Aires", "Mendoza", "Bariloche", "Salta", "Jujuy"],
  "Chile": ["Santiago", "Valparaiso", "Atacama", "Patagonia", "Lake District"],
  "New Zealand": ["Auckland", "Wellington", "Christchurch", "Queenstown", "Rotorua", "Bay of Islands"],
  "China": ["Beijing", "Shanghai", "Xi'an", "Chengdu", "Guilin", "Hangzhou", "Harbin", "Hong Kong"],
  "South Korea": ["Seoul", "Busan", "Incheon", "Daegu", "Daejeon", "Gwangju", "Jeju"],
  "Philippines": ["Manila", "Cebu", "Boracay", "Palawan", "Davao", "Iloilo"],
  "Cambodia": ["Phnom Penh", "Siem Reap", "Battambang", "Kampot", "Sihanoukville"],
  "Laos": ["Vientiane", "Luang Prabang", "Pakse", "Vang Vieng"],
  "Myanmar": ["Yangon", "Mandalay", "Bagan", "Inle Lake", "Taunggyi"],
  "UAE": ["Dubai", "Abu Dhabi", "Sharjah", "Ajman", "Ras Al Khaimah"],
};

export const COUNTRIES = Object.keys(COUNTRIES_CITIES).sort();

export const getCitiesByCountry = (country: string): string[] => {
  return COUNTRIES_CITIES[country] || [];
};

export const searchCountries = (query: string): string[] => {
  if (!query.trim()) return COUNTRIES;
  const lowerQuery = query.toLowerCase();
  return COUNTRIES.filter(country => 
    country.toLowerCase().includes(lowerQuery)
  );
};

export const searchCities = (query: string, country: string): string[] => {
  const cities = getCitiesByCountry(country);
  if (!query.trim()) return cities;
  const lowerQuery = query.toLowerCase();
  return cities.filter(city => 
    city.toLowerCase().includes(lowerQuery)
  );
};
