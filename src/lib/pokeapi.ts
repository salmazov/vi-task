import type { PokemonDetail, PokemonItem, PokeType } from '../types/pokemon';

export const POKEAPI_BASE = 'https://pokeapi.co/api/v2';
export const DEFAULT_LIMIT = 151;
export const DEFAULT_CONCURRENCY = 20;

export async function fetchTypes(signal?: AbortSignal): Promise<PokeType[]> {
  const res = await fetch(`${POKEAPI_BASE}/type`, { signal });
  if (!res.ok) throw new Error('Failed to load types');
  const data = await res.json();
  return (data.results || []).map((t: any) => ({ name: t.name as string }));
}

export async function fetchPokemonList(limit = DEFAULT_LIMIT, offset = 0, signal?: AbortSignal): Promise<Array<{ name: string; url: string }>> {
  const res = await fetch(`${POKEAPI_BASE}/pokemon?limit=${limit}&offset=${offset}`, { signal });
  if (!res.ok) throw new Error('Failed to load Pokémon list');
  const data = await res.json();
  return data.results || [];
}

// Simple pooling for controlled concurrency without external deps
async function poolMap<T, R>(items: T[], concurrency: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const ret: R[] = [];
  let i = 0;
  const workers = new Array(Math.min(concurrency, items.length)).fill(0).map(async () => {
    while (i < items.length) {
      const idx = i++;
      ret[idx] = await fn(items[idx]);
    }
  });
  await Promise.all(workers);
  return ret;
}

export async function fetchPokemonDetails(urls: string[], options?: { concurrency?: number; signal?: AbortSignal }): Promise<PokemonItem[]> {
  const concurrency = options?.concurrency ?? DEFAULT_CONCURRENCY;
  const signal = options?.signal;
  return poolMap(urls, concurrency, async (url) => {
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error('Failed to load Pokémon');
    const p = await res.json();
    const id: number = p.id;
    const name: string = p.name;
    const image: string | null = p.sprites?.other?.['official-artwork']?.front_default || p.sprites?.front_default || null;
    const types: string[] = (p.types || []).map((t: any) => t.type?.name).filter(Boolean);
    return { id, name, image, types } satisfies PokemonItem;
  });
}

export async function getPokemonItems(limit = DEFAULT_LIMIT, options?: { concurrency?: number; signal?: AbortSignal }): Promise<PokemonItem[]> {
  const list = await fetchPokemonList(limit, 0, options?.signal);
  const urls = list.map((e) => e.url);
  const details = await fetchPokemonDetails(urls, options);
  return details.sort((a, b) => a.id - b.id);
}

export async function fetchPokemon(idOrName: number | string, signal?: AbortSignal): Promise<PokemonDetail> {
  const res = await fetch(`${POKEAPI_BASE}/pokemon/${idOrName}`, { signal });
  if (!res.ok) throw new Error('Failed to load Pokémon');
  const p = await res.json();
  const id: number = p.id;
  const name: string = p.name;
  const image: string | null = p.sprites?.other?.['official-artwork']?.front_default || p.sprites?.front_default || null;
  const types: string[] = (p.types || []).map((t: any) => t.type?.name).filter(Boolean);
  const height: number = p.height;
  const weight: number = p.weight;
  const abilities: string[] = (p.abilities || []).map((a: any) => a.ability?.name).filter(Boolean);
  const stats = (p.stats || []).map((s: any) => ({ name: s.stat?.name as string, value: Number(s.base_stat) }));
  const sprites = {
    front_default: p.sprites?.front_default ?? null,
    official: p.sprites?.other?.['official-artwork']?.front_default ?? null,
  };
  return { id, name, image, types, height, weight, abilities, stats, sprites };
}
