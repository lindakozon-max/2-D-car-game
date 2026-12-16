const garageKey = 'vehicle-lab-garage';

export function loadGarage() {
  try {
    const saved = JSON.parse(localStorage.getItem(garageKey) ?? '[]');
    return Array.isArray(saved) ? saved.filter(car => car && typeof car.name === 'string' && Array.isArray(car.design)) : [];
  } catch {
    return [];
  }
}

export function nextCarName() {
  return `Car ${loadGarage().length + 1}`;
}

export function parkCar(name, design) {
  const garage = loadGarage();
  garage.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2)}`, name, design: design.map(part => ({ ...part })) });
  localStorage.setItem(garageKey, JSON.stringify(garage));
  return garage;
}

export function removeParkedCar(id) {
  const garage = loadGarage().filter(car => car.id !== id);
  localStorage.setItem(garageKey, JSON.stringify(garage));
  return garage;
}
