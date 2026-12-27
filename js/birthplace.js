export function normalizeBirthPlaceText(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function searchBirthCities(cities, query, limit = 8) {
  if (!Array.isArray(cities)) throw new TypeError("Birthplace data must be an array.");
  const normalizedQuery = normalizeBirthPlaceText(query);
  if (normalizedQuery.length < 2) return [];

  const terms = normalizedQuery.split(/\s+/);
  return cities
    .filter((city) => {
      const searchable = normalizeBirthPlaceText([
        city.name,
        city.asciiName,
        city.state,
        city.county
      ].filter(Boolean).join(" "));
      return terms.every((term) => searchable.includes(term));
    })
    .sort((left, right) =>
      right.population - left.population ||
      left.name.localeCompare(right.name) ||
      left.state.localeCompare(right.state) ||
      left.id.localeCompare(right.id)
    )
    .slice(0, limit);
}

export function searchBirthHospitals(hospitals, query, limit = 8) {
  if (!Array.isArray(hospitals)) throw new TypeError("Hospital birthplace data must be an array.");
  const normalizedQuery = normalizeBirthPlaceText(query);
  if (normalizedQuery.length < 2) return [];

  const terms = normalizedQuery.split(/\s+/);
  return hospitals
    .filter((hospital) => {
      const searchable = normalizeBirthPlaceText([
        hospital.name,
        hospital.city,
        hospital.state,
        hospital.address
      ].filter(Boolean).join(" "));
      return terms.every((term) => searchable.includes(term));
    })
    .sort((left, right) =>
      left.name.localeCompare(right.name) ||
      left.city.localeCompare(right.city) ||
      left.state.localeCompare(right.state) ||
      left.id.localeCompare(right.id)
    )
    .slice(0, limit);
}

export function makeBirthPlaceLabel(city) {
  const state = city.state ? `, ${city.state}` : "";
  return `${city.name}${state}, United States`;
}

export function makeBirthHospitalLabel(hospital) {
  return `${hospital.name} — ${hospital.city}, ${hospital.state}, United States`;
}
