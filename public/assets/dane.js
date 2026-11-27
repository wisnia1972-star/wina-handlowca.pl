export async function getData(name) {
  const embedded = document.getElementById('data-'+name);
  if (embedded) return JSON.parse(embedded.textContent);
  const response = await fetch('/data/'+name+'.json');
  if (!response.ok) throw new Error('Błąd odczytu danych');
  return response.json();
}

export const preview = document.documentElement.hasAttribute('data-preview');
