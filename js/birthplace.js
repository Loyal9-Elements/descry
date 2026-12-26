function normalizeText(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function searchBirthCities(cities, query, limit = 8) {
  if (!Array.isArray(cities)) throw new TypeError("Birthplace data must be an array.");
  const normalizedQuery = normalizeText(query);
  if (normalizedQuery.length < 2) return [];

  const terms = normalizedQuery.split(/\s+/);
  return cities
    .filter((city) => {
      const searchable = normalizeText([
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

export function makeBirthPlaceLabel(city) {
  const state = city.state ? `, ${city.state}` : "";
  return `${city.name}${state}, United States`;
}
