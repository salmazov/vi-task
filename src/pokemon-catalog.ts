import { LitElement, css, html, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';

type PokemonItem = {
  id: number;
  name: string;
  image: string | null;
  types: string[];
};

type PokeType = {
  name: string;
};

@customElement('pokemon-catalog')
export class PokemonCatalog extends LitElement {
  // Optional headline to show above the grid
  @property({ type: String }) headline: string | undefined;

  // Internal state
  @state() private loading = true;
  @state() private error: string | null = null;
  @state() private allTypes: PokeType[] = [];
  @state() private selectedTypes: Set<string> = new Set();
  @state() private items: PokemonItem[] = [];

  // Limit how many Pokémon to load – tweak as needed
  @property({ type: Number, attribute: 'limit' }) limit = 151;

  connectedCallback(): void {
    super.connectedCallback();
    this.loadData();
  }

  private async loadData() {
    this.loading = true;
    this.error = null;
    try {
      // Fetch types
      const typesRes = await fetch('https://pokeapi.co/api/v2/type');
      if (!typesRes.ok) throw new Error('Failed to load types');
      const typesJson = await typesRes.json();
      this.allTypes = (typesJson.results || []).map((t: any) => ({ name: t.name }));

      // Fetch list of Pokemon (names + urls) then details with concurrency control
      const listRes = await fetch(`https://pokeapi.co/api/v2/pokemon?limit=${this.limit}`);
      if (!listRes.ok) throw new Error('Failed to load Pokémon list');
      const listJson = await listRes.json();
      const entries: Array<{ name: string; url: string }> = listJson.results || [];

      // Concurrency limit to be polite to the API
      const concurrency = 20;
      const chunks: Array<Array<{ name: string; url: string }>> = [];
      for (let i = 0; i < entries.length; i += concurrency) {
        chunks.push(entries.slice(i, i + concurrency));
      }

      const collected: PokemonItem[] = [];
      for (const chunk of chunks) {
        const part = await Promise.all(
          chunk.map(async (e) => {
            const res = await fetch(e.url);
            if (!res.ok) throw new Error('Failed to load Pokémon');
            const p = await res.json();
            const id: number = p.id;
            const name: string = p.name;
            const image: string | null =
              p.sprites?.other?.['official-artwork']?.front_default || p.sprites?.front_default || null;
            const types: string[] = (p.types || []).map((t: any) => t.type?.name).filter(Boolean);
            const item: PokemonItem = { id, name, image, types };
            return item;
          })
        );
        collected.push(...part);
      }

      // Put the most important content first (the grid) by updating items before loading = false
      this.items = collected.sort((a, b) => a.id - b.id);
      this.loading = false;
    } catch (err: any) {
      this.error = err?.message || 'Unknown error';
      this.loading = false;
    }
  }

  // Map of Pokémon type to color (approximate brand colors)
  private typeColor(type: string): string {
    const map: Record<string, string> = {
      normal: '#A8A77A',
      fire: '#EE8130',
      water: '#6390F0',
      electric: '#F7D02C',
      grass: '#7AC74C',
      ice: '#96D9D6',
      fighting: '#C22E28',
      poison: '#A33EA1',
      ground: '#E2BF65',
      flying: '#A98FF3',
      psychic: '#F95587',
      bug: '#A6B91A',
      rock: '#B6A136',
      ghost: '#735797',
      dragon: '#6F35FC',
      dark: '#705746',
      steel: '#B7B7CE',
      fairy: '#D685AD',
    };
    return map[type] ?? '#9e9e9e';
  }

  private onToggleType(type: string) {
    const set = new Set(this.selectedTypes);
    if (set.has(type)) set.delete(type);
    else set.add(type);
    this.selectedTypes = set;
  }

  private clearFilters() {
    this.selectedTypes = new Set();
  }

  private get filteredItems(): PokemonItem[] {
    if (!this.selectedTypes.size) return this.items;
    return this.items.filter((p) => p.types.some((t) => this.selectedTypes.has(t)));
  }

  private formatId(id: number): string {
    return `#${id}`;
  }

  render() {
    const headline = this.headline ?? 'These are our products';
    return html`
      <section class="wrap">
        <header class="headline" role="banner">
          <h1>${headline}</h1>
        </header>
        <div class="content">
          <aside class="filters" aria-label="Filters">
            <div class="filter-box">
              <div class="filter-head">Filter</div>
              <div class="filter-group">
                <div class="group-title">Type</div>
                ${this.allTypes.length
                  ? this.allTypes.map(
                      (t) => html`
                        <label class="type-row">
                          <input
                            type="checkbox"
                            .checked=${this.selectedTypes.has(t.name)}
                            @change=${() => this.onToggleType(t.name)}
                            aria-label=${`Filter by ${t.name}`}
                          />
                          <span class="dot" style=${`--c:${this.typeColor(t.name)}`}></span>
                          <span class="type-name">${t.name}</span>
                        </label>
                      `
                    )
                  : html`${this.loading ? html`<div>Loading…</div>` : nothing}`}
                ${this.selectedTypes.size
                  ? html`<button class="clear" @click=${this.clearFilters}>Clear</button>`
                  : nothing}
              </div>
            </div>
          </aside>
          <main class="grid" aria-busy=${this.loading ? 'true' : 'false'}>
            ${this.error
              ? html`<div class="error">${this.error}</div>`
              : this.filteredItems.map((p) => this.renderCard(p))}
            ${!this.error && !this.filteredItems.length && !this.loading
              ? html`<div class="empty">No results.</div>`
              : nothing}
          </main>
        </div>
      </section>`;
  }

  private renderCard(p: PokemonItem) {
    return html`<article class="card">
      <a class="hit" href=${`/pokemon/${p.id}`} aria-label=${p.name}></a>
      <div class="id">${this.formatId(p.id)}</div>
      <div class="img-wrap" role="img" aria-label=${p.name}>
        ${p.image
          ? html`<img loading="lazy" src=${p.image} alt=${p.name} />`
          : html`<div class="img-fallback">${p.name}</div>`}
      </div>
      <div class="meta">
        <div class="name">${p.name}</div>
        <div class="types">
          ${p.types.map((t) => html`<span class="dot" title=${t} style=${`--c:${this.typeColor(t)}`}></span>`)}
        </div>
      </div>
    </article>`;
  }

  static styles = css`
    :host {
      display: block;
      color: #222;
      --border: #d0d0d0;
      --muted: #6b7280;
      --bg: #fff;
    }
    .wrap {
      padding: 1.5rem;
      max-width: 1200px;
      margin: 0 auto;
    }
    .headline h1 {
      margin: 0 0 1rem 0;
      font-size: clamp(1.4rem, 2.5vw, 2.25rem);
      font-weight: 700;
    }
    .content {
      display: grid;
      grid-template-columns: 220px 1fr;
      gap: 1.25rem;
    }
    @media (max-width: 800px) {
      .content { grid-template-columns: 1fr; }
      .filters { order: 2; }
    }
    .filters .filter-box {
      border: 2px solid var(--border);
      padding: 0.75rem;
      border-radius: 6px;
      background: var(--bg);
      position: sticky;
      top: 0.75rem;
    }
    .filter-head {
      font-weight: 700;
      margin-bottom: 0.5rem;
    }
    .filter-group { display: grid; gap: 0.4rem; }
    .group-title { color: var(--muted); font-size: 0.9rem; }
    .type-row { display: flex; align-items: center; gap: 0.5rem; }
    .type-name { text-transform: capitalize; }
    .clear {
      margin-top: 0.5rem;
      font-size: 0.85rem;
      background: transparent;
      border: 1px solid var(--border);
      padding: 0.25rem 0.5rem;
      border-radius: 4px;
      cursor: pointer;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
      gap: 1rem;
      align-content: start;
    }
    .card {
      position: relative;
      background: var(--bg);
      border: 2px solid var(--border);
      border-radius: 6px;
      overflow: hidden;
      min-height: 220px;
      display: grid;
      grid-template-rows: 1fr auto;
    }
    .hit {
      position: absolute;
      inset: 0;
      text-decoration: none;
    }
    .id {
      position: absolute;
      right: 8px;
      top: 6px;
      font-weight: 700;
      color: var(--muted);
      font-size: 0.9rem;
    }
    .img-wrap {
      display: grid;
      place-items: center;
      padding: 0.5rem;
      min-height: 150px;
    }
    img { max-width: 100%; max-height: 140px; image-rendering: -webkit-optimize-contrast; }
    .img-fallback { opacity: 0.7; text-transform: capitalize; }
    .meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      border-top: 2px solid var(--border);
      padding: 0.5rem 0.6rem;
    }
    .name { text-transform: capitalize; font-weight: 600; }
    .types { display: flex; gap: 0.35rem; }
    .dot {
      width: 12px;
      height: 12px;
      border-radius: 50%;
      display: inline-block;
      background: var(--c, #999);
      border: 2px solid #ffffff;
      box-shadow: 0 0 0 1px var(--border);
    }
    .error { color: #b91c1c; }
    .empty { color: var(--muted); }
  `;
}

declare global {
  interface HTMLElementTagNameMap {
    'pokemon-catalog': PokemonCatalog;
  }
}

